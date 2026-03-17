/**
 * Chat 路由 - LLM 代理接口
 */

import { Router, Request, Response } from 'express';
import { memoryInjector } from '../services/memory-injector';
import { vcpClient } from '../services/vcp-client';
import type { ChatCompletionRequest } from '../types';

const router = Router();

/**
 * POST /v1/chat/completions
 * 代理 LLM 请求，自动注入记忆上下文
 */
router.post('/completions', async (req: Request, res: Response) => {
  try {
    const request = req.body as ChatCompletionRequest;

    if (!request.messages || request.messages.length === 0) {
      return res.status(400).json({
        error: {
          message: 'messages is required',
          type: 'invalid_request_error',
        },
      });
    }

    console.log('[Chat] Processing request, messages:', request.messages.length);

    // 1. 注入记忆上下文
    const enhancedMessages = await memoryInjector.processMessages(request.messages);

    // 2. 构建增强后的请求
    const enhancedRequest: ChatCompletionRequest = {
      ...request,
      messages: enhancedMessages,
    };

    // 3. 流式响应处理
    if (request.stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      try {
        const stream = vcpClient.proxyChatCompletionStream(enhancedRequest);
        for await (const chunk of stream) {
          res.write(chunk);
        }
        res.end();
      } catch (streamError) {
        console.error('[Chat] Stream error:', streamError);
        res.write(`data: ${JSON.stringify({ error: 'Stream failed' })}\n\n`);
        res.end();
      }
    } else {
      // 非流式响应
      const response = await vcpClient.proxyChatCompletion(enhancedRequest);
      res.json(response);
    }
  } catch (error) {
    console.error('[Chat] Request failed:', error);
    res.status(500).json({
      error: {
        message: error instanceof Error ? error.message : 'Internal server error',
        type: 'api_error',
      },
    });
  }
});

/**
 * POST /v1/chat/enhanced
 * 增强版接口，返回记忆上下文信息
 */
router.post('/enhanced', async (req: Request, res: Response) => {
  try {
    const { messages, returnContext } = req.body;

    if (!messages || messages.length === 0) {
      return res.status(400).json({
        error: { message: 'messages is required' },
      });
    }

    // 分析意图
    const intent = memoryInjector.analyzeIntent(messages);

    // 检索记忆
    const memoryContext = await memoryInjector.retrieveMemory(intent);

    // 注入记忆
    const enhancedMessages = memoryInjector.injectMemory(messages, memoryContext);

    res.json({
      intent,
      memoryContext: returnContext ? memoryContext : undefined,
      enhancedMessages,
    });
  } catch (error) {
    res.status(500).json({
      error: {
        message: error instanceof Error ? error.message : 'Internal server error',
      },
    });
  }
});

export default router;
