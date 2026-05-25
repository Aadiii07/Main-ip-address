const axios = require('axios');

const checkAbuseIpdb = async (ip) => {
  const apiKey = process.env.ABUSEIPDB_API_KEY;
  if (!apiKey) {
    return {
      available: false,
      abuseScore: 0,
      totalReports: 0,
      blacklisted: false,
      categories: [],
    };
  }

  try {
    const response = await axios.get('https://api.abuseipdb.com/api/v2/check', {
      params: { ipAddress: ip, maxAgeInDays: 90, verbose: true },
      headers: { Key: apiKey, Accept: 'application/json' },
      timeout: 10000,
    });

    const d = response.data.data;
    return {
      available: true,
      abuseScore: d.abuseConfidenceScore || 0,
      totalReports: d.totalReports || 0,
      blacklisted: (d.abuseConfidenceScore || 0) >= 75,
      countryCode: d.countryCode,
      isp: d.isp,
      domain: d.domain,
      usageType: d.usageType,
      isWhitelisted: d.isWhitelisted,
      lastReportedAt: d.lastReportedAt,
      categories: [],
    };
  } catch {
    return {
      available: false,
      abuseScore: 0,
      totalReports: 0,
      blacklisted: false,
      categories: [],
    };
  }
};

module.exports = { checkAbuseIpdb };
