const { analyzeIp } = require('../services/ipIntelligence.service');
const { enrichThreatData } = require('../services/threatIntel.service');
const { generateThreatSummary } = require('../services/ai.service');
const {
  getCachedIpIntel,
  setCachedIpIntel,
  getCachedAiSummary,
  setCachedAiSummary,
} = require('../services/cache.service');
const { recordActivity } = require('../services/activity.service');
const SearchHistory = require('../models/SearchHistory');
const ThreatLog = require('../models/ThreatLog');
const User = require('../models/User');
const { success, fail } = require('../utils/apiResponse');
const { isDbReady } = require('../config/db');
const { logAudit } = require('../middleware/audit.middleware');
const { sanitizeIntel } = require('../utils/sanitizeResponse');

const getAiOptions = (req) => ({
  provider: req.user?.preferences?.aiProvider || process.env.AI_DEFAULT_PROVIDER || 'groq',
  model: req.user?.preferences?.aiModel,
});

const resolveAiSummary = async (intel, req, options = {}) => {
  const aiOpts = getAiOptions(req);
  const ip = intel.ip;

  if (!options.skipCache) {
    const cachedAi = await getCachedAiSummary(ip, aiOpts);
    if (cachedAi) return cachedAi;
  }

  const ai = await generateThreatSummary(intel, aiOpts);
  if (!options.skipCache) {
    await setCachedAiSummary(ip, ai, aiOpts);
  }
  return ai;
};

const fetchIntel = async (ip, req, options = {}) => {
  const cacheKey = ip || 'self';
  const aiOpts = getAiOptions(req);
  let intel = null;
  let ipCached = false;
  let aiCached = false;

  if (!options.skipCache) {
    intel = await getCachedIpIntel(cacheKey);
    if (intel) ipCached = true;
  }

  if (!intel) {
    intel = await analyzeIp(ip);
    intel = await enrichThreatData(intel);
    if (!options.skipCache) {
      await setCachedIpIntel(cacheKey, intel);
    }
  }

  if (options.includeAi) {
    if (!options.skipCache) {
      const cachedAi = await getCachedAiSummary(intel.ip, aiOpts);
      if (cachedAi) {
        intel = { ...intel, ai: cachedAi };
        aiCached = true;
      }
    }
    if (!intel.ai) {
      const ai = await resolveAiSummary(intel, req, options);
      intel = { ...intel, ai };
    }
  }

  if (!ipCached) {
    await recordActivity({
      query: ip || intel.ip,
      queryType: 'ip',
      ip: intel.ip,
      riskLevel: intel.riskLevel,
      userId: req.user?._id,
      countryCode: intel.location?.countryCode,
    });
  }

  return {
    intel,
    cached: ipCached || aiCached,
    cache: { ip: ipCached, ai: aiCached },
  };
};

const getIpIntelligence = async (req, res) => {
  try {
    const ip = req.params.ip || '';
    const { intel, cached, cache } = await fetchIntel(ip, req, {
      includeAi: req.query.includeAi === 'true',
    });
    res.locals.cached = cached;

    if (req.user && isDbReady()) {
      await SearchHistory.create({
        userId: req.user._id,
        query: intel.ip,
        queryType: 'ip',
        resultSnapshot: { ip: intel.ip, riskLevel: intel.riskLevel },
      });
      await User.findByIdAndUpdate(req.user._id, { $inc: { searchCount: 1 } });
    }

    await logAudit({
      action: 'ip.lookup',
      resource: intel.ip,
      userId: req.user?._id,
      ipAddress: req.ip,
      status: 'success',
      metadata: { cached: cache },
    });

    const isAdmin = req.user?.role === 'admin';
    return success(res, sanitizeIntel(intel, { isAdmin }), 200, isAdmin ? { cached: cache } : {});
  } catch (error) {
    return fail(res, error.message || 'Failed to fetch IP intelligence', error.statusCode || 500);
  }
};

const analyzeIpFull = async (req, res) => {
  try {
    const ip = req.body.ip || req.params.ip || '';
    const { intel } = await fetchIntel(ip, req, { includeAi: true, skipCache: true });

    if (isDbReady()) {
      await ThreatLog.create({
        userId: req.user?._id,
        ip: intel.ip,
        riskLevel: intel.riskLevel,
        riskScore: intel.riskScore,
        threatData: intel.threat,
        aiSummary: intel.ai?.summary,
      });
    }

    const isAdmin = req.user?.role === 'admin';
    return success(res, sanitizeIntel(intel, { isAdmin }));
  } catch (error) {
    return fail(res, error.message || 'Analysis failed', error.statusCode || 500);
  }
};

const getThreatOnly = async (req, res) => {
  try {
    const ip = req.params.ip;
    const { intel } = await fetchIntel(ip, req);
    const isAdmin = req.user?.role === 'admin';
    return success(res, sanitizeIntel(intel, { isAdmin }));
  } catch (error) {
    return fail(res, error.message, error.statusCode || 500);
  }
};

module.exports = { getIpIntelligence, analyzeIpFull, getThreatOnly };
