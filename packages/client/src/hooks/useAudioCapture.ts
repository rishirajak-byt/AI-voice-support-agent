import { useRef, useCallback } from 'react';
import { useVoiceStore } from '../store/useVoiceStore';

interface UseAudioCaptureOptions {
  onChunk: (chunk: ArrayBuffer) => void;
  onStop: () => void;
}

function getSupportedMimeType(): string {
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return '';
}

export function useAudioCapture({ onChunk, onStop }: UseAudioCaptureOptions) {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const { setRecording, setError, pipelineState } = useVoiceStore();

  const startRecording = useCallback(async () => {
    if (pipelineState !== 'idle') return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
        video: false,
      });

      const mimeType = getSupportedMimeType();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);

        // Combine all chunks into one complete audio blob
        const blob = new Blob(chunksRef.current, {
          type: mimeType || 'audio/webm',
        });
        chunksRef.current = [];

        if (blob.size < 3000) {
          // Too short — silently ignore
          onStop();
          return;
        }

        // Send as a single complete chunk
        const buffer = await blob.arrayBuffer();
        onChunk(buffer);
        onStop();
      };

      recorder.start(); // No timeslice — collect everything, send on stop
      setRecording(true);
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Microphone access denied. Please allow microphone access and try again.'
          : err instanceof Error && err.name === 'NotFoundError'
          ? 'No microphone found. Please connect a microphone and try again.'
          : 'Could not start recording. Please check your microphone settings.';
      setError(msg);
    }
  }, [pipelineState, onChunk, onStop, setRecording, setError]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  }, []);

  return { startRecording, stopRecording };
}
