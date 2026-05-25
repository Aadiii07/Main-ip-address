const axios = require('axios');

const fetch = async (ip) => {
  const key = process.env.ABUSEIPDB_API_KEY?.trim();
  if (!key) return null;
  const { data } = await axios.get('https://api.abuseipdb.com/api/v2/check', {
    params: { ipAddress: ip, maxAgeInDays: 90 },
    headers: { Key: key, Accept: 'application/json' },
    timeout:  10000,
  });
  const d = data?.data;
  if (!d) return null;
  return {
    source: 'abuseipdb',
    abuseConfidence: d.abuseConfidenceScore,
    totalReports: d.totalReports,
    isWhitelisted: d.isWhitelisted,
    countryCode: d.countryCode,
    isp: d.isp,
    usageType: d.usageType,
    domain: d.domain,
    isTor: d.isTor,
  };
};

module.exports = { name: 'abuseipdb', fetch, requiresKey: true };
