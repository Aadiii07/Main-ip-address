const { generateThreatSummary, listAvailableModels } = require('../services/ai.service');
const { analyzeIp } = require('../services/ipIntelligence.service');
const { enrichThreatData } = require('../services/threatIntel.service');
const { success, fail } = require('../utils/apiResponse');
const { sanitizeAiPayload } = require('../utils/sanitizeResponse');

const getAiOptions = (req) => ({
  provider: req.user?.preferences?.aiProvider || process.env.AI_DEFAULT_PROVIDER || 'gemini',
  model: req.user?.preferences?.aiModel,
});

const getSummary = async (req, res) => {
  try {
    const { ip, data } = req.body;
    let intel = data;
    const aiOpts = getAiOptions(req);

    if (!intel && ip) {
      intel = await analyzeIp(ip);
      intel = await enrichThreatData(intel);
    }

    if (!intel) return fail(res, 'IP or intelligence data required', 400);

    const targetIp = intel.ip || ip;
    const skipCache = req.query.refresh === 'true';

    if (!skipCache) {
      const { getCachedAiSummary, setCachedAiSummary } = require('../services/cache.service');
      const cached = await getCachedAiSummary(targetIp, aiOpts);
      if (cached) {
        res.locals.cached = true;
        return success(res, sanitizeAiPayload(cached));
      }
    }

    const ai = await generateThreatSummary(intel, aiOpts);

    if (!skipCache && !ai.fromCache) {
      const { setCachedAiSummary } = require('../services/cache.service');
      await setCachedAiSummary(targetIp, ai, aiOpts);
    }

    return success(res, sanitizeAiPayload(ai));
  } catch (error) {
    console.error('[AI Summary] Error:', error.message);
    return fail(res, 'Failed to generate summary', 500);
  }
};

const getModels = async (req, res) => {
  return success(res, listAvailableModels());
};

module.exports = { getSummary, getModels };
