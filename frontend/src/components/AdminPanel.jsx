import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Shield } from 'lucide-react';
import { toast } from 'sonner';
import api, { unwrap } from '../services/api';

const AdminPanel = ({ isOpen, onClose }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    api
      .get('/admin/overview')
      .then((r) => setData(unwrap(r)))
      .catch((err) => toast.error(err.response?.data?.message || 'Admin access failed'))
      .finally(() => setLoading(false));
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" onClick={onClose}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={(e) => e.stopPropagation()}
            className="relative glass w-full max-w-2xl rounded-2xl p-6 md:p-8 max-h-[85vh] overflow-y-auto"
          >
            <button type="button" onClick={onClose} className="absolute top-4 right-4 p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700/50">
              <X size={20} />
            </button>

            <div className="flex items-center gap-2 mb-6">
              <Shield className="text-brand-DEFAULT" size={22} />
              <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Admin Panel</h2>
            </div>

            {loading && <p className="text-slate-500 animate-pulse">Loading admin data...</p>}

            {data?.stats && (
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <p className="text-xs text-slate-500">Requests (24h)</p>
                  <p className="text-2xl font-bold">{data.stats.totalRequests24h}</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <p className="text-xs text-slate-500">Users</p>
                  <p className="text-2xl font-bold">{data.stats.totalUsers ?? '—'}</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <p className="text-xs text-slate-500">Avg latency</p>
                  <p className="text-2xl font-bold">{data.stats.avgDurationMs}ms</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <p className="text-xs text-slate-500">Cache hit rate</p>
                  <p className="text-2xl font-bold">{data.stats.cacheHitRate24h}%</p>
                </div>
              </div>
            )}

            {data?.users && (
              <div>
                <h3 className="font-semibold mb-2 text-slate-700 dark:text-slate-200">Users</h3>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {data.users.slice(0, 20).map((u) => (
                    <div key={u._id} className="flex justify-between text-sm p-2 rounded-lg bg-slate-50 dark:bg-slate-800/40">
                      <span className="truncate">{u.email}</span>
                      <span className="text-slate-500 shrink-0 ml-2">{u.role}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default AdminPanel;
