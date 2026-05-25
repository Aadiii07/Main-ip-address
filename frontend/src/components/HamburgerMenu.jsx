import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, History, Clock, Home, Search, Globe, Trash2, Moon, Sun, LogIn, LogOut, User, Settings, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const HamburgerMenu = ({ isOpen, onClose, history, onHistoryClick, clearHistory, darkMode, toggleDarkMode, onAuthClick, onProfileClick, onAdminClick }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const menuRef = useRef(null);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden'; // Prevent background scrolling
    } else {
      document.body.style.overflow = 'auto';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose]);

  const handleBackdropClick = (e) => {
    if (menuRef.current && !menuRef.current.contains(e.target)) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex" onClick={handleBackdropClick}>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* Drawer */}
          <motion.div
            ref={menuRef}
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative w-80 max-w-[85vw] h-full glass rounded-none border-y-0 border-l-0 border-r border-white/20 flex flex-col overflow-y-auto"
          >
            {/* Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-700/50 flex items-center justify-between">
              <h2 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-brand to-purple-500">
                IP Address - Intelligence
              </h2>
              <button 
                onClick={onClose}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-700/50 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Navigation Links */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-700/50 space-y-2">
              <button onClick={onClose} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700/30 text-slate-700 dark:text-slate-200 transition-colors">
                <Home size={18} className="text-brand-DEFAULT dark:text-brand-light" />
                <span className="font-medium">Home</span>
              </button>
              <button onClick={() => { onHistoryClick(''); onClose(); }} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700/30 text-slate-700 dark:text-slate-200 transition-colors">
                <Search size={18} className="text-brand-DEFAULT dark:text-brand-light" />
                <span className="font-medium">My IP Lookup</span>
              </button>
            </div>

            {/* Search History */}
            <div className="flex-1 p-4 overflow-y-auto">
              <div className="flex items-center justify-between mb-4 px-2">
                <div className="flex items-center gap-2">
                  <History className="text-brand-DEFAULT dark:text-brand-light" size={18} />
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wider">Search History</h3>
                </div>
                {history && history.length > 0 && (
                  <button 
                    onClick={clearHistory}
                    className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                    title="Clear History"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>

              {history && history.length > 0 ? (
                <div className="space-y-2">
                  {history.map((item, index) => (
                    <button
                      key={item.id || index}
                      onClick={() => { onHistoryClick(item.query); onClose(); }}
                      className="w-full text-left p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700/30 transition-all flex items-center gap-3 group"
                    >
                      <Globe size={16} className="text-slate-400 shrink-0" />
                      <div className="overflow-hidden flex-1">
                        <p className="font-medium text-slate-700 dark:text-slate-200 truncate">
                          {item.query}
                        </p>
                        <div className="flex items-center gap-1 mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <Clock size={12} />
                          <span>{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500 text-center py-6">No recent searches</p>
              )}
            </div>

            {/* Account */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-700/50">
              {isAuthenticated ? (
                <>
                  <div className="flex items-center gap-2 px-2 mb-2 text-sm text-slate-600 dark:text-slate-400">
                    <User size={16} />
                    <span className="truncate">{user?.email}</span>
                  </div>
                  <button
                    onClick={() => { onProfileClick?.(); onClose(); }}
                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700/30 text-slate-700 dark:text-slate-200 transition-colors mb-1"
                  >
                    <Settings size={18} className="text-brand-DEFAULT dark:text-brand-light" />
                    <span className="font-medium">Profile Settings</span>
                  </button>
                  {user?.role === 'admin' && (
                    <button
                      onClick={() => { onAdminClick?.(); onClose(); }}
                      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700/30 text-slate-700 dark:text-slate-200 transition-colors mb-1"
                    >
                      <Shield size={18} className="text-brand-DEFAULT dark:text-brand-light" />
                      <span className="font-medium">Admin Panel</span>
                    </button>
                  )}
                  <button
                    onClick={async () => { await logout(); onClose(); }}
                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700/30 text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    <LogOut size={18} className="text-brand-DEFAULT dark:text-brand-light" />
                    <span className="font-medium">Sign Out</span>
                  </button>
                </>
              ) : (
                <button
                  onClick={onAuthClick}
                  className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700/30 text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <LogIn size={18} className="text-brand-DEFAULT dark:text-brand-light" />
                  <span className="font-medium">Sign In / Register</span>
                </button>
              )}
            </div>

            {/* Theme Toggle Footer */}
            <div className="p-6 border-t border-slate-200 dark:border-slate-700/50">
              <button 
                onClick={toggleDarkMode}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                <span className="font-medium">{darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                {darkMode ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} className="text-slate-600" />}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default HamburgerMenu;
