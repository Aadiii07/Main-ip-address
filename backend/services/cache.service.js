const crypto = require('crypto');
const { cacheGet, cacheSet, cacheDel } = require('../utils/redisClient');
const { getEnv } = require('../config/env');

const PREFIX = {
  IP: 'cache:ip:',
  AI: 'cache:ai:',
};

const getIpCacheKey = (ip) => `${PREFIX.IP}${ip || 'self'}`;

const getAiCacheKey = (ip, options = {}) => {
  const provider = options.provider || process.env.AI_DEFAULT_PROVIDER || 'gemini';
  const model = options.model || 'default';
  const hash = crypto
    .createHash('md5')
    .update(`${provider}:${model}`)
    .digest('hex')
    .slice(0, 8);
  return `${PREFIX.AI}${ip}:${hash}`;
};

const getIpTtl = () => getEnv().REDIS_CACHE_TTL;

const getAiTtl = () => getEnv().REDIS_AI_CACHE_TTL ?? 1800;

/** Cached IP intelligence (without embedded AI summary). */
const getCachedIpIntel = async (ip) => cacheGet(getIpCacheKey(ip));

const setCachedIpIntel = async (ip, data) => {
  const payload = { ...data };
  delete payload.ai;
  return cacheSet(getIpCacheKey(ip), payload, getIpTtl());
};

/** Cached AI threat summary for an IP + provider/model. */
const getCachedAiSummary = async (ip, options = {}) =>
  cacheGet(getAiCacheKey(ip, options));

const setCachedAiSummary = async (ip, summary, options = {}) =>
  cacheSet(getAiCacheKey(ip, options), summary, getAiTtl());

const invalidateIpCache = async (ip) => {
  await cacheDel(getIpCacheKey(ip));
  await cacheDel(getAiCacheKey(ip, {}));
};

const attachAiIfCached = async (intel, options = {}) => {
  if (!intel?.ip) return intel;
  const ai = await getCachedAiSummary(intel.ip, options);
  return ai ? { ...intel, ai } : intel;
};

module.exports = {
  getCachedIpIntel,
  setCachedIpIntel,
  getCachedAiSummary,
  setCachedAiSummary,
  invalidateIpCache,
  attachAiIfCached,
  getIpTtl,
  getAiTtl,
};
