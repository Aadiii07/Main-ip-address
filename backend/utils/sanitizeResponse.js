const yesNo = (v) => (v ? 'Yes' : 'No');

/** Strip internal fields from IP intel API payloads */
const sanitizeIntel = (intel, { isAdmin = false } = {}) => {
  if (!intel || typeof intel !== 'object') return intel;

  const ai = intel.ai
    ? {
        summary: intel.ai.summary,
        ispExplanation: intel.ai.ispExplanation,
        threatAssessment: intel.ai.threatAssessment,
      }
    : null;

  const base = {
    ip: intel.ip,
    location: intel.location,
    network: intel.network,
    threat: intel.threat
      ? {
          proxy: intel.threat.proxy,
          vpn: intel.threat.vpn,
          tor: intel.threat.tor,
          hosting: intel.threat.hosting,
        }
      : undefined,
    riskLevel: intel.riskLevel,
    riskScore: intel.riskScore ?? intel.threatScore,
    ai,
    domain: intel.domain,
    primaryIp: intel.primaryIp,
    reverseHostnames: intel.reverseHostnames,
  };

  if (isAdmin) {
    return {
      ...base,
      riskFactors: intel.riskFactors,
      meta: intel.meta,
      providerStatus: intel.providerStatus,
    };
  }

  return base;
};

const sanitizeAiPayload = (ai) => {
  if (!ai || typeof ai !== 'object') return ai;
  return {
    summary: ai.summary,
    ispExplanation: ai.ispExplanation,
    threatAssessment: ai.threatAssessment,
  };
};

const sanitizeChatPayload = (payload) => ({
  text: payload.text,
  fallback: Boolean(payload.fallback),
  reason: payload.reason ?? null,
});

/** Public export / PDF shape */
const toPublicReport = (data) => {
  if (!data) return null;
  const loc = data.location || {};
  const net = data.network || {};
  const threat = data.threat || {};
  const lat = loc.lat ?? data.lat;
  const lng = loc.lng ?? data.lon ?? data.lng;

  const summary =
    (typeof data.summary === 'string' && data.summary) ||
    (typeof data.aiSummary === 'string' && data.aiSummary) ||
    data.ai?.summary ||
    (typeof data.ai === 'string' ? data.ai : null);

  return {
    ip: data.ip,
    country: loc.country ?? data.country,
    city: loc.city ?? data.city,
    region: loc.region ?? data.regionName ?? data.region,
    isp: net.isp ?? data.isp,
    organization: net.organization ?? data.org,
    timezone: loc.timezone ?? data.timezone,
    vpn: yesNo(threat.vpn ?? data.vpn),
    proxy: yesNo(threat.proxy ?? data.proxy),
    tor: yesNo(threat.tor ?? data.tor),
    riskLevel: data.riskLevel,
    threatScore: data.riskScore ?? data.threatScore ?? threat.threatScore ?? 0,
    summary,
    aiSummary: summary,
  };
};

module.exports = {
  sanitizeIntel,
  sanitizeAiPayload,
  sanitizeChatPayload,
  toPublicReport,
  yesNo,
};
