import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

const AuthModal = ({ isOpen, onClose, initialMode = 'login', guestLimit = false }) => {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        toast.success('Welcome back');
      } else {
        await register(name, email, password);
        toast.success('Account created');
      }
      onClose();
    } catch (err) {
      toast.error(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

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
            className="relative glass w-full max-w-md rounded-2xl p-6 md:p-8"
          >
            <button type="button" onClick={onClose} className="absolute top-4 right-4 p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700/50">
              <X size={20} />
            </button>

            <h2 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-brand to-purple-500 mb-2">
              {guestLimit ? 'Continue Your Research' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </h2>
            {guestLimit && (
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-6 leading-relaxed">
                Create a free account to continue unlimited IP intelligence searches.
              </p>
            )}
            {!guestLimit && <div className="mb-6" />}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <input
                  type="text"
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                  required
                />
              )}
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                required
              />
              <input
                type="password"
                placeholder="Password (min 8 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                minLength={8}
                required
              />
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {mode === 'login' ? <LogIn size={18} /> : <UserPlus size={18} />}
                {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Register'}
              </button>
            </form>

            <p className="text-center text-sm text-slate-500 mt-4">
              {mode === 'login' ? (
                <>No account? <button type="button" className="text-brand font-medium" onClick={() => setMode('register')}>Register</button></>
              ) : (
                <>Have an account? <button type="button" className="text-brand font-medium" onClick={() => setMode('login')}>Sign In</button></>
              )}
            </p>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default AuthModal;
