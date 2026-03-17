/**
 * VCPBridge - 考研备考辅助系统中间件
 *
 * 功能：
 * 1. LLM 代理 - 自动注入记忆上下文
 * 2. 记忆管理 - 检索和存储学习记忆
 * 3. 进度追踪 - 记录学习进度和错题
 */

import express from 'express';
import { config } from './config';
import chatRoutes from './routes/chat';
import memoryRoutes from './routes/memory';
import healthRoutes from './routes/health';

const app = express();

// 中间件
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 请求日志
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// 路由
app.use('/v1/chat', chatRoutes);
app.use('/memory', memoryRoutes);
app.use('/health', healthRoutes);

// 根路径
app.get('/', (req, res) => {
  res.json({
    name: 'VCPBridge',
    version: '1.0.0',
    description: '考研备考辅助系统中间件',
    endpoints: {
      chat: {
        'POST /v1/chat/completions': 'LLM 代理（自动注入记忆）',
        'POST /v1/chat/enhanced': '增强版（返回记忆上下文）',
      },
      memory: {
        'GET /memory/search': '检索记忆',
        'POST /memory/store': '存储记忆',
        'POST /memory/mistake': '记录错题',
        'POST /memory/progress': '记录学习进度',
        'GET /memory/stats': '获取学习统计',
      },
      health: {
        'GET /health': '健康检查',
        'GET /health/ready': '就绪检查',
        'GET /health/live': '存活检查',
      },
    },
  });
});

// 错误处理
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[Error]', err);
  res.status(500).json({
    error: {
      message: err.message || 'Internal server error',
      type: 'server_error',
    },
  });
});

// 启动服务器
app.listen(config.port, () => {
  console.log('');
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║                     VCPBridge v1.0.0                      ║');
  console.log('║              考研备考辅助系统中间件                         ║');
  console.log('╠═══════════════════════════════════════════════════════════╣');
  console.log(`║  Server: http://localhost:${config.port}                        ║`);
  console.log(`║  VCP:    ${config.vcp.baseUrl.padEnd(36)}       ║`);
  console.log('╚═══════════════════════════════════════════════════════════╝');
  console.log('');
});

export default app;
