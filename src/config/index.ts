/**
 * VCPBridge 配置管理
 */

import dotenv from 'dotenv';
import type { BridgeConfig } from '../types';

dotenv.config();

export const config: BridgeConfig = {
  port: parseInt(process.env.PORT || '6006', 10),

  vcp: {
    baseUrl: process.env.VCP_BASE_URL || 'http://localhost:6005',
    apiKey: process.env.VCP_API_KEY || '',
    vcpKey: process.env.VCP_KEY || '',
    timeout: parseInt(process.env.VCP_TIMEOUT || '30000', 10),
  },

  llm: {
    baseUrl: process.env.LLM_BASE_URL || 'https://api.openai.com/v1',
    apiKey: process.env.LLM_API_KEY || '',
    model: process.env.LLM_MODEL || 'gpt-4',
  },

  subjects: [
    {
      name: '数学',
      diaries: ['数学'],
      topics: ['高等数学', '线性代数', '概率论'],
    },
    {
      name: '英语',
      diaries: ['英语'],
      topics: ['词汇', '语法', '阅读', '作文'],
    },
    {
      name: '政治',
      diaries: ['政治'],
      topics: ['马原', '毛中特', '史纲', '思修', '时政'],
    },
    {
      name: '专业课',
      diaries: ['专业课'],
      topics: [],
    },
  ],

  memoryRules: [
    { intent: 'review', queryTemplate: '[[$subject::Time::$timeRange]]' },
    { intent: 'practice', queryTemplate: '[[错题本:$topic::Rerank]]' },
    { intent: 'weakness', queryTemplate: '[[VCP元思考:$topic]]' },
    { intent: 'learn', queryTemplate: '[[$subject:$topic]]' },
  ],
};

export function getSubjectByName(name: string) {
  return config.subjects.find((s) => s.name === name);
}

export function getSubjectByTopic(topic: string) {
  return config.subjects.find((s) => s.topics.includes(topic));
}
