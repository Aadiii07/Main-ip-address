const Redis = require('ioredis');
const { getEnv } = require('../config/env');

let client = null;
let isRedisReady = false;
let cacheMode = 'memory';
const memoryFallback = new Map();

const getTtlConfig = () => {
  const env = getEnv();
  return {
    ipTtl: env.REDIS_CACHE_TTL,
    aiTtl: env.REDIS_AI_CACHE_TTL,
  };
};

/**
 * Connect to Redis using REDIS_URL from backend/.env.
 * Falls back to in-memory cache if Redis is unavailable.
 */
const connectRedis = async () => {
  const { REDIS_URL, REDIS_CACHE_TTL, REDIS_AI_CACHE_TTL } = getEnv();

  try {
    client = new Redis(REDIS_URL, {
      maxRetriesPerRequest: 2,
      connectTimeout: 5000,
      enableReadyCheck: true,
      retryStrategy: (times) => (times > 3 ? null : Math.min(times * 200, 2000)),
    });

    await client.ping();
    isRedisReady = true;
    cacheMode = 'redis';
    console.log(`Redis connected: ${REDIS_URL}`);
    console.log(`Cache TTL — IP: ${REDIS_CACHE_TTL}s, AI: ${REDIS_AI_CACHE_TTL}s`);

    client.on('error', (err) => {
      console.warn('Redis error:', err.message);
      isRedisReady = false;
      cacheMode = 'memory';
    });

    client.on('ready', () => {
      isRedisReady = true;
      cacheMode = 'redis';
    });

    client.on('end', () => {
      isRedisReady = false;
      cacheMode = 'memory';
    });

    return true;
  } catch (error) {
    console.warn('Redis unavailable — in-memory cache fallback active:', error.message);
    if (client) {
      try {
        client.disconnect();
      } catch {
        /* ignore */
      }
    }
    client = null;
    isRedisReady = false;
    cacheMode = 'memory';
    return false;
  }
};

const cacheGet = async (key) => {
  try {
    if (isRedisReady && client) {
      const val = await client.get(key);
      return val ? JSON.parse(val) : null;
    }
    const entry = memoryFallback.get(key);
    if (!entry) return null;
    if (entry.expiresAt < Date.now()) {
      memoryFallback.delete(key);
      return null;
    }
    return entry.value;
  } catch (err) {
    console.warn('cacheGet failed:', err.message);
    return null;
  }
};

const cacheSet = async (key, value, ttlSeconds) => {
  const ttl = ttlSeconds ?? getEnv().REDIS_CACHE_TTL;
  try {
    if (isRedisReady && client) {
      await client.setex(key, ttl, JSON.stringify(value));
      return true;
    }
    memoryFallback.set(key, {
      value,
      expiresAt: Date.now() + ttl * 1000,
    });
    return true;
  } catch (err) {
    console.warn('cacheSet failed:', err.message);
    memoryFallback.set(key, {
      value,
      expiresAt: Date.now() + ttl * 1000,
    });
    return false;
  }
};

const cacheDel = async (key) => {
  try {
    if (isRedisReady && client) await client.del(key);
    memoryFallback.delete(key);
  } catch {
    memoryFallback.delete(key);
  }
};

const getRedisHealth = async () => {
  const { REDIS_URL, REDIS_CACHE_TTL, REDIS_AI_CACHE_TTL } = getEnv();

  if (!isRedisReady || !client) {
    return {
      status: 'degraded',
      mode: 'memory',
      connected: false,
      url: REDIS_URL,
      ttl: { ip: REDIS_CACHE_TTL, ai: REDIS_AI_CACHE_TTL },
      message: 'Using in-memory cache fallback',
      memoryEntries: memoryFallback.size,
    };
  }

  try {
    const start = Date.now();
    const pong = await client.ping();
    const latencyMs = Date.now() - start;
    const info = await client.info('memory').catch(() => '');
    const usedMemory = info.match(/used_memory_human:(.+)/)?.[1]?.trim();

    return {
      status: pong === 'PONG' ? 'healthy' : 'degraded',
      mode: 'redis',
      connected: true,
      url: REDIS_URL,
      latencyMs,
      ttl: { ip: REDIS_CACHE_TTL, ai: REDIS_AI_CACHE_TTL },
      usedMemory: usedMemory || null,
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      mode: 'memory',
      connected: false,
      url: REDIS_URL,
      error: error.message,
    };
  }
};

const isCacheReady = () => isRedisReady;
const getCacheMode = () => cacheMode;

module.exports = {
  connectRedis,
  cacheGet,
  cacheSet,
  cacheDel,
  getRedisHealth,
  getTtlConfig,
  isCacheReady,
  getCacheMode,
};
