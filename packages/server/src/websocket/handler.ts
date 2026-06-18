import WebSocket, { WebSocketServer } from 'ws';
import http from 'http';
import jwt from 'jsonwebtoken';
import { createSession, endSession } from '../services/session/session.service.js';
import { runPipeline, PipelineState, PipelineContext } from './pipeline.js';
import { ChatMessage } from '../services/llm/gpt.service.js';
import { logger } from '../utils/logger.js';
import { env } from '../config/env.js';

interface ClientState {
  sessionId: string;
  config: PipelineContext['config'];
  history: ChatMessage[];
  pipelineState: PipelineState;
  audioChunks: Buffer[];
}

function extractUserId(req: http.IncomingMessage): string | undefined {
  try {
    const url = new URL(req.url ?? '', `http://${req.headers.host}`);
    const token = url.searchParams.get('token');
    if (!token) return undefined;
    const payload = jwt.verify(token, env.JWT_SECRET) as { userId?: string; email?: string };
    return payload.userId ?? payload.email;
  } catch {
    return undefined;
  }
}

export function attachWebSocketServer(server: http.Server): WebSocketServer {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', async (ws: WebSocket, req: http.IncomingMessage) => {
    logger.info('WebSocket client connected');

    const userId = extractUserId(req);
    let state: ClientState | null = null;

    try {
      const { sessionId, config } = await createSession(userId);
      state = {
        sessionId,
        config,
        history: [],
        pipelineState: 'idle',
        audioChunks: [],
      };

      ws.send(JSON.stringify({ type: 'session_ready', sessionId }));
    } catch (err) {
      logger.error('Failed to create session', { error: err });
      ws.close(1011, 'Session creation failed');
      return;
    }

    ws.on('message', async (data, isBinary) => {
      if (!state) return;

      if (isBinary) {
        state.audioChunks.push(data as Buffer);
        return;
      }

      let msg: { type: string };
      try {
        msg = JSON.parse(data.toString());
      } catch {
        return;
      }

      if (msg.type === 'audio_end') {
        if (state.pipelineState !== 'idle') return;
        if (state.audioChunks.length === 0) return;

        const audioBuffer = Buffer.concat(state.audioChunks);
        state.audioChunks = [];

        // Ignore empty buffers
        if (audioBuffer.length === 0) return;

        const ctx: PipelineContext = {
          sessionId: state.sessionId,
          config: state.config,
          history: state.history,
          ws,
          setState: (s) => { state!.pipelineState = s; },
        };

        await runPipeline(audioBuffer, ctx);
      }

      if (msg.type === 'interrupt') {
        // Client is interrupting — reset state so next audio_end triggers fresh pipeline
        state.audioChunks = [];
        state.pipelineState = 'idle';
        ws.send(JSON.stringify({ type: 'state', state: 'idle' }));
      }

      if (msg.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong' }));
      }
    });

    ws.on('close', async () => {
      if (state) {
        await endSession(state.sessionId);
        logger.info('WebSocket client disconnected', { sessionId: state.sessionId });
      }
    });

    ws.on('error', (err) => {
      logger.error('WebSocket error', { error: err });
    });
  });

  return wss;
}
