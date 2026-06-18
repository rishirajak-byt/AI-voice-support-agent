import WebSocket from 'ws';
import { env } from '../config/env.js';
import { transcribeAudio } from '../services/stt/whisper.service.js';
import { generateResponse, ChatMessage } from '../services/llm/gpt.service.js';
import { streamTTS } from '../services/tts/elevenlabs.service.js';
import { saveMessage, recordPipelineError, recordCharsUsed } from '../services/session/session.service.js';
import { IAgentConfig } from '../models/AgentConfig.js';
import { logger } from '../utils/logger.js';
import { withTimeout, ApiQuotaError, ApiRateLimitError, PipelineTimeoutError } from '../utils/errors.js';
import { retrieveRelevantChunks } from '../services/rag/rag.service.js';

export type PipelineState = 'idle' | 'transcribing' | 'thinking' | 'speaking';

export interface PipelineContext {
  sessionId: string;
  config: IAgentConfig;
  history: ChatMessage[];
  ws: WebSocket;
  setState: (state: PipelineState) => void;
}

function send(ws: WebSocket, data: object): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

function userFriendlyError(err: unknown): string {
  if (err instanceof ApiQuotaError) return err.message;
  if (err instanceof ApiRateLimitError) return err.message;
  if (err instanceof PipelineTimeoutError) return 'The request took too long. Please try again.';
  return 'An error occurred. Please try again.';
}

export async function runPipeline(
  audioBuffer: Buffer,
  ctx: PipelineContext,
): Promise<void> {
  const { sessionId, config, history, ws, setState } = ctx;
  const pipelineStart = Date.now();

  try {
    // --- Stage 1: Speech-to-Text ---
    setState('transcribing');
    send(ws, { type: 'state', state: 'transcribing' });

    let sttResult: { text: string; latencyMs: number };
    try {
      sttResult = await withTimeout(
        transcribeAudio(audioBuffer, config.language),
        10_000,
        'transcription',
      );
    } catch (sttErr) {
      const msg = sttErr instanceof Error ? sttErr.message : '';
      if (msg.includes('valid media file') || msg.includes('invalid_request')) {
        // Audio too short or malformed — silently reset, no error banner
        setState('idle');
        send(ws, { type: 'state', state: 'idle' });
        return;
      }
      throw sttErr;
    }

    const { text: transcript, latencyMs: sttLatency } = sttResult;

    if (!transcript) {
      setState('idle');
      return;
    }

    send(ws, { type: 'transcript', text: transcript });
    await saveMessage(sessionId, 'user', transcript, undefined, sttLatency);

    // Build conversation history for LLM
    if (history.length === 0) {
      // Inject RAG context into system prompt if knowledge base has documents
      const ragChunks = await retrieveRelevantChunks(transcript, 3);
      const basePrompt = config.systemPrompt;
      const systemPrompt = ragChunks.length > 0
        ? `${basePrompt}\n\nRelevant context:\n${ragChunks.map(c => c.text).join('\n\n')}`
        : basePrompt;
      history.push({ role: 'system', content: systemPrompt });
    } else {
      // Update RAG context for each turn
      const ragChunks = await retrieveRelevantChunks(transcript, 3);
      if (ragChunks.length > 0) {
        const contextMsg = ragChunks.map(c => c.text).join('\n\n');
        history.push({ role: 'system', content: `Relevant context for this question:\n${contextMsg}` });
      }
    }
    history.push({ role: 'user', content: transcript });

    // --- Stage 2: LLM ---
    setState('thinking');
    send(ws, { type: 'state', state: 'thinking' });
    send(ws, { type: 'thinking_start' });

    const { text: responseText, latencyMs: llmLatency } = await withTimeout(
      generateResponse(history, config.maxTokens, config.temperature),
      10_000,
      'LLM',
    );

    history.push({ role: 'assistant', content: responseText });
    send(ws, { type: 'response', text: responseText });

    // Clean text for TTS — remove markdown that would be read aloud
    const ttsText = responseText
      .replace(/\*\*(.+?)\*\*/g, '$1')   // **bold** → bold
      .replace(/\*(.+?)\*/g, '$1')        // *italic* → italic
      .replace(/^\s*[\*\-\•]\s*/gm, '')   // bullet points
      .replace(/#{1,6}\s/g, '')           // headings
      .replace(/`(.+?)`/g, '$1')          // `code`
      .replace(/\n+/g, '. ')              // newlines → pause
      .trim();

    // --- Stage 3: Text-to-Speech ---
    setState('speaking');
    send(ws, { type: 'state', state: 'speaking' });

    let ttsLatency = 0;

    if (env.ELEVENLABS_API_KEY) {
      // Try ElevenLabs streaming first
      try {
        send(ws, { type: 'audio_start' });
        const ttsStart = Date.now();
        const ttsResult = await withTimeout(
          streamTTS(ttsText, config.voiceId, (chunk) => {
            if (ws.readyState === WebSocket.OPEN) ws.send(chunk);
          }),
          15_000,
          'TTS',
        );
        ttsLatency = Date.now() - ttsStart;
        await recordCharsUsed(sessionId, ttsResult.charsUsed);
        send(ws, { type: 'audio_end' });
      } catch (ttsErr) {
        logger.warn('ElevenLabs TTS failed, falling back to browser TTS', { error: ttsErr instanceof Error ? ttsErr.message : ttsErr });
        send(ws, { type: 'browser_tts', text: ttsText });
      }
    } else {
      // No ElevenLabs key — use browser TTS
      send(ws, { type: 'browser_tts', text: ttsText });
    }

    await saveMessage(sessionId, 'assistant', responseText, llmLatency, undefined, ttsLatency || undefined);

    setState('idle');
    send(ws, { type: 'state', state: 'idle' });

    logger.info('Pipeline complete', {
      sessionId,
      totalLatencyMs: Date.now() - pipelineStart,
      sttLatency,
      llmLatency,
      ttsLatency,
    });
  } catch (err) {
    const errDetail = err instanceof Error
      ? { message: err.message, name: err.name, stack: err.stack }
      : String(err);
    logger.error('Pipeline error', { sessionId, error: errDetail });
    await recordPipelineError(sessionId);
    send(ws, { type: 'error', message: userFriendlyError(err) });
    setState('idle');
    send(ws, { type: 'state', state: 'idle' });
  }
}
