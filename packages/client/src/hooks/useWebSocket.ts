import { useEffect, useRef, useCallback } from 'react';
import { useVoiceStore } from '../store/useVoiceStore';
import { WsMessage } from '../types';

const WS_URL = import.meta.env['VITE_WS_URL'] ?? `ws://${location.host}/ws`;
const MAX_RECONNECT_ATTEMPTS = 6;
const BASE_BACKOFF_MS = 1_000;

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const audioQueueRef = useRef<ArrayBuffer[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const isPlayingRef = useRef(false);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shouldReconnectRef = useRef(false);

  const {
    setSessionId,
    setPipelineState,
    addTranscriptEntry,
    setConnected,
    setError,
    setReconnecting,
  } = useVoiceStore();

  const stopAudio = useCallback(() => {
    audioQueueRef.current = [];
    isPlayingRef.current = false;
    window.speechSynthesis?.cancel();
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => null);
      audioContextRef.current = new AudioContext();
    }
  }, []);

  const playNextChunk = useCallback(async () => {
    if (isPlayingRef.current || audioQueueRef.current.length === 0) return;
    isPlayingRef.current = true;

    const chunk = audioQueueRef.current.shift()!;
    const ctx = audioContextRef.current!;

    try {
      const buffer = await ctx.decodeAudioData(chunk.slice(0));
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.onended = () => {
        isPlayingRef.current = false;
        playNextChunk();
      };
      source.start();
    } catch {
      isPlayingRef.current = false;
      playNextChunk();
    }
  }, []);

  const connect = useCallback((token?: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
      audioContextRef.current = new AudioContext();
    }

    const url = token ? `${WS_URL}?token=${encodeURIComponent(token)}` : WS_URL;
    const ws = new WebSocket(url);
    ws.binaryType = 'arraybuffer';
    wsRef.current = ws;

    ws.onopen = () => {
      reconnectAttemptsRef.current = 0;
      setConnected(true);
      setReconnecting(false);
      setError(null);
    };

    ws.onclose = () => {
      setConnected(false);
      setPipelineState('idle');

      if (shouldReconnectRef.current && reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
        const delay = Math.min(30_000, BASE_BACKOFF_MS * 2 ** reconnectAttemptsRef.current);
        reconnectAttemptsRef.current += 1;
        setReconnecting(true);
        reconnectTimerRef.current = setTimeout(() => connect(token), delay);
      } else if (reconnectAttemptsRef.current >= MAX_RECONNECT_ATTEMPTS) {
        setReconnecting(false);
        setError('Could not reconnect to server. Please refresh the page.');
      }
    };

    ws.onmessage = (event) => {
      if (event.data instanceof ArrayBuffer) {
        audioQueueRef.current.push(event.data);
        playNextChunk();
        return;
      }

      const msg = JSON.parse(event.data as string) as WsMessage;

      switch (msg.type) {
        case 'session_ready':
          if (msg.sessionId) setSessionId(msg.sessionId);
          break;
        case 'state':
          if (msg.state) setPipelineState(msg.state);
          break;
        case 'transcript':
          if (msg.text) addTranscriptEntry({ role: 'user', text: msg.text, timestamp: Date.now() });
          break;
        case 'thinking_start':
          addTranscriptEntry({ role: 'thinking', text: '', timestamp: Date.now() });
          break;
        case 'response':
          if (msg.text) addTranscriptEntry({ role: 'assistant', text: msg.text, timestamp: Date.now(), replaceThinking: true });
          break;
        case 'audio_start':
          audioQueueRef.current = [];
          break;
        case 'browser_tts':
          if (msg.text) {
            setPipelineState('speaking');
            const utterance = new SpeechSynthesisUtterance(msg.text);
            utterance.rate = 1.0;
            utterance.pitch = 1.0;
            utterance.volume = 1.0;
            utterance.onstart = () => setPipelineState('speaking');
            utterance.onend = () => setPipelineState('idle');
            utterance.onerror = () => setPipelineState('idle');
            window.speechSynthesis.cancel();
            // Small delay to ensure cancel completes before speak
            setTimeout(() => window.speechSynthesis.speak(utterance), 50);
          }
          break;
        case 'error':
          setError(msg.message ?? 'Unknown error');
          setPipelineState('idle');
          break;
      }
    };
  }, [setSessionId, setPipelineState, addTranscriptEntry, setConnected, setError, setReconnecting, playNextChunk]);

  const disconnect = useCallback(() => {
    shouldReconnectRef.current = false;
    if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    wsRef.current?.close();
    wsRef.current = null;
    audioContextRef.current?.close().catch(() => null);
    setReconnecting(false);
  }, [setReconnecting]);

  const enableReconnect = useCallback(() => {
    shouldReconnectRef.current = true;
  }, []);

  const sendAudioChunk = useCallback((chunk: ArrayBuffer) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(chunk);
    }
  }, []);

  const sendMessage = useCallback((msg: object) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const sendInterrupt = useCallback(() => {
    stopAudio();
    sendMessage({ type: 'interrupt' });
  }, [stopAudio, sendMessage]);

  useEffect(() => {
    return () => {
      shouldReconnectRef.current = false;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      disconnect();
    };
  }, [disconnect]);

  return { connect, disconnect, enableReconnect, sendAudioChunk, sendMessage, sendInterrupt, stopAudio };
}
