import { Session } from '../../types';
import { Badge } from '../common/Badge';

interface SessionListProps {
  sessions: Session[];
  selectedId: string | null;
  onSelect: (session: Session) => void;
}

function formatDuration(seconds?: number): string {
  if (!seconds) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export function SessionList({ sessions, selectedId, onSelect }: SessionListProps) {
  if (sessions.length === 0) {
    return (
      <div className="p-4 text-sm text-gray-400 text-center">No sessions yet.</div>
    );
  }

  return (
    <ul className="divide-y divide-gray-100">
      {sessions.map((session) => (
        <li key={session._id}>
          <button
            onClick={() => onSelect(session)}
            className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors ${
              selectedId === session.sessionId ? 'bg-blue-50' : ''
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-mono text-gray-500 truncate w-40">
                {session.sessionId.slice(0, 8)}…
              </span>
              <Badge
                label={session.status}
                color={session.status === 'active' ? 'green' : 'gray'}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>{new Date(session.startTime).toLocaleString()}</span>
              <span>{formatDuration(session.durationSeconds)}</span>
            </div>
            <div className="text-xs text-gray-400 mt-0.5">
              {session.messageCount} messages
            </div>
          </button>
        </li>
      ))}
    </ul>
  );
}
