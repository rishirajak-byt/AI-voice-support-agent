import OpenAI from 'openai';
import Groq from 'groq-sdk';
import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';
import { ApiRateLimitError } from '../../utils/errors.js';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

let openaiClient: OpenAI | null = null;
let groqClient: Groq | null = null;

function getOpenAI(): OpenAI {
  if (!openaiClient) {
    if (!env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is not set');
    openaiClient = new OpenAI({ apiKey: env.OPENAI_API_KEY });
  }
  return openaiClient;
}

function getGroq(): Groq {
  if (!groqClient) {
    if (!env.GROQ_API_KEY) throw new Error('GROQ_API_KEY is not set');
    groqClient = new Groq({ apiKey: env.GROQ_API_KEY });
  }
  return groqClient;
}

export interface LlmResult {
  text: string;
  latencyMs: number;
}

export async function generateResponse(
  messages: ChatMessage[],
  maxTokens = 150,
  temperature = 0.7,
): Promise<LlmResult> {
  const start = Date.now();

  let text: string;

  try {
    if (env.LLM_PROVIDER === 'groq') {
      const completion = await getGroq().chat.completions.create({
        model: 'llama-3.1-8b-instant',
        messages,
        max_tokens: maxTokens,
        temperature,
      });
      text = completion.choices[0]?.message?.content ?? '';
    } else {
      const completion = await getOpenAI().chat.completions.create({
        model: 'gpt-4o',
        messages,
        max_tokens: maxTokens,
        temperature,
      });
      text = completion.choices[0]?.message?.content ?? '';
    }
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status;
    if (status === 429) throw new ApiRateLimitError(env.LLM_PROVIDER === 'groq' ? 'Groq' : 'OpenAI');
    throw err;
  }

  const latencyMs = Date.now() - start;
  logger.debug('LLM response', { provider: env.LLM_PROVIDER, latencyMs, chars: text.length });

  return { text: text.trim(), latencyMs };
}
