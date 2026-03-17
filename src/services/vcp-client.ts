/**
 * VCPToolBox 客户端
 * 封装与 VCPToolBox 的所有通信
 */

import axios, { AxiosInstance } from 'axios';
import type { VCPConfig, VCPMemorySearchResult, VCPMemoryStoreResponse, ChatCompletionRequest, ChatCompletionResponse } from '../types';

export class VCPClient {
  private client: AxiosInstance;
  private config: VCPConfig;

  constructor(config: VCPConfig) {
    this.config = config;
    this.client = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout,
      headers: {
        'Content-Type': 'application/json',
        ...(config.apiKey && { Authorization: `Bearer ${config.apiKey}` }),
      },
    });
  }

  /**
   * 检索记忆
   */
  async searchMemory(
    diary: string,
    query: string,
    k: number = 5
  ): Promise<VCPMemorySearchResult[]> {
    try {
      // 使用 daily-notes search API
      const response = await this.client.get('/daily-notes/search', {
        params: {
          term: query,
          folder: diary,
          limit: k,
        },
      });

      return response.data.results || [];
    } catch (error) {
      console.error('[VCPClient] Memory search failed:', error);
      return [];
    }
  }

  /**
   * 通过 RAG 语法检索（使用 VCP 内置的 RAG 检索）
   * 这需要通过 chat API 触发 VCP 的占位符解析
   */
  async searchMemoryByRAG(
    diary: string,
    query: string,
    modifiers?: {
      time?: string;
      group?: boolean;
      rerank?: boolean;
    }
  ): Promise<VCPMemorySearchResult[]> {
    try {
      // 构建检索语法
      let syntax = `[[${diary}`;

      if (modifiers?.time) {
        syntax += `::Time::${modifiers.time}`;
      }
      if (modifiers?.group) {
        syntax += '::Group';
      }
      if (modifiers?.rerank) {
        syntax += '::Rerank';
      }

      syntax += ']]';

      // 通过 chat API 触发 RAG 解析
      const response = await this.client.post('/v1/chat/completions', {
        model: 'placeholder-resolver',
        messages: [
          {
            role: 'user',
            content: `请检索并返回以下内容：${syntax}\n\n查询主题：${query}`,
          },
        ],
        temperature: 0,
      });

      // 解析返回的上下文
      const content = response.data.choices?.[0]?.message?.content || '';

      // 简单解析：将返回内容转换为结果格式
      // 实际实现需要根据 VCPToolBox 的具体返回格式调整
      return this.parseRAGResponse(content);
    } catch (error) {
      console.error('[VCPClient] RAG search failed:', error);
      return [];
    }
  }

  /**
   * 存储记忆到日记本
   */
  async storeMemory(
    diary: string,
    content: string,
    tags: string[] = [],
    date?: string
  ): Promise<VCPMemoryStoreResponse> {
    try {
      // 使用 VCP 工具调用格式
      const toolCall = `<<<[TOOL_REQUEST]>>>
tool_name:「始」DailyNoteWrite「末」
maidName:「始」VCPBridge「末」
dateString:「始」${date || new Date().toISOString().split('T')[0]}「末」
contentText:「始」${content}${tags.length > 0 ? `\n\nTag: ${tags.join(', ')}` : ''}「末」
<<<[END_TOOL_REQUEST]>>>`;

      const response = await this.client.post('/v1/human/tool', toolCall, {
        headers: {
          'Content-Type': 'text/plain',
        },
      });

      return {
        status: response.data.status || 'success',
        message: response.data.message || 'Memory stored',
        path: response.data.path,
      };
    } catch (error) {
      console.error('[VCPClient] Memory store failed:', error);
      return {
        status: 'error',
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * 代理 LLM 请求到 VCPToolBox
   * VCPToolBox 会自动注入记忆并转发到实际 LLM
   */
  async proxyChatCompletion(
    request: ChatCompletionRequest
  ): Promise<ChatCompletionResponse> {
    try {
      const response = await this.client.post('/v1/chat/completions', request);
      return response.data;
    } catch (error) {
      console.error('[VCPClient] Chat completion proxy failed:', error);
      throw error;
    }
  }

  /**
   * 流式代理 LLM 请求
   */
  async *proxyChatCompletionStream(
    request: ChatCompletionRequest
  ): AsyncGenerator<string> {
    try {
      const response = await this.client.post('/v1/chat/completions', {
        ...request,
        stream: true,
      }, {
        responseType: 'stream',
      });

      for await (const chunk of response.data) {
        yield chunk.toString();
      }
    } catch (error) {
      console.error('[VCPClient] Stream proxy failed:', error);
      throw error;
    }
  }

  /**
   * 健康检查
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.client.get('/admin_api/system-monitor/system/resources');
      return response.status === 200;
    } catch {
      return false;
    }
  }

  /**
   * 解析 RAG 响应
   */
  private parseRAGResponse(content: string): VCPMemorySearchResult[] {
    const results: VCPMemorySearchResult[] = [];

    // 简单实现：按段落分割
    const paragraphs = content.split('\n\n').filter(p => p.trim());

    paragraphs.forEach((p, index) => {
      if (p.trim()) {
        results.push({
          text: p.trim(),
          score: 1 - (index * 0.1), // 简单递减评分
          sourceFile: 'RAG',
        });
      }
    });

    return results;
  }
}

// 默认实例
import { config } from '../config';
export const vcpClient = new VCPClient(config.vcp);
