import { DashboardStats } from '../../types';

interface StatsPanelProps {
  stats: DashboardStats;
}

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
      <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{value}</p>
      {sub && <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{sub}</p>}
    </div>
  );
}

export function StatsPanel({ stats }: StatsPanelProps) {
  const usageColor =
    stats.elevenLabsPercentUsed > 90
      ? 'bg-red-500'
      : stats.elevenLabsPercentUsed > 70
      ? 'bg-yellow-500'
      : 'bg-green-500';

  return (
    <div className="p-4 flex flex-col gap-4">
      <h3 className="font-medium text-gray-900 dark:text-gray-100">Dashboard Overview</h3>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard label="Total Sessions" value={stats.totalSessions} />
        <StatCard label="Active Sessions" value={stats.activeSessions} />
        <StatCard label="Total Messages" value={stats.totalMessages} />
        <StatCard label="Avg Duration" value={`${stats.avgDurationSeconds}s`} sub="per session" />
        <StatCard label="Avg Messages" value={stats.avgMessagesPerSession} sub="per session" />
        <StatCard label="Avg LLM Latency" value={`${stats.avgLlmLatencyMs}ms`} sub="per response" />
        <StatCard
          label="Pipeline Errors"
          value={stats.totalPipelineErrors}
          sub="total across all sessions"
        />
      </div>

      {/* ElevenLabs usage meter */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">ElevenLabs Usage (This Month)</p>
          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            {stats.elevenLabsCharsUsedThisMonth.toLocaleString()} / {stats.elevenLabsMonthlyQuota.toLocaleString()} chars
          </p>
        </div>
        <div className="h-2 w-full rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${usageColor}`}
            style={{ width: `${Math.min(100, stats.elevenLabsPercentUsed)}%` }}
          />
        </div>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          {stats.elevenLabsPercentUsed}% of free tier used
          {stats.elevenLabsPercentUsed > 90 && (
            <span className="ml-2 text-red-500 font-medium">⚠ Approaching limit</span>
          )}
        </p>
      </div>
    </div>
  );
}
