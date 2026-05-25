const path = require('path');
const dotenv = require('dotenv');

let loaded = false;

/** Always load backend/.env regardless of process cwd */
const loadEnv = () => {
  if (loaded) return;
  const envPath = path.join(__dirname, '..', '.env');
  const result = dotenv.config({ path: envPath });
  if (result.error && process.env.NODE_ENV !== 'test') {
    console.warn('[Env] Could not load backend/.env:', result.error.message);
  } else if (!result.error) {
    const keys = Object.keys(result.parsed || {});
    console.log(`[Env] Loaded backend/.env (${keys.length} keys)`);
    if (process.env.GROQ_API_KEY?.trim()) {
      console.log('[Groq] API key loaded from backend/.env');
    }
  }
  loaded = true;
};

module.exports = { loadEnv };
