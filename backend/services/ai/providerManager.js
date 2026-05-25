const groq = require('./groq.service');
const gemini = require('./gemini.service');
const { cacheGet, cacheSet, cacheDel } = require('../../utils/redisClient');
const crypto = require('crypto');

const CHAT_CACHE_PREFIX = 'cache:chat:';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chatCacheKey = (message, history, contextData) => {
  const hash = crypto
    .createHash('md5')
    .update(JSON.stringify({ message, history: history?.slice(-3), ip: contextData?.ip }))
    .digest('hex')
    .slice(0, 16);
  return `${CHAT_CACHE_PREFIX}${hash}`;
};

const isGroqConfigured = () => Boolean(process.env.GROQ_API_KEY?.trim());

const offlineChatFallback = (message, contextData, reason) => {
  const ip = contextData?.ip;
  if (ip) {
    return `Assistant is in offline mode (${reason}). For **${ip}**: location ${contextData?.location?.city || 'N/A'}, risk **${contextData?.riskLevel || 'unknown'}**, ISP ${contextData?.network?.isp || 'N/A'}. Configure GROQ_API_KEY for live AI chat.`;
  }
  return `Assistant is in offline mode (${reason}). Add **GROQ_API_KEY** to backend/.env for chat. Gemini is used for summaries. IP search still works.`;
};

const classifyGroqFailure = (groqResult) => {
  if (groqResult.quotaError) return 'quota_exceeded';
  if (groqResult.authError) return 'invalid_api_key';
  if (groqResult.connectionError) return 'connection_error';
  return 'groq_unavailable';
};

/**
 * Chat: Groq PRIMARY → Gemini FALLBACK → cached/offline response
 */
const generateChatResponse = async (message, history = [], contextData = null, options = {}) => {
  const useCache = options.useCache !== false;
  const cacheKey = chatCacheKey(message, history, contextData);

  console.log('[AI] Provider routing start', {
    groqConfigured: isGroqConfigured(),
    groqKeyLen: process.env.GROQ_API_KEY?.trim()?.length || 0,
    useCache,
    messageLen: message?.length,
  });

  if (useCache) {
    const cached = await cacheGet(cacheKey);
    if (cached?.text) {
      const isStaleOffline =
        cached.fallback &&
        (cached.provider === 'offline' || cached.reason === 'offline' || cached.reason === 'connection_error');
      const staleFallback = cached.fallback && cached.provider !== 'groq' && isGroqConfigured();

      if (isStaleOffline && isGroqConfigured()) {
        console.log('[AI] Chat cache PURGE — stale offline entry', { reason: cached.reason });
        await cacheDel(cacheKey);
      } else if (!staleFallback && cached.provider === 'groq' && !cached.fallback) {
        console.log('[AI] Chat cache HIT (groq)', { fromCache: true, model: cached.model });
        return { ...cached, fallback: false, provider: 'groq', fromCache: true };
      } else if (staleFallback) {
        console.log('[AI] Chat cache SKIP — stale fallback while Groq is configured', {
          cachedProvider: cached.provider,
          reason: cached.reason,
        });
      }
    }
  }

  console.log('[AI] provider=groq');
  const groqResult = await groq.generateChat(message, history, contextData, options);
  console.log('[AI] Groq result', {
    available: groqResult.available,
    hasText: Boolean(groqResult.text),
    model: groqResult.model,
    error: groqResult.error || null,
    status: groqResult.status ?? null,
  });

  if (groqResult.available && groqResult.text) {
    const payload = {
      text: groqResult.text,
      fallback: false,
      provider: 'groq',
      model: groqResult.model,
      reason: null,
      error: null,
    };
    if (useCache) {
      await cacheSet(cacheKey, payload, parseInt(process.env.REDIS_AI_CACHE_TTL || '900', 10));
      console.log('[AI] Cached live Groq response');
    }
    return payload;
  }

  const groqReason = classifyGroqFailure(groqResult);
  console.warn('[AI] Fallback activation: groq_unavailable — trying Gemini', {
    reason: groqReason,
    error: groqResult.error,
  });

  await sleep(500);
  const geminiResult = await gemini.generateChat(message, history, contextData, options);
  console.log('[AI] Gemini fallback result', {
    available: geminiResult.available,
    hasText: Boolean(geminiResult.text),
    model: geminiResult.model,
    error: geminiResult.error || null,
  });

  if (geminiResult.available && geminiResult.text) {
    return {
      text: geminiResult.text,
      fallback: true,
      provider: 'gemini',
      model: geminiResult.model,
      reason: groqReason,
      error: groqResult.error || null,
    };
  }

  const detail = groqResult.error || geminiResult.error || 'all_providers_failed';
  const reason = groqReason === 'groq_unavailable' ? detail : groqReason;
  console.error('[AI] Fallback activation: offline', { reason, detail });

  return {
    text: offlineChatFallback(message, contextData, detail),
    fallback: true,
    provider: 'offline',
    reason,
    error: detail,
  };
};

/**
 * Summaries: Gemini PRIMARY (separate GEMINI_API_KEY purpose)
 */
const generateThreatSummary = async (intel, options = {}) => gemini.generateSummary(intel, options);

const getProviderHealth = () => ({
  chat: {
    primary: groq.getStatus(),
    fallback: gemini.getStatus(),
  },
  summary: gemini.getStatus(),
  activeChatProvider: isGroqConfigured() ? 'groq' : process.env.GEMINI_API_KEY ? 'gemini' : 'none',
  groqKeyConfigured: isGroqConfigured(),
});

module.exports = {
  generateChatResponse,
  generateThreatSummary,
  getProviderHealth,
  offlineChatFallback,
};
