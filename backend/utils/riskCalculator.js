const calculateRisk = (intel = {}) => {
  let score = 0;
  const factors = [];

  const threat = intel.threat || {};
  const network = intel.network || {};

  if (threat.proxy) {
    score += 25;
    factors.push('Proxy detected');
  }
  if (threat.vpn) {
    score += 20;
    factors.push('VPN likely');
  }
  if (threat.tor) {
    score += 40;
    factors.push('TOR exit node');
  }
  if (threat.hosting || network.hosting) {
    score += 10;
    factors.push('Hosting/datacenter');
  }
  if (threat.abuseScore && threat.abuseScore > 0) {
    score += Math.min(threat.abuseScore, 40);
    factors.push(`Abuse score: ${threat.abuseScore}`);
  }
  if (threat.blacklisted) {
    score += 30;
    factors.push('Blacklist match');
  }

  score = Math.min(100, score);

  let level = 'Low';
  if (score >= 75) level = 'Critical';
  else if (score >= 50) level = 'High';
  else if (score >= 25) level = 'Medium';

  return {
    riskScore: score,
    threatScore: score,
    riskLevel: level,
    factors,
  };
};

module.exports = { calculateRisk };
