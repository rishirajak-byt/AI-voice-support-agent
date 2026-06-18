import { Message } from '../../types';

interface SessionDetailProps {
  sessionId: string;
  messages: Message[];
}

const roleLabel: Record<string, string> = { user: 'User', assistant: 'Agent', system: 'System' };

const roleBubble: Record<string, string> = {
  user: 'self-end bg-blue-600 text-white',
  assistant: 'self-start bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-100',
  system: 'self-start bg-yellow-50 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200 border border-yellow-200 dark:border-yellow-700 text-xs italic',
};

function LatencyBadge({ label, ms }: { label: string; ms?: number }) {
  if (!ms) return null;
  return (
    <span className="inline-flex items-center gap-0.5 text-[10px] opacity-50 font-mono">
      {label}:{ms}ms
    </span>
  );
}

function exportTranscript(sessionId: string, messages: Message[]): void {
  const lines = messages
    .filter(m => m.role !== 'system')
    .map(m => `[${m.role.toUpperCase()}] ${m.content}`)
    .join('\n\n');
  const blob = new Blob([lines], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `session-${sessionId}.txt`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function SessionDetail({ sessionId, messages }: SessionDetailProps) {
  const visible = messages.filter((m) => m.role !== 'system');

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
        <div>
          <p className="text-xs font-mono text-gray-400 dark:text-gray-500">{sessionId}</p>
          <p className="text-sm text-gray-600 dark:text-gray-300">{visible.length} messages</p>
        </div>
        <button
          onClick={() => exportTranscript(sessionId, messages)}
          className="text-xs text-blue-600 dark:text-blue-400 hover:underline px-2 py-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900/30"
        >
          Export ↓
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
        {visible.map((msg) => (
          <div key={msg._id} className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${roleBubble[msg.role]}`}>
            <p className="font-medium text-xs opacity-60 mb-0.5">{roleLabel[msg.role]}</p>
            <p>{msg.content}</p>
            {/* Latency breakdown */}
            <div className="flex flex-wrap gap-2 mt-1">
              <LatencyBadge label="STT" ms={msg.sttLatencyMs} />
              <LatencyBadge label="LLM" ms={msg.llmLatencyMs ?? msg.latencyMs} />
              <LatencyBadge label="TTS" ms={msg.ttsLatencyMs} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
