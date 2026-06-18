import { useCallback } from 'react';
import { useVoiceStore } from '../../store/useVoiceStore';
import { useWebSocket } from '../../hooks/useWebSocket';
import { useAudioCapture } from '../../hooks/useAudioCapture';
import { StatusIndicator } from './StatusIndicator';
import { AudioVisualizer } from './AudioVisualizer';
import { TranscriptDisplay } from './TranscriptDisplay';
import { Button } from '../common/Button';

export function VoiceAgent() {
  const { pipelineState, transcript, isConnected, isRecording, isReconnecting, error, setError } =
    useVoiceStore();

  const { connect, disconnect, enableReconnect, sendAudioChunk, sendMessage, sendInterrupt } = useWebSocket();

  const { startRecording, stopRecording } = useAudioCapture({
    onChunk: sendAudioChunk,
    onStop: () => sendMessage({ type: 'audio_end' }),
  });

  const handleConnect = useCallback(() => {
    enableReconnect();
    connect();
  }, [connect, enableReconnect]);

  const handleDisconnect = useCallback(() => {
    disconnect();
  }, [disconnect]);

  const handleMicToggle = useCallback(() => {
    if (isRecording) {
      stopRecording();
    } else {
      // If speaking, interrupt first
      if (pipelineState === 'speaking') {
        sendInterrupt();
      }
      startRecording();
    }
  }, [isRecording, pipelineState, startRecording, stopRecording, sendInterrupt]);

  const isBusy = pipelineState === 'transcribing' || pipelineState === 'thinking';

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <StatusIndicator state={pipelineState} isRecording={isRecording} />
        {isConnected ? (
          <Button variant="ghost" size="sm" onClick={handleDisconnect}>
            Disconnect
          </Button>
        ) : (
          <Button size="sm" onClick={handleConnect} loading={isReconnecting}>
            {isReconnecting ? 'Reconnecting…' : 'Connect'}
          </Button>
        )}
      </div>

      {/* Error banner */}
      {error && (
        <div className="flex items-center justify-between rounded-lg bg-red-50 dark:bg-red-900/30 px-4 py-2 text-sm text-red-700 dark:text-red-300">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-2 text-red-500 hover:text-red-700">
            ✕
          </button>
        </div>
      )}

      {/* Reconnecting notice */}
      {isReconnecting && (
        <div className="rounded-lg bg-yellow-50 dark:bg-yellow-900/30 px-4 py-2 text-sm text-yellow-700 dark:text-yellow-300">
          Connection lost — reconnecting…
        </div>
      )}

      {/* Transcript */}
      <div className="flex-1 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden">
        <TranscriptDisplay entries={transcript} pipelineState={pipelineState} />
      </div>

      {/* Controls */}
      <div className="flex flex-col items-center gap-3">
        <AudioVisualizer state={pipelineState} isRecording={isRecording} />

        <button
          onClick={handleMicToggle}
          disabled={!isConnected || isBusy}
          className={`h-16 w-16 rounded-full transition-all focus:outline-none focus:ring-4 focus:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-50 ${
            isRecording
              ? 'bg-red-500 hover:bg-red-600 scale-110'
              : pipelineState === 'speaking'
              ? 'bg-orange-500 hover:bg-orange-600'
              : 'bg-blue-600 hover:bg-blue-700'
          }`}
          aria-label={isRecording ? 'Stop recording' : pipelineState === 'speaking' ? 'Interrupt' : 'Start recording'}
        >
          {isRecording ? (
            <span className="block h-5 w-5 mx-auto rounded-sm bg-white" />
          ) : pipelineState === 'speaking' ? (
            <svg className="h-7 w-7 mx-auto text-white" fill="currentColor" viewBox="0 0 24 24">
              <rect x="6" y="6" width="12" height="12" rx="1" />
            </svg>
          ) : (
            <svg className="h-7 w-7 mx-auto text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 14a3 3 0 003-3V5a3 3 0 00-6 0v6a3 3 0 003 3zm5-3a5 5 0 01-10 0H5a7 7 0 0014 0h-2z" />
            </svg>
          )}
        </button>

        <p className="text-xs text-gray-400 dark:text-gray-500">
          {!isConnected
            ? isReconnecting ? 'Reconnecting…' : 'Click Connect to start'
            : isRecording
            ? 'Click to stop recording'
            : pipelineState === 'transcribing'
            ? 'Transcribing…'
            : pipelineState === 'thinking'
            ? 'Thinking…'
            : pipelineState === 'speaking'
            ? 'Agent is speaking…'
            : 'Click to speak'}
        </p>
      </div>
    </div>
  );
}
