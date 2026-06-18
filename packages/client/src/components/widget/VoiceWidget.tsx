import { useCallback, useState } from 'react';
import { useVoiceStore } from '../../store/useVoiceStore';
import { useWebSocket } from '../../hooks/useWebSocket';
import { useAudioCapture } from '../../hooks/useAudioCapture';

interface VoiceWidgetProps {
  primaryColor?: string;
  position?: 'bottom-right' | 'bottom-left';
}

export function VoiceWidget({ primaryColor = '#2563eb', position = 'bottom-right' }: VoiceWidgetProps) {
  const { pipelineState, transcript, isConnected, isRecording, isReconnecting, error, setError } =
    useVoiceStore();

  const { connect, disconnect, enableReconnect, sendAudioChunk, sendMessage, sendInterrupt } = useWebSocket();
  const [open, setOpen] = useState(false);

  const { startRecording, stopRecording } = useAudioCapture({
    onChunk: sendAudioChunk,
    onStop: () => sendMessage({ type: 'audio_end' }),
  });

  const handleOpen = useCallback(() => {
    setOpen(true);
    enableReconnect();
    connect();
  }, [connect, enableReconnect]);

  const handleClose = useCallback(() => {
    setOpen(false);
    disconnect();
  }, [disconnect]);

  const handleMic = useCallback(() => {
    if (isRecording) {
      stopRecording();
    } else {
      if (pipelineState === 'speaking') sendInterrupt();
      startRecording();
    }
  }, [isRecording, pipelineState, startRecording, stopRecording, sendInterrupt]);

  const positionClass = position === 'bottom-left' ? 'left-4' : 'right-4';
  const isBusy = pipelineState === 'transcribing' || pipelineState === 'thinking';

  const stateLabel = !isConnected
    ? isReconnecting ? 'Reconnecting…' : ''
    : isRecording ? 'Listening…'
    : pipelineState === 'transcribing' ? 'Transcribing…'
    : pipelineState === 'thinking' ? 'Thinking…'
    : pipelineState === 'speaking' ? 'Speaking…'
    : 'Tap to speak';

  if (!open) {
    return (
      <div className={`fixed bottom-4 ${positionClass} z-[9999]`}>
        <button
          onClick={handleOpen}
          style={{ backgroundColor: primaryColor }}
          className="h-14 w-14 rounded-full shadow-lg text-white flex items-center justify-center hover:opacity-90 transition-opacity focus:outline-none focus:ring-4 focus:ring-blue-300"
          aria-label="Open voice assistant"
        >
          <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 14a3 3 0 003-3V5a3 3 0 00-6 0v6a3 3 0 003 3zm5-3a5 5 0 01-10 0H5a7 7 0 0014 0h-2z" />
          </svg>
        </button>
      </div>
    );
  }

  return (
    <div className={`fixed bottom-4 ${positionClass} z-[9999] w-80 flex flex-col gap-0`}>
      {/* Chat window */}
      <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200 flex flex-col" style={{ height: 400 }}>
        {/* Header */}
        <div className="px-4 py-3 flex items-center justify-between" style={{ backgroundColor: primaryColor }}>
          <span className="text-white font-medium text-sm">Voice Assistant</span>
          <button onClick={handleClose} className="text-white/80 hover:text-white text-lg leading-none">✕</button>
        </div>

        {/* Transcript */}
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2 bg-gray-50">
          {transcript.length === 0 && (
            <p className="text-xs text-gray-400 text-center mt-8">Say hello to get started.</p>
          )}
          {transcript.map((entry, i) => {
            if (entry.role === 'thinking') {
              return (
                <div key={i} className="flex items-center gap-1.5 px-2">
                  <span className="text-xs text-gray-400 italic">Thinking</span>
                  {[0,1,2].map(j => (
                    <span key={j} className="block h-1 w-1 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: `${j*0.15}s` }} />
                  ))}
                </div>
              );
            }
            return (
              <div key={i} className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                entry.role === 'user'
                  ? 'self-end text-white'
                  : 'self-start bg-white text-gray-800 border border-gray-200'
              }`} style={entry.role === 'user' ? { backgroundColor: primaryColor } : {}}>
                {entry.text}
              </div>
            );
          })}
        </div>

        {/* Error */}
        {error && (
          <div className="px-3 py-1 bg-red-50 text-xs text-red-600 flex justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)}>✕</button>
          </div>
        )}

        {/* Controls */}
        <div className="px-4 py-3 bg-white border-t border-gray-100 flex items-center justify-between">
          <span className="text-xs text-gray-400">{stateLabel}</span>
          <button
            onClick={handleMic}
            disabled={!isConnected || isBusy}
            className="h-10 w-10 rounded-full text-white flex items-center justify-center transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ backgroundColor: isRecording ? '#ef4444' : primaryColor }}
          >
            {isRecording ? (
              <span className="block h-3.5 w-3.5 rounded-sm bg-white" />
            ) : (
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 14a3 3 0 003-3V5a3 3 0 00-6 0v6a3 3 0 003 3zm5-3a5 5 0 01-10 0H5a7 7 0 0014 0h-2z" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
