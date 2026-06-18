import Groq, { toFile } from 'groq-sdk';
import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';

let client: Groq | null = null;

function getClient(): Groq {
  if (!client) {
    if (!env.GROQ_API_KEY) throw new Error('GROQ_API_KEY is not set');
    client = new Groq({ apiKey: env.GROQ_API_KEY });
  }
  return client;
}

export interface SttResult {
  text: string;
  latencyMs: number;
}

export async function transcribeAudio(audioBuffer: Buffer, language = 'en'): Promise<SttResult> {
  const start = Date.now();

  const file = await toFile(audioBuffer, 'audio.webm', { type: 'audio/webm' });

  const transcription = await getClient().audio.transcriptions.create({
    file,
    model: 'whisper-large-v3-turbo',
    language: language || 'en',
    prompt: 'This is a conversation with a voice support agent.',
  });

  const latencyMs = Date.now() - start;
  logger.debug('Whisper transcription (Groq)', { latencyMs, chars: transcription.text.length });

  return { text: transcription.text.trim(), latencyMs };
}
