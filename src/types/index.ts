/**
 * VCPBridge 类型定义
 */

// ============ 消息类型 ============

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  name?: string;
}

export interface ChatCompletionRequest {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  top_p?: number;
  max_tokens?: number;
  stream?: boolean;
  stop?: string[];
  presence_penalty?: number;
  frequency_penalty?: number;
  user?: string;
}

export interface ChatCompletionChoice {
  index: number;
  message: ChatMessage;
  finish_reason: string;
}

export interface ChatCompletionResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: ChatCompletionChoice[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

// ============ VCPToolBox 类型 ============

export interface VCPConfig {
  baseUrl: string;
  apiKey: string;
  vcpKey?: string;
  timeout?: number;
}

export interface VCPMemorySearchRequest {
  diary: string;
  query: string;
  k?: number;
  syntax?: 'full' | 'rag' | 'threshold-full' | 'threshold-rag';
  modifiers?: {
    time?: string;
    group?: boolean;
    rerank?: boolean;
  };
}

export interface VCPMemorySearchResult {
  text: string;
  score: number;
  sourceFile: string;
  matchedTags?: string[];
}

export interface VCPMemoryStoreRequest {
  diary: string;
  content: string;
  tags?: string[];
  date?: string;
}

export interface VCPMemoryStoreResponse {
  status: 'success' | 'error';
  message: string;
  path?: string;
}

// ============ VCPBridge 扩展类型 ============

export interface IntentAnalysis {
  subject: string | null;
  topic: string | null;
  action: 'learn' | 'review' | 'practice' | 'ask' | 'unknown';
  confidence: number;
}

export interface MemoryContext {
  relevantKnowledge: VCPMemorySearchResult[];
  relatedMistakes: VCPMemorySearchResult[];
  learningProgress: VCPMemorySearchResult[];
  summary: string;
}

export interface ProgressRecord {
  subject: string;
  topic: string;
  duration: number;
  understanding: number; // 1-5
  notes?: string;
  timestamp: Date;
}

// ============ 配置类型 ============

export interface SubjectConfig {
  name: string;
  diaries: string[];
  topics: string[];
}

export interface BridgeConfig {
  port: number;
  vcp: VCPConfig;
  llm: {
    baseUrl: string;
    apiKey: string;
    model: string;
  };
  subjects: SubjectConfig[];
  memoryRules: {
    intent: string;
    queryTemplate: string;
  }[];
}
