# VCPBridge

考研备考辅助系统中间件 - 连接 OpenMAIC 课程生成与 VCPToolBox 记忆系统。

## 架构

```
┌───────────────┐      ┌───────────────┐      ┌───────────────┐
│   OpenMAIC    │─────▶│  VCPBridge    │─────▶│  VCPToolBox   │
│  (课程生成)    │      │  (代理层)      │      │  (记忆系统)    │
└───────────────┘      └───────────────┘      └───────────────┘
```

## 功能

### 1. LLM 代理 (`/v1/chat/completions`)
- 自动分析用户意图
- 检索相关记忆上下文
- 注入到 LLM 请求中
- 支持流式响应

### 2. 记忆管理 (`/memory/*`)
- 检索记忆
- 存储记忆
- 错题记录
- 进度追踪

### 3. 健康检查 (`/health`)
- 服务状态
- VCPToolBox 连接状态

## 快速开始

### 安装

```bash
npm install
```

### 配置

```bash
cp .env.example .env
# 编辑 .env 配置 VCPToolBox 地址和密钥
```

### 运行

```bash
npm run dev    # 开发模式
npm run build  # 编译
npm start      # 生产模式
```

## API 文档

### POST /v1/chat/completions

代理 LLM 请求，自动注入记忆上下文。

```json
{
  "model": "gpt-4",
  "messages": [
    { "role": "user", "content": "帮我复习高数极限" }
  ],
  "stream": false
}
```

**响应：** 标准 OpenAI ChatCompletion 格式

### GET /memory/search

检索记忆。

```
GET /memory/search?query=极限&diary=数学&k=5
```

### POST /memory/store

存储记忆。

```json
{
  "diary": "数学",
  "content": "极限的ε-δ定义...",
  "tags": ["高数", "极限", "重点"],
  "date": "2024-03-17"
}
```

### POST /memory/mistake

记录错题。

```json
{
  "subject": "数学",
  "topic": "极限",
  "question": "求 lim(x→0) sin(x)/x",
  "wrongAnswer": "0",
  "correctAnswer": "1",
  "analysis": "这是重要极限..."
}
```

### POST /memory/progress

记录学习进度。

```json
{
  "subject": "数学",
  "topic": "极限",
  "duration": 30,
  "understanding": 4,
  "notes": "今天学习了极限的定义..."
}
```

## 配置说明

| 变量 | 说明 | 默认值 |
|------|------|--------|
| PORT | 服务端口 | 6006 |
| VCP_BASE_URL | VCPToolBox 地址 | http://localhost:6005 |
| VCP_API_KEY | VCPToolBox API 密钥 | - |
| LLM_BASE_URL | LLM API 地址 | https://api.openai.com/v1 |
| LLM_API_KEY | LLM API 密钥 | - |

## 与 OpenMAIC 集成

在 OpenMAIC 中配置 LLM 提供商：

```typescript
// OpenMAIC 配置
{
  provider: 'openai-compatible',
  baseUrl: 'http://localhost:6006/v1',
  model: 'gpt-4'
}
```

## 开发

```bash
npm run dev      # 开发模式（热重载）
npm run build    # 编译 TypeScript
npm run test     # 运行测试
npm run lint     # 代码检查
```

## 许可证

MIT
