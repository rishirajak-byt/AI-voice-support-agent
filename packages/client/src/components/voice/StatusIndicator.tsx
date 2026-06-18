import { PipelineState } from '../../types';

const config: Record<PipelineState, { label: string; color: string; pulse: boolean }> = {
  idle: { label: 'Ready', color: 'bg-gray-400', pulse: false },
  transcribing: { label: 'Listening…', color: 'bg-yellow-400', pulse: true },
  thinking: { label: 'Thinking…', color: 'bg-blue-500', pulse: true },
  speaking: { label: 'Speaking…', color: 'bg-green-500', pulse: true },
};

interface StatusIndicatorProps {
  state: PipelineState;
  isRecording: boolean;
}

export function StatusIndicator({ state, isRecording }: StatusIndicatorProps) {
  const display = isRecording
    ? { label: 'Recording…', color: 'bg-red-500', pulse: true }
    : config[state];

  return (
    <div className="flex items-center gap-2">
      <span
        className={`h-3 w-3 rounded-full ${display.color} ${display.pulse ? 'animate-pulse' : ''}`}
      />
      <span className="text-sm text-gray-600">{display.label}</span>
    </div>
  );
}
