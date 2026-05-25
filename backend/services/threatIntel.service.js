const axios = require('axios');
const { checkAbuseIpdb } = require('./abuseIpdb.service');
const { calculateRisk } = require('../utils/riskCalculator');

let torExitCache = { ips: new Set(), fetchedAt: 0 };
const TOR_CACHE_TTL = 60 * 60 * 1000;

const fetchTorExitNodes = async () => {
  const now = Date.now();
  if (torExitCache.ips.size && now - torExitCache.fetchedAt < TOR_CACHE_TTL) {
    return torExitCache.ips;
  }

  try {
    const response = await axios.get(
      'https://check.torproject.org/torbulkexitlist',
      { timeout: 15000, responseType: 'text' }
    );
    const ips = new Set(
      response.data
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('#'))
    );
    torExitCache = { ips, fetchedAt: now };
    return ips;
  } catch {
    return torExitCache.ips;
  }
};

const enrichThreatData = async (intel) => {
  const ip = intel.ip;
  const abuse = await checkAbuseIpdb(ip);
  const torExits = await fetchTorExitNodes();
  const isTor = torExits.has(ip);

  const threat = {
    ...intel.threat,
    tor: isTor,
    vpn: intel.threat?.proxy || false,
    abuseScore: abuse.abuseScore,
    abuseReports: abuse.totalReports,
    blacklisted: abuse.blacklisted,
    abuseIpdb: abuse,
    reputation:
      abuse.abuseScore >= 75
        ? 'Malicious'
        : abuse.abuseScore >= 25
          ? 'Suspicious'
          : isTor
            ? 'Anonymous'
            : intel.threat?.proxy
              ? 'Masked'
              : 'Clean',
  };

  const risk = calculateRisk({ ...intel, threat });

  return {
    ...intel,
    threat: { ...threat, ...risk },
    riskScore: risk.riskScore,
    threatScore: risk.threatScore,
    riskLevel: risk.riskLevel,
    riskFactors: risk.factors,
  };
};

module.exports = { enrichThreatData, fetchTorExitNodes };
