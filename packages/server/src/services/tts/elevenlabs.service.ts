import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';
import { ApiQuotaError, ApiRateLimitError } from '../../utils/errors.js';

const BASE_URL = 'https://api.elevenlabs.io/v1';

export interface TtsResult {
  totalBytes: number;
  charsUsed: number;
  latencyMs: number;
}

export async function streamTTS(
  text: string,
  voiceId: string,
  onChunk: (chunk: Buffer) => void,
): Promise<TtsResult> {
  if (!env.ELEVENLABS_API_KEY) {
    throw new Error('ELEVENLABS_API_KEY is not set');
  }

  const start = Date.now();

  const response = await fetch(`${BASE_URL}/text-to-speech/${voiceId}/stream`, {
    method: 'POST',
    headers: {
      'xi-api-key': env.ELEVENLABS_API_KEY,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text,
      model_id: 'eleven_turbo_v2',
      voice_settings: { stability: 0.5, similarity_boost: 0.75 },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    if (response.status === 401) throw new ApiQuotaError('ElevenLabs');
    if (response.status === 429) throw new ApiRateLimitError('ElevenLabs');
    if (response.status === 422) {
      let parsed: { detail?: { status?: string } } = {};
      try { parsed = JSON.parse(body); } catch { /* ignore */ }
      if (parsed.detail?.status === 'quota_exceeded') throw new ApiQuotaError('ElevenLabs');
    }
    throw new Error(`ElevenLabs error ${response.status}: ${body}`);
  }

  if (!response.body) throw new Error('No response body from ElevenLabs');

  const reader = response.body.getReader();
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = Buffer.from(value);
    totalBytes += chunk.length;
    onChunk(chunk);
  }

  const latencyMs = Date.now() - start;
  logger.debug('ElevenLabs TTS stream complete', { latencyMs, bytes: totalBytes });

  return { totalBytes, charsUsed: text.length, latencyMs };
}

export async function listVoices(): Promise<Array<{ voice_id: string; name: string; preview_url: string; category: string }>> {
  if (!env.ELEVENLABS_API_KEY) throw new Error('ELEVENLABS_API_KEY is not set');

  const response = await fetch(`${BASE_URL}/voices`, {
    headers: { 'xi-api-key': env.ELEVENLABS_API_KEY },
  });

  if (!response.ok) {
    if (response.status === 401) throw new ApiQuotaError('ElevenLabs');
    throw new Error(`ElevenLabs voices error ${response.status}`);
  }

  const data = await response.json() as { voices: Array<{ voice_id: string; name: string; preview_url: string; category: string }> };
  return data.voices;
}
