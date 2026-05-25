import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import api, { unwrap } from '../services/api';
import { useAuth } from '../context/AuthContext';

const AnalyticsDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) {
      setStats(null);
      return;
    }
    api
      .get('/analytics/dashboard')
      .then((r) => setStats(unwrap(r)))
      .catch(() => setStats(null));
  }, [isAdmin]);

  if (user?.role !== 'admin') return null;
  if (!stats?.available) return null;

  const chartData = (stats.routeBreakdown || []).map((r) => ({
    name: r.route?.replace(/^\//, '') || 'unknown',
    count: r.count,
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass w-full rounded-2xl p-6 md:p-8"
    >
      <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-700/50 pb-6 mb-6">
        <BarChart3 className="text-brand-DEFAULT dark:text-brand-light" size={24} />
        <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">API Analytics</h3>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Stat label="Requests (24h)" value={stats.totalRequests24h} />
        <Stat label="Avg latency" value={`${stats.avgDurationMs}ms`} />
        <Stat label="Cache hits" value={`${stats.cacheHitRate24h}%`} />
        <Stat label="Your searches" value={stats.userSearchCount ?? '—'} />
      </div>

      {chartData.length > 0 && (
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </motion.div>
  );
};

const Stat = ({ label, value }) => (
  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40">
    <p className="text-xs text-slate-500">{label}</p>
    <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{value}</p>
  </div>
);

export default AnalyticsDashboard;
