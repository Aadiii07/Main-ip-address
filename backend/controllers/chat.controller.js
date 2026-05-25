const { generateChatResponse } = require('../services/ai.service');
const { success, fail } = require('../utils/apiResponse');
const { sanitizeChatPayload } = require('../utils/sanitizeResponse');
const ChatHistory = require('../models/ChatHistory');
const { isDbReady } = require('../config/db');
const { cacheGet, cacheSet } = require('../utils/redisClient');

const sessionKey = (req) => {
  const uid = req.user?._id ? String(req.user._id) : req.headers['x-session-id'] || req.ip;
  return `chat:session:${uid}`;
};

const persistMessage = async (req, role, content, meta = {}) => {
  if (!isDbReady()) return;
  try {
    await ChatHistory.create({
      userId: req.user?._id,
      sessionId: sessionKey(req),
      role,
      content,
      provider: meta.provider,
      model: meta.model,
      fallback: meta.fallback,
      contextIp: meta.contextIp,
    });
  } catch (err) {
    console.warn('[Chat] history save failed:', err.message);
  }
};

const handleChat = async (req, res) => {
  try {
    const { message, history, contextData } = req.body;

    if (!message?.trim()) {
      return fail(res, 'Message is required', 400);
    }

    const groqKeyLen = process.env.GROQ_API_KEY?.trim()?.length || 0;
    console.log('[Chat] request', {
      groqKeyConfigured: groqKeyLen > 0,
      groqKeyLen,
      messageLen: message.trim().length,
    });

    const result = await generateChatResponse(
      message.trim(),
      history,
      contextData,
      {
        provider: req.user?.preferences?.aiProvider,
        model: req.user?.preferences?.aiModel,
        useCache: req.query.cache !== 'false',
      }
    );

    console.log('[Chat] Response', {
      provider: result.provider,
      fallback: Boolean(result.fallback),
      fromCache: Boolean(result.fromCache),
      model: result.model,
      reason: result.reason,
      error: result.error || null,
      textLen: result.text?.length,
    });

    if (result.fallback) {
      console.warn('[Chat] Fallback active:', {
        provider: result.provider,
        reason: result.reason,
        error: result.error || null,
      });
    }

    await persistMessage(req, 'user', message.trim(), {
      contextIp: contextData?.ip,
    });
    await persistMessage(req, 'model', result.text, {
      provider: result.provider,
      model: result.model,
      fallback: result.fallback,
      contextIp: contextData?.ip,
    });

    const sk = sessionKey(req);
    const mem = (await cacheGet(sk)) || [];
    mem.push(
      { role: 'user', text: message.trim(), at: Date.now() },
      { role: 'model', text: result.text, at: Date.now(), provider: result.provider }
    );
    await cacheSet(sk, mem.slice(-40), parseInt(process.env.REDIS_AI_CACHE_TTL || '1800', 10));

    return success(res, sanitizeChatPayload(result));
  } catch (error) {
    console.error('[Chat] Unhandled error:', error.message);
    return success(
      res,
      sanitizeChatPayload({
        text: 'Assistant is temporarily unavailable. IP lookup still works.',
        fallback: true,
        reason: 'server_error',
      })
    );
  }
};

module.exports = { handleChat };
