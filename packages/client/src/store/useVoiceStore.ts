import { create } from 'zustand';
import { PipelineState, TranscriptEntry } from '../types';

interface VoiceState {
  sessionId: string | null;
  pipelineState: PipelineState;
  transcript: TranscriptEntry[];
  isConnected: boolean;
  isRecording: boolean;
  isReconnecting: boolean;
  error: string | null;

  setSessionId: (id: string) => void;
  setPipelineState: (state: PipelineState) => void;
  addTranscriptEntry: (entry: TranscriptEntry & { replaceThinking?: boolean }) => void;
  setConnected: (v: boolean) => void;
  setRecording: (v: boolean) => void;
  setReconnecting: (v: boolean) => void;
  setError: (msg: string | null) => void;
  reset: () => void;
}

export const useVoiceStore = create<VoiceState>((set) => ({
  sessionId: null,
  pipelineState: 'idle',
  transcript: [],
  isConnected: false,
  isRecording: false,
  isReconnecting: false,
  error: null,

  setSessionId: (id) => set({ sessionId: id }),
  setPipelineState: (state) => set({ pipelineState: state }),
  addTranscriptEntry: (entry) =>
    set((s) => {
      if (entry.replaceThinking) {
        // Remove the last thinking entry and add the real response
        const filtered = s.transcript.filter((e, i) =>
          !(e.role === 'thinking' && i === s.transcript.length - 1),
        );
        return { transcript: [...filtered, { role: entry.role, text: entry.text, timestamp: entry.timestamp }] };
      }
      return { transcript: [...s.transcript, entry] };
    }),
  setConnected: (v) => set({ isConnected: v }),
  setRecording: (v) => set({ isRecording: v }),
  setReconnecting: (v) => set({ isReconnecting: v }),
  setError: (msg) => set({ error: msg }),
  reset: () =>
    set({
      sessionId: null,
      pipelineState: 'idle',
      transcript: [],
      isConnected: false,
      isRecording: false,
      isReconnecting: false,
      error: null,
    }),
}));
