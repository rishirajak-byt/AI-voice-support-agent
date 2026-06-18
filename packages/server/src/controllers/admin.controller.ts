import { Request, Response } from 'express';
import {
  listSessions,
  getSessionMessages,
  getStats,
} from '../services/session/session.service.js';
import { AgentConfig } from '../models/AgentConfig.js';
import { listVoices } from '../services/tts/elevenlabs.service.js';

function sanitize(value: unknown, maxLen = 5000): string | undefined {
  if (typeof value !== 'string') return undefined;
  return value.trim().slice(0, maxLen);
}

// ─── Sessions ────────────────────────────────────────────────────────────────

export async function getSessions(req: Request, res: Response): Promise<void> {
  const page = Number(req.query['page']) || 1;
  const limit = Number(req.query['limit']) || 20;
  const result = await listSessions(page, limit);
  res.json(result);
}

export async function getSession(req: Request, res: Response): Promise<void> {
  const { sessionId } = req.params;
  const messages = await getSessionMessages(sessionId!);
  res.json({ messages });
}

// ─── Stats ───────────────────────────────────────────────────────────────────

export async function getDashboardStats(_req: Request, res: Response): Promise<void> {
  const stats = await getStats();
  res.json(stats);
}

// ─── Agent Configs ───────────────────────────────────────────────────────────

export async function listConfigs(_req: Request, res: Response): Promise<void> {
  const configs = await AgentConfig.find().sort({ createdAt: -1 });
  res.json(configs);
}

export async function createConfig(req: Request, res: Response): Promise<void> {
  const { name, systemPrompt, voiceId, language, maxTokens, temperature } = req.body as Record<string, unknown>;
  const config = await AgentConfig.create({
    name: sanitize(name) ?? 'New Agent',
    systemPrompt: sanitize(systemPrompt, 10000),
    voiceId: sanitize(voiceId) ?? '21m00Tcm4TlvDq8ikWAM',
    language: sanitize(language) ?? 'en',
    maxTokens: typeof maxTokens === 'number' ? Math.min(500, Math.max(50, maxTokens)) : 150,
    temperature: typeof temperature === 'number' ? Math.min(1, Math.max(0, temperature)) : 0.7,
    isActive: false,
  });
  res.status(201).json(config);
}

export async function updateConfig(req: Request, res: Response): Promise<void> {
  const id = req.params['id'] ?? req.params['configId'];

  const raw = req.body as Record<string, unknown>;
  const update: Record<string, unknown> = {};
  if (raw['name'] !== undefined) update['name'] = sanitize(raw['name']);
  if (raw['systemPrompt'] !== undefined) update['systemPrompt'] = sanitize(raw['systemPrompt'], 10000);
  if (raw['voiceId'] !== undefined) update['voiceId'] = sanitize(raw['voiceId']);
  if (raw['language'] !== undefined) update['language'] = sanitize(raw['language']);
  if (typeof raw['maxTokens'] === 'number') update['maxTokens'] = Math.min(500, Math.max(50, raw['maxTokens']));
  if (typeof raw['temperature'] === 'number') update['temperature'] = Math.min(1, Math.max(0, raw['temperature']));

  // Legacy: PUT /config with no ID → update the active config
  const filter = id ? { _id: id } : { isActive: true };

  const config = await AgentConfig.findOneAndUpdate(
    filter,
    { $set: update },
    { new: true, upsert: !id, runValidators: true },
  );
  if (!config) { res.status(404).json({ error: 'Config not found' }); return; }
  res.json(config);
}

export async function deleteConfig(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const count = await AgentConfig.countDocuments();
  if (count <= 1) { res.status(400).json({ error: 'Cannot delete the only config' }); return; }

  const config = await AgentConfig.findByIdAndDelete(id);
  if (!config) { res.status(404).json({ error: 'Config not found' }); return; }
  res.json({ success: true });
}

export async function setActiveConfig(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  await AgentConfig.updateMany({}, { $set: { isActive: false } });
  const config = await AgentConfig.findByIdAndUpdate(id, { $set: { isActive: true } }, { new: true });
  if (!config) { res.status(404).json({ error: 'Config not found' }); return; }
  res.json(config);
}

// Legacy: GET /config + PUT /config (backward compat)
export async function getAgentConfig(req: Request, res: Response): Promise<void> {
  const config = await AgentConfig.findOne({ isActive: true });
  if (!config) { res.status(404).json({ error: 'No active config found' }); return; }
  res.json(config);
}

// ─── Voices ──────────────────────────────────────────────────────────────────

export async function getVoices(_req: Request, res: Response): Promise<void> {
  const voices = await listVoices();
  res.json(voices);
}
