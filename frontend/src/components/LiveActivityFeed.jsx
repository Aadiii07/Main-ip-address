import { Radio } from 'lucide-react';
import useWebSocket from '../hooks/useWebSocket';

const LiveActivityFeed = () => {
  const { activities, connected } = useWebSocket(true);

  if (activities.length === 0) return null;

  return (
    <div className="glass w-full rounded-2xl p-4 md:p-6">
      <div className="flex items-center gap-2 mb-3">
        <Radio size={16} className={connected ? 'text-emerald-500 animate-pulse' : 'text-slate-400'} />
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Live Lookup Activity</h3>
        <span className="text-xs text-slate-500">{connected ? 'Live' : 'Reconnecting...'}</span>
      </div>
      <ul className="space-y-2 max-h-32 overflow-y-auto">
        {activities.map((a) => (
          <li key={a.id || a.timestamp} className="text-xs text-slate-600 dark:text-slate-400 flex justify-between gap-2">
            <span className="truncate font-medium">{a.query || a.ip}</span>
            <span className="shrink-0">{a.riskLevel || '—'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default LiveActivityFeed;
