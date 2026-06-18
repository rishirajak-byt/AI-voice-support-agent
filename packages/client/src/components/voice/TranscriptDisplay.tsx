import { useEffect, useRef } from 'react';
import { TranscriptEntry } from '../../types';

interface TranscriptDisplayProps {
  entries: TranscriptEntry[];
  pipelineState?: string;
}

export function TranscriptDisplay({ entries, pipelineState }: TranscriptDisplayProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entries, pipelineState]);

  if (entries.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-gray-400 dark:text-gray-500">
        Your conversation will appear here.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 overflow-y-auto p-4">
      {entries.map((entry, i) => {
        if (entry.role === 'thinking') {
          return (
            <div key={i} className="self-start flex items-center gap-2 px-4 py-2">
              <span className="text-xs text-gray-400 dark:text-gray-500 italic">Agent is thinking</span>
              <span className="flex gap-1">
                {[0, 1, 2].map((j) => (
                  <span
                    key={j}
                    className="block h-1.5 w-1.5 rounded-full bg-gray-400 dark:bg-gray-500 animate-bounce"
                    style={{ animationDelay: `${j * 0.15}s` }}
                  />
                ))}
              </span>
            </div>
          );
        }

        return (
          <div
            key={i}
            className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
              entry.role === 'user'
                ? 'self-end bg-blue-600 text-white'
                : 'self-start bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-100'
            }`}
          >
            {entry.text}
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
