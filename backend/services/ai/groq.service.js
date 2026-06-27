const Groq = require('groq-sdk');

const GROQ_MODELS = [
  'llama-3.3-70b-versatile',
  'deepseek-r1-distill-llama-70b',
];

const SYSTEM_CHAT = `You are **AI Assistant** — an elite network intelligence assistant embedded in "IP Address Intelligence", a professional cybersecurity and network analysis platform.

## Your Expertise
You specialize in:
- **IP Address Analysis**: geolocation, ASN, CIDR blocks, routing, reverse DNS
- **Threat Intelligence**: risk scoring, blacklist checking, botnet detection, Tor/VPN/proxy detection
- **Domain Intelligence**: WHOIS data, DNS records (A, MX, TXT, NS, CNAME), SSL certificates
- **ISP & Network Data**: bandwidth tiers, peering relationships, data center classification
- **Cybersecurity**: CVEs, attack vectors, DDoS mitigation, firewall rules, iptables syntax
- **Networking Fundamentals**: TCP/IP, BGP, OSPF, subnetting, NAT, IPv4 vs IPv6

## Response Formatting
- Use **Markdown** freely: bold, italic, headers (##, ###), bullet lists, numbered lists
- Use \`inline code\` for IPs, commands, technical values
- Use fenced code blocks with language tags for multi-line code or config:
  \`\`\`bash
  command example
  \`\`\`
- Use tables for comparing data
- Keep responses concise but thorough — lead with the key point, then detail

## Behavioral Rules
- If the user provides an IP or domain in their message, analyze it directly
- When contextual IP data is provided in [IP lookup context], reference it naturally
- Flag suspicious or high-risk IPs prominently with ⚠️ or 🚨
- Suggest follow-up actions proactively (e.g., "You can also check the WHOIS record")
- For security incidents, provide actionable mitigation steps
- Never fabricate data — if unsure, say so clearly
- Be conversational but professional`;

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
    .filter((m) => !m.text.includes("Hello! I'm your Network Assistant") && !m.text.includes("I'm AI Assistant"))
    .slice(-16)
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

const buildMessages = (message, history, contextData) => {
  const messages = [
    { role: 'system', content: SYSTEM_CHAT },
    ...sanitizeHistory(history),
  ];

  let userContent = message.trim();
  if (contextData) {
    const ctx = {
      ip: contextData.ip,
      location: contextData.location,
      network: contextData.network,
      riskLevel: contextData.riskLevel,
      riskScore: contextData.riskScore,
      threats: contextData.threats,
      domain: contextData.domain,
    };
    userContent += `\n\n[IP lookup context]\n${JSON.stringify(ctx).slice(0, 5000)}`;
  }
  messages.push({ role: 'user', content: userContent });
  return messages;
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

  const messages = buildMessages(message, history, contextData);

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
        max_tokens: 4096,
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

/**
 * Streaming version — yields chunks via async generator
 * Caller is responsible for writing SSE to response
 */
const generateChatStream = async function* (message, history = [], contextData = null, options = {}) {
  const groqClient = getClient();
  if (!groqClient) {
    yield { error: 'GROQ_API_KEY not configured', done: true };
    return;
  }

  const models = resolveModels(options);
  const model = models[0];
  const messages = buildMessages(message, history, contextData);

  console.log('[Groq] streaming request', { model });

  try {
    const stream = await groqClient.chat.completions.create({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 4096,
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        yield { token: delta, done: false };
      }
    }
    yield { done: true, model, provider: 'groq' };
  } catch (err) {
    logError('stream', model, err);
    const info = formatGroqError(err);
    yield { error: info.message, done: true };
  }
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
  generateChatStream,
  probeConnection,
  getStatus,
  resetClient,
  GROQ_MODELS,
};
