/**
 * 学习进度追踪服务
 */

import { vcpClient } from './vcp-client';
import type { ProgressRecord } from '../types';

export class ProgressTracker {
  /**
   * 记录学习进度
   */
  async recordProgress(record: ProgressRecord): Promise<void> {
    const content = this.formatProgressContent(record);
    const tags = this.generateTags(record);

    await vcpClient.storeMemory('学习进度', content, tags, this.formatDate(record.timestamp));
  }

  /**
   * 记录错题
   */
  async recordMistake(params: {
    subject: string;
    topic: string;
    question: string;
    wrongAnswer: string;
    correctAnswer: string;
    analysis: string;
    tags?: string[];
  }): Promise<void> {
    const content = this.formatMistakeContent(params);
    const tags = [params.subject, params.topic, '错题', ...(params.tags || [])];

    await vcpClient.storeMemory('错题本', content, tags);
  }

  /**
   * 记录知识点学习
   */
  async recordKnowledge(params: {
    subject: string;
    topic: string;
    content: string;
    understanding: number;
    needsReview: boolean;
  }): Promise<void> {
    const tags = [params.subject, params.topic, '知识点'];
    if (params.needsReview) {
      tags.push('待复习');
    }

    await vcpClient.storeMemory(params.subject, params.content, tags);
  }

  /**
   * 获取学习统计
   */
  async getStats(subject?: string): Promise<{
    totalStudyTime: number;
    topicsStudied: number;
    mistakesCount: number;
    weakAreas: string[];
  }> {
    // 简化实现，实际需要从 VCPToolBox 查询
    return {
      totalStudyTime: 0,
      topicsStudied: 0,
      mistakesCount: 0,
      weakAreas: [],
    };
  }

  /**
   * 格式化进度内容
   */
  private formatProgressContent(record: ProgressRecord): string {
    const lines = [
      `# 学习记录`,
      ``,
      `- **学科**: ${record.subject}`,
      `- **主题**: ${record.topic}`,
      `- **时长**: ${record.duration} 分钟`,
      `- **理解程度**: ${'★'.repeat(record.understanding)}${'☆'.repeat(5 - record.understanding)}`,
      ``,
    ];

    if (record.notes) {
      lines.push(`## 笔记`);
      lines.push(record.notes);
    }

    return lines.join('\n');
  }

  /**
   * 格式化错题内容
   */
  private formatMistakeContent(params: {
    subject: string;
    topic: string;
    question: string;
    wrongAnswer: string;
    correctAnswer: string;
    analysis: string;
  }): string {
    return [
      `# 错题记录`,
      ``,
      `- **学科**: ${params.subject}`,
      `- **主题**: ${params.topic}`,
      ``,
      `## 题目`,
      params.question,
      ``,
      `## 错误答案`,
      params.wrongAnswer,
      ``,
      `## 正确答案`,
      params.correctAnswer,
      ``,
      `## 解析`,
      params.analysis,
    ].join('\n');
  }

  /**
   * 生成标签
   */
  private generateTags(record: ProgressRecord): string[] {
    const tags = [record.subject, record.topic, '学习进度'];

    if (record.understanding <= 2) {
      tags.push('薄弱');
    } else if (record.understanding >= 4) {
      tags.push('掌握良好');
    }

    return tags;
  }

  /**
   * 格式化日期
   */
  private formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }
}

// 默认实例
export const progressTracker = new ProgressTracker();
