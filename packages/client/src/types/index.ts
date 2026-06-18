export type PipelineState = 'idle' | 'transcribing' | 'thinking' | 'speaking';

export interface WsMessage {
  type:
    | 'session_ready'
    | 'state'
    | 'transcript'
    | 'thinking_start'
    | 'response'
    | 'audio_start'
    | 'audio_end'
    | 'browser_tts'
    | 'error'
    | 'pong';
  sessionId?: string;
  state?: PipelineState;
  text?: string;
  message?: string;
}

export interface TranscriptEntry {
  role: 'user' | 'assistant' | 'thinking';
  text: string;
  timestamp: number;
}

export interface Session {
  _id: string;
  sessionId: string;
  startTime: string;
  endTime?: string;
  durationSeconds?: number;
  status: 'active' | 'ended';
  messageCount: number;
  pipelineErrors: number;
  elevenLabsCharsUsed: number;
}

export interface Message {
  _id: string;
  sessionId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  latencyMs?: number;
  sttLatencyMs?: number;
  llmLatencyMs?: number;
  ttsLatencyMs?: number;
}

export interface AgentConfig {
  _id: string;
  name: string;
  systemPrompt: string;
  voiceId: string;
  language: string;
  maxTokens: number;
  temperature: number;
  isActive: boolean;
}

export interface ElevenLabsVoice {
  voice_id: string;
  name: string;
  preview_url: string;
  category: string;
}

export interface KnowledgeDoc {
  docId: string;
  filename: string;
  chunks: number;
  createdAt: string;
}

export interface User {
  _id: string;
  email: string;
  role: 'admin' | 'viewer';
  isActive: boolean;
  createdAt: string;
}

export interface DashboardStats {
  totalSessions: number;
  activeSessions: number;
  totalMessages: number;
  avgDurationSeconds: number;
  avgMessagesPerSession: number;
  avgLlmLatencyMs: number;
  totalPipelineErrors: number;
  elevenLabsCharsUsedThisMonth: number;
  elevenLabsMonthlyQuota: number;
  elevenLabsPercentUsed: number;
}
