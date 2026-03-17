/**
 * 记忆注入服务
 * 分析用户意图，检索相关记忆，注入到上下文
 */

import type { ChatMessage, IntentAnalysis, MemoryContext, VCPMemorySearchResult } from '../types';
import { vcpClient } from './vcp-client';
import { config, getSubjectByName, getSubjectByTopic } from '../config';

export class MemoryInjector {
  private subjectKeywords: Map<string, string[]>;

  constructor() {
    // 构建学科关键词映射
    this.subjectKeywords = new Map();
    config.subjects.forEach((subject) => {
      this.subjectKeywords.set(subject.name, [
        subject.name,
        ...subject.topics,
      ]);
    });
  }

  /**
   * 分析用户意图
   */
  analyzeIntent(messages: ChatMessage[]): IntentAnalysis {
    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUserMessage) {
      return { subject: null, topic: null, action: 'unknown', confidence: 0 };
    }

    const content = lastUserMessage.content;
    const analysis: IntentAnalysis = {
      subject: null,
      topic: null,
      action: 'unknown',
      confidence: 0,
    };

    // 检测学科
    for (const [subject, keywords] of this.subjectKeywords) {
      for (const keyword of keywords) {
        if (content.includes(keyword)) {
          analysis.subject = subject;
          analysis.topic = keyword !== subject ? keyword : null;
          analysis.confidence += 0.3;
          break;
        }
      }
      if (analysis.subject) break;
    }

    // 检测动作类型
    if (/复习|回顾|总结|整理/.test(content)) {
      analysis.action = 'review';
      analysis.confidence += 0.3;
    } else if (/错题|做错|不会|不懂|疑问/.test(content)) {
      analysis.action = 'practice';
      analysis.confidence += 0.3;
    } else if (/薄弱|弱点|不懂|难/.test(content)) {
      analysis.action = 'practice';
      analysis.confidence += 0.3;
    } else if (/学习|讲解|教我|解释/.test(content)) {
      analysis.action = 'learn';
      analysis.confidence += 0.3;
    } else if (/\?|？|什么是|怎么|如何|为什么/.test(content)) {
      analysis.action = 'ask';
      analysis.confidence += 0.2;
    }

    // 时间检测
    this.detectTimeRange(content);

    return analysis;
  }

  /**
   * 检索相关记忆
   */
  async retrieveMemory(intent: IntentAnalysis): Promise<MemoryContext> {
    const context: MemoryContext = {
      relevantKnowledge: [],
      relatedMistakes: [],
      learningProgress: [],
      summary: '',
    };

    if (!intent.subject && intent.confidence < 0.3) {
      return context;
    }

    const diary = intent.subject || 'Root';

    // 1. 检索相关知识点
    if (intent.topic) {
      context.relevantKnowledge = await vcpClient.searchMemory(
        diary,
        intent.topic,
        5
      );
    } else if (intent.subject) {
      context.relevantKnowledge = await vcpClient.searchMemory(
        diary,
        '知识点',
        3
      );
    }

    // 2. 检索相关错题
    if (intent.action === 'practice' && intent.topic) {
      context.relatedMistakes = await vcpClient.searchMemory(
        '错题本',
        intent.topic,
        3
      );
    }

    // 3. 检索学习进度
    context.learningProgress = await vcpClient.searchMemory(
      '学习进度',
      intent.subject || '',
      2
    );

    // 4. 生成摘要
    context.summary = this.generateSummary(context);

    return context;
  }

  /**
   * 注入记忆到消息
   */
  injectMemory(messages: ChatMessage[], context: MemoryContext): ChatMessage[] {
    if (!context.summary && context.relevantKnowledge.length === 0) {
      return messages;
    }

    // 构建记忆上下文
    const memoryParts: string[] = [];

    if (context.summary) {
      memoryParts.push(`## 学习状态摘要\n${context.summary}`);
    }

    if (context.relevantKnowledge.length > 0) {
      memoryParts.push('## 相关知识点');
      context.relevantKnowledge.forEach((item, index) => {
        memoryParts.push(`### ${index + 1}. ${item.sourceFile}`);
        memoryParts.push(item.text.substring(0, 500));
      });
    }

    if (context.relatedMistakes.length > 0) {
      memoryParts.push('## 相关错题');
      context.relatedMistakes.forEach((item, index) => {
        memoryParts.push(`### 错题 ${index + 1}`);
        memoryParts.push(item.text.substring(0, 300));
      });
    }

    const memoryContext = memoryParts.join('\n\n');

    // 创建系统消息
    const systemMessage: ChatMessage = {
      role: 'system',
      content: `你是考研备考助手。根据学生的学习记录，提供个性化的辅导。

${memoryContext}

请根据上述学习记录和知识点，提供有针对性的帮助。`,
    };

    // 注入到消息开头（如果已有 system 消息，则替换）
    const existingSystemIndex = messages.findIndex((m) => m.role === 'system');

    if (existingSystemIndex >= 0) {
      const newMessages = [...messages];
      newMessages[existingSystemIndex] = {
        ...messages[existingSystemIndex],
        content: `${messages[existingSystemIndex].content}\n\n${memoryContext}`,
      };
      return newMessages;
    } else {
      return [systemMessage, ...messages];
    }
  }

  /**
   * 完整的记忆注入流程
   */
  async processMessages(messages: ChatMessage[]): Promise<ChatMessage[]> {
    // 1. 分析意图
    const intent = this.analyzeIntent(messages);
    console.log('[MemoryInjector] Intent analyzed:', intent);

    // 2. 检索记忆
    const context = await this.retrieveMemory(intent);
    console.log('[MemoryInjector] Memory retrieved:', {
      knowledge: context.relevantKnowledge.length,
      mistakes: context.relatedMistakes.length,
      progress: context.learningProgress.length,
    });

    // 3. 注入记忆
    return this.injectMemory(messages, context);
  }

  /**
   * 检测时间范围
   */
  private detectTimeRange(content: string): string | null {
    const timePatterns: { pattern: RegExp; range: string }[] = [
      { pattern: /今天|今日/, range: 'today' },
      { pattern: /昨天|昨日/, range: 'yesterday' },
      { pattern: /上周|上个星期/, range: 'last-week' },
      { pattern: /本月|这个月/, range: 'this-month' },
      { pattern: /上周/, range: 'last-week' },
    ];

    for (const { pattern, range } of timePatterns) {
      if (pattern.test(content)) {
        return range;
      }
    }
    return null;
  }

  /**
   * 生成摘要
   */
  private generateSummary(context: MemoryContext): string {
    const parts: string[] = [];

    if (context.learningProgress.length > 0) {
      parts.push('最近学习进度：');
      context.learningProgress.forEach((item) => {
        parts.push(`- ${item.text.substring(0, 100)}`);
      });
    }

    if (context.relevantKnowledge.length > 0) {
      parts.push(`已掌握 ${context.relevantKnowledge.length} 个相关知识点`);
    }

    if (context.relatedMistakes.length > 0) {
      parts.push(`有 ${context.relatedMistakes.length} 道相关错题需要注意`);
    }

    return parts.join('\n');
  }
}

// 默认实例
export const memoryInjector = new MemoryInjector();
