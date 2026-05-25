const { isDbReady } = require('../config/db');
const { getRedisHealth, getCacheMode } = require('../utils/redisClient');
const { getProviderHealth } = require('../services/ai/providerManager');
const { getProviderHealth: getIpProviderHealth } = require('../services/ip/aggregator');

const getHealth = async (req, res) => {
  const redis = await getRedisHealth();
  const ai = getProviderHealth();

  res.status(200).json({
    status: 'ok',
    message: 'IP Intelligence API is running',
    database: isDbReady() ? 'connected' : 'disconnected',
    redis,
    cacheMode: getCacheMode(),
    ai: {
      activeChatProvider: ai.activeChatProvider,
      chat: ai.chat,
      summary: ai.summary,
    },
    ipProviders: getIpProviderHealth(),
    timestamp: new Date().toISOString(),
  });
};

module.exports = { getHealth };
