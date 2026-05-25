const Groq = require('groq-sdk');

const GROQ_MODELS = [
  'llama-3.3-70b-versatile',
  'deepseek-r1-distill-llama-70b',
];

const SYSTEM_CHAT = `You are a professional Network Assistant for "IP Address - Intelligence".
Answer questions about IP addresses, domains, ISP data, threat intelligence, and cybersecurity.
Be concise, accurate, and helpful. Use markdown when it improves readability.`;

let client = null;
let clientKey = null;
let keyLogged = false;

const logKeyLoaded = () => {
  if (keyLogged) return;
  const key = process.env.GROQ_API_KEY?.trim();
  if (key) {
    console.log('[Groq] API key loaded');
    keyLogged = true;
  }
};

const formatGroqError = (err) => {
  const status = err?.status ?? err?.response?.status ?? null;
  const body = err?.error ?? err?.response?.data ?? null;
  const bodyMessage =
    body?.error?.message ||
    body?.message ||
    (typeof body === 'string' ? body : null);
  const message = bodyMessage || err?.message || String(err);
  const lower = message.toLowerCase();

  return {
    status,
    message,
    body,
    retryable: status === 429 || status === 503 || status === 502,
    authError:
      status === 401 ||
      status === 403 ||
      /invalid.*api.*key|authentication|unauthorized|invalid_api_key/i.test(message),
    quotaError:
      status === 429 ||
      /rate.?limit|quota|insufficient.*quota|tokens per day/i.test(lower),
    connectionError:
      /connection error|econnrefused|etimedout|enotfound|fetch failed|network/i.test(lower),
  };
};

const logError = (ctx, model, err) => {
  const info = formatGroqError(err);
  console.error(`[Groq] ${ctx} model=${model}`, {
    status: info.status,
    message: info.message,
    retryable: info.retryable,
    authError: info.authError,
    quotaError: info.quotaError,
    connectionError: info.connectionError,
    responseBody: info.body,
  });
};

const resolveModels = (options = {}) => {
  const preferred = options.model?.trim();
  if (preferred && GROQ_MODELS.includes(preferred)) {
    return [preferred, ...GROQ_MODELS.filter((m) => m !== preferred)];
  }
  if (preferred) {
    console.warn(
      `[Groq] Ignoring unknown model "${preferred}" — allowed: ${GROQ_MODELS.join(', ')}`
    );
  }
  return [...GROQ_MODELS];
};

const getClient = () => {
  logKeyLoaded();
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) {
    client = null;
    clientKey = null;
    return null;
  }
  if (client && clientKey !== key) {
    console.log('[Groq] API key changed — reinitializing client');
    client = null;
  }
  if (!client) {
    client = new Groq({
      apiKey: key,
      timeout: 60000,
      maxRetries: 2,
    });
    clientKey = key;
    console.log('[Groq] client initialized');
  }
  return client;
};

const sanitizeHistory = (history = []) =>
  history
    .filter((m) => m?.text?.trim())
    .filter((m) => m.role === 'user' || m.role === 'model')
    .filter((m) => !m.text.includes("Hello! I'm your Network Assistant"))
    .slice(-12)
    .map((m) => ({
      role: m.role === 'model' ? 'assistant' : 'user',
      content: m.text.trim(),
    }));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const probeConnection = async () => {
  const groqClient = getClient();
  if (!groqClient) {
    return { ok: false, error: 'GROQ_API_KEY not configured' };
  }
  const model = GROQ_MODELS[0];
  console.log('[Groq] request sent', { model, probe: true });
  try {
    const completion = await groqClient.chat.completions.create({
      model,
      messages: [{ role: 'user', content: 'Reply with exactly: OK' }],
      max_tokens: 8,
      temperature: 0,
    });
    const text = completion.choices[0]?.message?.content?.trim();
    console.log('[Groq] response received', { model, probe: true, ok: Boolean(text) });
    return { ok: Boolean(text), model, text: text?.slice(0, 32) };
  } catch (err) {
    logError('probe', model, err);
    const info = formatGroqError(err);
    return { ok: false, model, error: info.message, status: info.status };
  }
};

const generateChat = async (message, history = [], contextData = null, options = {}) => {
  const groqClient = getClient();
  if (!groqClient) {
    console.warn('[Groq] generateChat skipped — GROQ_API_KEY not configured');
    return {
      text: null,
      error: 'GROQ_API_KEY not configured',
      available: false,
      status: null,
    };
  }

  const models = resolveModels(options);
  const model = models[0];
  console.log('[AI] provider=groq');
  console.log('[Groq] generateChat', { model, historyLen: history?.length || 0 });

  const messages = [
    { role: 'system', content: SYSTEM_CHAT },
    ...sanitizeHistory(history),
  ];

  let userContent = message.trim();
  if (contextData) {
    userContent += `\n\n[IP lookup context]\n${JSON.stringify(contextData).slice(0, 6000)}`;
  }
  messages.push({ role: 'user', content: userContent });

  let lastError;
  const uniqueModels = [...new Set(models)];
  for (let i = 0; i < uniqueModels.length; i++) {
    const tryModel = uniqueModels[i];
    try {
      console.log('[Groq] request sent', { model: tryModel });
      const completion = await groqClient.chat.completions.create({
        model: tryModel,
        messages,
        temperature: 0.7,
        max_tokens: 2048,
      });
      const text = completion.choices[0]?.message?.content?.trim();
      if (!text) throw new Error('Empty Groq response');
      console.log('[Groq] response received', { model: tryModel, chars: text.length });
      return {
        text,
        available: true,
        provider: 'groq',
        model: tryModel,
        fallback: false,
      };
    } catch (err) {
      lastError = err;
      logError('chat', tryModel, err);
      const info = formatGroqError(err);
      if (info.authError || info.quotaError) break;
      if (info.retryable && i < uniqueModels.length - 1) {
        await sleep(1000 * (i + 1));
      }
    }
  }

  const info = formatGroqError(lastError);
  console.warn('[Groq] All models failed:', info.message);
  return {
    text: null,
    available: false,
    error: info.message,
    status: info.status,
    authError: info.authError,
    quotaError: info.quotaError,
    connectionError: info.connectionError,
  };
};

const getStatus = () => ({
  configured: Boolean(process.env.GROQ_API_KEY?.trim()),
  sdkInitialized: Boolean(client),
  models: GROQ_MODELS,
  primary: true,
});

const resetClient = () => {
  client = null;
  clientKey = null;
  keyLogged = false;
};

module.exports = {
  generateChat,
  probeConnection,
  getStatus,
  resetClient,
  GROQ_MODELS,
};
