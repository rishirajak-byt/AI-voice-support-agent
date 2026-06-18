import { v4 as uuidv4 } from 'uuid';
import { Session } from '../../models/Session.js';
import { Message, IMessage } from '../../models/Message.js';
import { AgentConfig, IAgentConfig } from '../../models/AgentConfig.js';
import { logger } from '../../utils/logger.js';

export async function getOrCreateDefaultConfig(): Promise<IAgentConfig> {
  let config = await AgentConfig.findOne({ isActive: true });
  if (!config) {
    config = await AgentConfig.create({});
    logger.info('Created default agent config', { id: config._id });
  }
  return config;
}

export async function createSession(userId?: string): Promise<{ sessionId: string; config: IAgentConfig }> {
  const config = await getOrCreateDefaultConfig();
  const sessionId = uuidv4();

  await Session.create({ sessionId, agentConfigId: config._id, userId });
  logger.info('Session created', { sessionId });

  return { sessionId, config };
}

export async function saveMessage(
  sessionId: string,
  role: IMessage['role'],
  content: string,
  llmLatencyMs?: number,
  sttLatencyMs?: number,
  ttsLatencyMs?: number,
): Promise<void> {
  await Message.create({
    sessionId,
    role,
    content,
    latencyMs: llmLatencyMs,
    llmLatencyMs,
    sttLatencyMs,
    ttsLatencyMs,
  });
  await Session.updateOne({ sessionId }, { $inc: { messageCount: 1 } });
}

export async function recordPipelineError(sessionId: string): Promise<void> {
  await Session.updateOne({ sessionId }, { $inc: { pipelineErrors: 1 } });
}

export async function recordCharsUsed(sessionId: string, chars: number): Promise<void> {
  await Session.updateOne({ sessionId }, { $inc: { elevenLabsCharsUsed: chars } });
}

export async function endSession(sessionId: string): Promise<void> {
  const session = await Session.findOne({ sessionId });
  if (!session) return;

  const endTime = new Date();
  const durationSeconds = Math.round(
    (endTime.getTime() - session.startTime.getTime()) / 1000,
  );

  await Session.updateOne({ sessionId }, { endTime, durationSeconds, status: 'ended' });
  logger.info('Session ended', { sessionId, durationSeconds });
}

export async function listSessions(page = 1, limit = 20, userId?: string) {
  const skip = (page - 1) * limit;
  const filter = userId ? { userId } : {};
  const [sessions, total] = await Promise.all([
    Session.find(filter).sort({ startTime: -1 }).skip(skip).limit(limit).populate('agentConfigId'),
    Session.countDocuments(filter),
  ]);
  return { sessions, total, page, limit };
}

export async function getSessionMessages(sessionId: string) {
  return Message.find({ sessionId }).sort({ timestamp: 1 });
}

export async function getStats() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalSessions,
    activeSessions,
    totalMessages,
    durationAgg,
    latencyAgg,
    errorAgg,
    charAgg,
  ] = await Promise.all([
    Session.countDocuments(),
    Session.countDocuments({ status: 'active' }),
    Message.countDocuments({ role: { $ne: 'system' } }),
    Session.aggregate([
      { $match: { durationSeconds: { $exists: true } } },
      { $group: { _id: null, avg: { $avg: '$durationSeconds' }, avgMsgs: { $avg: '$messageCount' } } },
    ]),
    Message.aggregate([
      { $match: { role: 'assistant', llmLatencyMs: { $exists: true } } },
      { $group: { _id: null, avg: { $avg: '$llmLatencyMs' } } },
    ]),
    Session.aggregate([
      { $group: { _id: null, total: { $sum: '$pipelineErrors' } } },
    ]),
    Session.aggregate([
      { $match: { startTime: { $gte: monthStart } } },
      { $group: { _id: null, total: { $sum: '$elevenLabsCharsUsed' } } },
    ]),
  ]);

  const elevenLabsMonthlyQuota = 10_000;
  const elevenLabsCharsUsedThisMonth = charAgg[0]?.total ?? 0;

  return {
    totalSessions,
    activeSessions,
    totalMessages,
    avgDurationSeconds: Math.round(durationAgg[0]?.avg ?? 0),
    avgMessagesPerSession: Math.round((durationAgg[0]?.avgMsgs ?? 0) * 10) / 10,
    avgLlmLatencyMs: Math.round(latencyAgg[0]?.avg ?? 0),
    totalPipelineErrors: errorAgg[0]?.total ?? 0,
    elevenLabsCharsUsedThisMonth,
    elevenLabsMonthlyQuota,
    elevenLabsPercentUsed: Math.round((elevenLabsCharsUsedThisMonth / elevenLabsMonthlyQuota) * 100),
  };
}
