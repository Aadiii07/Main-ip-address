import React from 'react';
import { History, Clock, ChevronRight } from 'lucide-react';

const HistorySidebar = ({ history, onHistoryClick }) => {
  if (!history || history.length === 0) return null;

  return (
    <div className="glass w-full rounded-2xl p-6 hidden lg:block sticky top-32 max-h-[calc(100vh-140px)] overflow-y-auto">
      <div className="flex items-center gap-2 mb-6 border-b border-slate-200 dark:border-slate-700/50 pb-4">
        <History className="text-brand-DEFAULT dark:text-brand-light" size={20} />
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Recent Searches</h3>
      </div>

      <div className="space-y-3">
        {history.map((item, index) => (
          <button
            key={item.id || index}
            onClick={() => onHistoryClick(item.query)}
            className="w-full text-left p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-all group flex items-center justify-between border border-transparent hover:border-slate-200 dark:hover:border-slate-600"
          >
            <div className="overflow-hidden">
              <p className="font-medium text-slate-700 dark:text-slate-200 truncate max-w-[150px]">
                {item.query}
              </p>
              <div className="flex items-center gap-1 mt-1 text-xs text-slate-500 dark:text-slate-400">
                <Clock size={12} />
                <span>{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </div>
            <ChevronRight size={16} className="text-slate-400 group-hover:text-brand-light transition-transform group-hover:translate-x-1" />
          </button>
        ))}
      </div>
    </div>
  );
};

export default HistorySidebar;
