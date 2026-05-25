const { loadEnv } = require('./loadEnv');
const groq = require('../services/ai/groq.service');

loadEnv();

const maskApiKey = (key) => {
  const trimmed = key?.trim();
  if (!trimmed) return '(not set)';
  if (trimmed.length <= 10) return '****';
  return `${trimmed.slice(0, 7)}…${trimmed.slice(-4)} (len=${trimmed.length})`;
};

let startupStatus = {
  configured: false,
  validated: false,
  message: 'Not initialized',
  models: groq.GROQ_MODELS,
};

const getApiKey = () => {
  const key = process.env.GROQ_API_KEY?.trim();
  return key && key.length > 10 ? key : null;
};

const validateGroqOnStartup = async () => {
  const apiKey = getApiKey();

  if (!apiKey) {
    startupStatus = {
      configured: false,
      validated: false,
      message: 'GROQ_API_KEY is missing in backend/.env',
      models: groq.GROQ_MODELS,
    };
    console.warn('[Groq] GROQ_API_KEY not set — chat will use Gemini/offline fallback');
    return startupStatus;
  }

  process.env.GROQ_API_KEY = apiKey;
  console.log('[Groq] API key loaded');
  console.log(`[Groq] GROQ_API_KEY fingerprint: ${maskApiKey(apiKey)}`);

  const probe = await groq.probeConnection();
  startupStatus = {
    configured: true,
    validated: probe.ok,
    message: probe.ok
      ? `Live API OK (model=${probe.model})`
      : `API key present but probe failed: ${probe.error}`,
    models: groq.GROQ_MODELS,
    probe,
  };

  if (probe.ok) {
    console.log(`[Groq] Primary chat provider ready — ${startupStatus.message}`);
    console.log(`[Groq] Models: ${groq.GROQ_MODELS.join(', ')}`);
  } else {
    console.error(`[Groq] Startup probe failed: ${probe.error}`);
    console.warn('[Groq] Chat will retry Groq per request; Gemini/offline may activate');
  }

  return startupStatus;
};

const getGroqStatus = () => ({ ...startupStatus });

module.exports = {
  maskApiKey,
  getApiKey,
  validateGroqOnStartup,
  getGroqStatus,
};
