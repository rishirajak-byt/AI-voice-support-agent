import mongoose, { Document, Schema } from 'mongoose';

export interface IMessage extends Document {
  sessionId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  latencyMs?: number;       // LLM latency (kept for backward compat)
  sttLatencyMs?: number;    // STT latency (on user messages)
  llmLatencyMs?: number;    // LLM latency (on assistant messages)
  ttsLatencyMs?: number;    // TTS latency (on assistant messages)
}

const MessageSchema = new Schema<IMessage>(
  {
    sessionId: { type: String, required: true, index: true },
    role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
    content: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    latencyMs: { type: Number },
    sttLatencyMs: { type: Number },
    llmLatencyMs: { type: Number },
    ttsLatencyMs: { type: Number },
  },
  { timestamps: false },
);

MessageSchema.index({ sessionId: 1, timestamp: 1 });

export const Message = mongoose.model<IMessage>('Message', MessageSchema);
