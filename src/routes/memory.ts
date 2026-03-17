/**
 * Memory 路由 - 记忆管理接口
 */

import { Router, Request, Response } from 'express';
import { vcpClient } from '../services/vcp-client';
import { progressTracker } from '../services/progress-tracker';

const router = Router();

/**
 * GET /memory/search
 * 检索记忆
 */
router.get('/search', async (req: Request, res: Response) => {
  try {
    const { query, diary, k } = req.query;

    if (!query) {
      return res.status(400).json({
        error: { message: 'query is required' },
      });
    }

    const results = await vcpClient.searchMemory(
      diary as string || 'Root',
      query as string,
      parseInt(k as string) || 5
    );

    res.json({
      query,
      diary: diary || 'Root',
      count: results.length,
      results,
    });
  } catch (error) {
    res.status(500).json({
      error: {
        message: error instanceof Error ? error.message : 'Search failed',
      },
    });
  }
});

/**
 * POST /memory/store
 * 存储记忆
 */
router.post('/store', async (req: Request, res: Response) => {
  try {
    const { diary, content, tags, date } = req.body;

    if (!diary || !content) {
      return res.status(400).json({
        error: { message: 'diary and content are required' },
      });
    }

    const result = await vcpClient.storeMemory(diary, content, tags || [], date);

    res.json(result);
  } catch (error) {
    res.status(500).json({
      error: {
        message: error instanceof Error ? error.message : 'Store failed',
      },
    });
  }
});

/**
 * POST /memory/mistake
 * 记录错题
 */
router.post('/mistake', async (req: Request, res: Response) => {
  try {
    const { subject, topic, question, wrongAnswer, correctAnswer, analysis, tags } = req.body;

    if (!subject || !topic || !question) {
      return res.status(400).json({
        error: { message: 'subject, topic and question are required' },
      });
    }

    await progressTracker.recordMistake({
      subject,
      topic,
      question,
      wrongAnswer,
      correctAnswer,
      analysis,
      tags,
    });

    res.json({
      status: 'success',
      message: 'Mistake recorded',
    });
  } catch (error) {
    res.status(500).json({
      error: {
        message: error instanceof Error ? error.message : 'Record failed',
      },
    });
  }
});

/**
 * POST /memory/progress
 * 记录学习进度
 */
router.post('/progress', async (req: Request, res: Response) => {
  try {
    const { subject, topic, duration, understanding, notes } = req.body;

    if (!subject || !topic) {
      return res.status(400).json({
        error: { message: 'subject and topic are required' },
      });
    }

    await progressTracker.recordProgress({
      subject,
      topic,
      duration: duration || 0,
      understanding: understanding || 3,
      notes,
      timestamp: new Date(),
    });

    res.json({
      status: 'success',
      message: 'Progress recorded',
    });
  } catch (error) {
    res.status(500).json({
      error: {
        message: error instanceof Error ? error.message : 'Record failed',
      },
    });
  }
});

/**
 * GET /memory/stats
 * 获取学习统计
 */
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const { subject } = req.query;
    const stats = await progressTracker.getStats(subject as string);
    res.json(stats);
  } catch (error) {
    res.status(500).json({
      error: {
        message: error instanceof Error ? error.message : 'Get stats failed',
      },
    });
  }
});

export default router;
