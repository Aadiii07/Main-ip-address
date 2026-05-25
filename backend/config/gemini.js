const { GoogleGenAI } = require('@google/genai');
const { getEnv } = require('./env');

const GEMINI_MODELS = [
  'gemini-2.0-flash-001',
  'gemini-2.0-flash-lite-001',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-2.5-pro',
];

let client = null;
let startupStatus = {
  configured: false,
  validated: false,
  message: 'Not initialized',
  models: GEMINI_MODELS,
};

const getApiKey = () => {
  const key = process.env.GEMINI_API_KEY?.trim();
  return key && key.length > 10 ? key : null;
};

const getClient = () => {
  const apiKey = getApiKey();
  if (!apiKey) return null;
  if (!client) {
    client = new GoogleGenAI({ apiKey });
  }
  return client;
};

const parseError = (error) => {
  const status =
    error?.status ||
    error?.error?.status ||
    error?.response?.status ||
    (typeof error?.message === 'string' && error.message.includes('429') ? 429 : null);

  const message =
    error?.message ||
    error?.error?.message ||
    (typeof error === 'string' ? error : 'Unknown Gemini error');

  return {
    status,
    message: String(message).slice(0, 500),
    retryable: status === 503 || status === 429,
    quotaExceeded: status === 429 || /quota|RESOURCE_EXHAUSTED/i.test(message),
  };
};

const logGeminiError = (context, model, error) => {
  const info = parseError(error);
  console.error(`[Gemini] ${context} — model=${model}`, {
    status: info.status,
    message: info.message,
    quotaExceeded: info.quotaExceeded,
  });
};

const validateGeminiOnStartup = async () => {
  const apiKey = getApiKey();

  if (!apiKey) {
    startupStatus = {
      configured: false,
      validated: false,
      message: 'GEMINI_API_KEY is missing in backend/.env',
      models: GEMINI_MODELS,
    };
    console.warn('[Gemini] GEMINI_API_KEY not set — AI summaries and chat fallback unavailable');
    return startupStatus;
  }

  startupStatus.configured = true;
  getClient();

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
    );
    if (res.ok) {
      const data = await res.json();
      const names = (data.models || [])
        .map((m) => m.name?.replace('models/', ''))
        .filter((n) => n && GEMINI_MODELS.some((m) => n.includes(m.split('-')[0])));
      if (names.length) startupStatus.models = names.slice(0, 8);
    }
  } catch (err) {
    console.warn('[Gemini] Could not list models:', err.message);
  }

  startupStatus = {
    ...startupStatus,
    validated: true,
    message: `API key loaded (${apiKey.slice(0, 6)}…${apiKey.slice(-4)})`,
    models: startupStatus.models,
  };

  console.log(`[Gemini] ${startupStatus.message}`);
  console.log(`[Gemini] Preferred models: ${GEMINI_MODELS.join(', ')}`);

  return startupStatus;
};

const getGeminiStatus = () => ({ ...startupStatus });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

module.exports = {
  GEMINI_MODELS,
  getApiKey,
  getClient,
  parseError,
  logGeminiError,
  validateGeminiOnStartup,
  getGeminiStatus,
  sleep,
};
