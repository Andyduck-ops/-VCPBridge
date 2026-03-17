/**
 * Health 路由 - 健康检查
 */

import { Router, Request, Response } from 'express';
import { vcpClient } from '../services/vcp-client';
import { config } from '../config';

const router = Router();

/**
 * GET /health
 * 健康检查
 */
router.get('/', async (req: Request, res: Response) => {
  const vcpHealthy = await vcpClient.healthCheck();

  const status = {
    service: 'VCPBridge',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    connections: {
      vcp: {
        url: config.vcp.baseUrl,
        status: vcpHealthy ? 'healthy' : 'unhealthy',
      },
    },
  };

  res.status(vcpHealthy ? 200 : 503).json(status);
});

/**
 * GET /health/ready
 * 就绪检查
 */
router.get('/ready', async (req: Request, res: Response) => {
  const vcpHealthy = await vcpClient.healthCheck();

  if (vcpHealthy) {
    res.json({ ready: true });
  } else {
    res.status(503).json({ ready: false, reason: 'VCPToolBox not reachable' });
  }
});

/**
 * GET /health/live
 * 存活检查
 */
router.get('/live', (req: Request, res: Response) => {
  res.json({ alive: true });
});

export default router;
