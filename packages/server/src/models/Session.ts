import mongoose, { Document, Schema } from 'mongoose';

export interface ISession extends Document {
  sessionId: string;
  agentConfigId: mongoose.Types.ObjectId;
  userId?: string;
  startTime: Date;
  endTime?: Date;
  durationSeconds?: number;
  status: 'active' | 'ended';
  messageCount: number;
  pipelineErrors: number;
  elevenLabsCharsUsed: number;
}

const SessionSchema = new Schema<ISession>(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    agentConfigId: { type: Schema.Types.ObjectId, ref: 'AgentConfig', required: true },
    userId: { type: String, index: true },
    startTime: { type: Date, required: true, default: Date.now },
    endTime: { type: Date },
    durationSeconds: { type: Number },
    status: { type: String, enum: ['active', 'ended'], default: 'active' },
    messageCount: { type: Number, default: 0 },
    pipelineErrors: { type: Number, default: 0 },
    elevenLabsCharsUsed: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const Session = mongoose.model<ISession>('Session', SessionSchema);
