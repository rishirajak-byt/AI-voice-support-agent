import mongoose, { Document, Schema } from 'mongoose';

export interface IAgentConfig extends Document {
  name: string;
  systemPrompt: string;
  voiceId: string;
  language: string;
  maxTokens: number;
  temperature: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AgentConfigSchema = new Schema<IAgentConfig>(
  {
    name: { type: String, required: true, default: 'Default Agent' },
    systemPrompt: {
      type: String,
      required: true,
      default:
        'You are a helpful voice support agent. Respond in plain spoken English only — no bullet points, no asterisks, no markdown, no lists. Keep every response to 1-3 short sentences because it will be spoken aloud. Be natural and conversational.',
    },
    voiceId: { type: String, required: true, default: '21m00Tcm4TlvDq8ikWAM' },
    language: { type: String, default: 'en' },
    maxTokens: { type: Number, default: 150 },
    temperature: { type: Number, default: 0.7 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const AgentConfig = mongoose.model<IAgentConfig>('AgentConfig', AgentConfigSchema);
