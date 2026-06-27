const { generateChatResponse } = require('../services/ai.service');
const groq = require('../services/ai/groq.service');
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

/**
 * SSE Streaming endpoint — streams tokens as they arrive from Groq
 */
const handleChatStream = async (req, res) => {
  const { message, history, contextData } = req.body;

  if (!message?.trim()) {
    res.status(400).json({ error: 'Message is required' });
    return;
  }

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const sendEvent = (data) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  // Check if Groq streaming is available
  if (!process.env.GROQ_API_KEY?.trim()) {
    // Fall back to non-streaming full response
    try {
      const result = await generateChatResponse(message.trim(), history, contextData, {});
      sendEvent({ type: 'token', token: result.text || '' });
      sendEvent({ type: 'done', model: result.model, provider: result.provider, fallback: result.fallback });
    } catch (err) {
      sendEvent({ type: 'error', message: err.message });
    }
    res.end();
    return;
  }

  let fullText = '';
  let tokenCount = 0;
  try {
    for await (const chunk of groq.generateChatStream(message.trim(), history, contextData)) {
      if (req.destroyed) {
        console.log('[Chat Stream] Client disconnected, stopping');
        break;
      }

      console.log('[Chat Stream] chunk:', JSON.stringify(chunk).slice(0, 120));

      if (chunk.error) {
        console.error('[Chat Stream] Groq error chunk:', chunk.error);
        sendEvent({ type: 'error', message: chunk.error });
        break;
      }
      if (chunk.token) {
        tokenCount++;
        fullText += chunk.token;
        sendEvent({ type: 'token', token: chunk.token });
      }
      if (chunk.done) {
        console.log(`[Chat Stream] Done. tokens=${tokenCount}, chars=${fullText.length}`);
        sendEvent({ type: 'done', model: chunk.model, provider: chunk.provider || 'groq' });
        break;
      }
    }

    // Persist streamed message
    if (fullText) {
      await persistMessage(req, 'user', message.trim(), { contextIp: contextData?.ip });
      await persistMessage(req, 'model', fullText, { provider: 'groq', model: 'stream' });
    } else {
      console.warn('[Chat Stream] Stream ended with 0 tokens — sending error event');
      sendEvent({ type: 'error', message: 'AI returned an empty response. Please try again.' });
    }
  } catch (err) {
    console.error('[Chat Stream] Error:', err.message);
    sendEvent({ type: 'error', message: 'Stream error occurred' });
  }

  res.end();
};

/**
 * Export session as JSON
 */
const exportSession = async (req, res) => {
  try {
    const sk = sessionKey(req);
    const mem = (await cacheGet(sk)) || [];

    const exportData = {
      exportedAt: new Date().toISOString(),
      sessionId: sk,
      messages: mem,
      messageCount: mem.length,
    };

    return success(res, exportData);
  } catch (error) {
    console.error('[Chat Export] Error:', error.message);
    return fail(res, 'Failed to export session', 500);
  }
};

module.exports = { handleChat, handleChatStream, exportSession };
