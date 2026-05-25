import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, User, Settings } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import api, { unwrap } from '../services/api';

const ProfileSettings = ({ isOpen, onClose, darkMode, onThemeChange }) => {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState('');
  const [theme, setTheme] = useState('system');
  const [aiProvider, setAiProvider] = useState('gemini');
  const [aiModel, setAiModel] = useState('gemini-2.0-flash');
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setTheme(user.preferences?.theme || 'system');
      setAiProvider(user.preferences?.aiProvider || 'gemini');
      setAiModel(user.preferences?.aiModel || 'gemini-2.0-flash');
    }
  }, [user]);

  useEffect(() => {
    if (isOpen) {
      api.get('/ai/models').then((r) => setModels(unwrap(r)?.providers || [])).catch(() => {});
    }
  }, [isOpen]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    try {
      await api.patch('/user/profile', {
        name,
        preferences: { theme, aiProvider, aiModel, voiceEnabled: true },
      });
      if (theme === 'dark') onThemeChange(true);
      else if (theme === 'light') onThemeChange(false);
      await refreshUser();
      toast.success('Settings saved');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  const providerModels = models.find((p) => p.id === aiProvider)?.models || [];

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
            className="relative glass w-full max-w-md rounded-2xl p-6 md:p-8 max-h-[90vh] overflow-y-auto"
          >
            <button type="button" onClick={onClose} className="absolute top-4 right-4 p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700/50">
              <X size={20} />
            </button>

            <div className="flex items-center gap-2 mb-6">
              <Settings className="text-brand-DEFAULT" size={22} />
              <h2 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-brand to-purple-500">
                Profile Settings
              </h2>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="text-sm text-slate-500 flex items-center gap-1 mb-1"><User size={14} /> Name</label>
                <input className="input-field" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className="text-sm text-slate-500 mb-1 block">Theme</label>
                <select className="input-field" value={theme} onChange={(e) => setTheme(e.target.value)}>
                  <option value="system">System</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-slate-500 mb-1 block">AI Provider</label>
                <select className="input-field" value={aiProvider} onChange={(e) => setAiProvider(e.target.value)}>
                  <option value="gemini">Google Gemini</option>
                  <option value="openai">OpenAI</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-slate-500 mb-1 block">AI Model</label>
                <select className="input-field" value={aiModel} onChange={(e) => setAiModel(e.target.value)}>
                  {(providerModels.length ? providerModels : [aiModel]).map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Saving...' : 'Save Settings'}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ProfileSettings;
