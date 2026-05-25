const { fail } = require('../utils/apiResponse');
const { cacheGet, cacheSet } = require('../utils/redisClient');

const GUEST_SEARCH_LIMIT = 2;
const TTL_SEC = 60 * 60 * 24 * 30;

const guestKey = (req) => {
  const guestId = req.headers['x-guest-id']?.trim();
  return `guest:searches:${guestId || req.ip || 'unknown'}`;
};

const isBootstrapIpLookup = (req) =>
  req.method === 'GET' && (req.path === '/' || req.path === '');

const readCount = async (key) => {
  const raw = await cacheGet(key);
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  const parsed = parseInt(String(raw ?? '0'), 10);
  return Number.isFinite(parsed) ? parsed : 0;
};

const guestSearchLimit = async (req, res, next) => {
  if (req.user) return next();
  if (isBootstrapIpLookup(req)) return next();

  const key = guestKey(req);
  const current = await readCount(key);

  if (current >= GUEST_SEARCH_LIMIT) {
    return fail(
      res,
      'Create a free account to continue unlimited IP intelligence searches.',
      403,
      { code: 'GUEST_LIMIT', limit: GUEST_SEARCH_LIMIT }
    );
  }

  res.on('finish', () => {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      readCount(key)
        .then((n) => cacheSet(key, n + 1, TTL_SEC))
        .catch(() => {});
    }
  });

  next();
};

module.exports = { guestSearchLimit, GUEST_SEARCH_LIMIT };
