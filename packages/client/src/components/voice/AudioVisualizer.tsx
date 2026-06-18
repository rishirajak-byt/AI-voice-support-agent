import { PipelineState } from '../../types';

interface AudioVisualizerProps {
  state: PipelineState;
  isRecording: boolean;
}

export function AudioVisualizer({ state, isRecording }: AudioVisualizerProps) {
  const barCount = 5;

  const getColor = () => {
    if (isRecording) return 'bg-red-500';
    if (state === 'speaking') return 'bg-green-500';
    if (state === 'thinking') return 'bg-blue-400';
    if (state === 'transcribing') return 'bg-yellow-400';
    return 'bg-gray-300';
  };

  const isActive = isRecording || state === 'speaking' || state === 'thinking' || state === 'transcribing';

  return (
    <div className="flex items-end justify-center gap-1 h-12">
      {Array.from({ length: barCount }).map((_, i) => (
        <div
          key={i}
          style={{
            animationDelay: `${i * 0.12}s`,
            animationDuration: `${0.5 + i * 0.08}s`,
          }}
          className={`w-2 rounded-full transition-all duration-200 ${getColor()} ${
            isActive ? 'animate-bounce' : 'h-1'
          }`}
        />
      ))}
    </div>
  );
}
