const axios = require('axios');

const fetch = async (ip) => {
  const key = process.env.VIRUSTOTAL_API_KEY?.trim();
  if (!key) return null;
  try {
    const { data } = await axios.get(`https://www.virustotal.com/api/v3/ip_addresses/${ip}`, {
      headers: { 'x-apikey': key },
      timeout: 15000,
    });
    const attrs = data?.data?.attributes || {};
    const stats = attrs.last_analysis_stats || {};
    const malicious = stats.malicious || 0;
    const suspicious = stats.suspicious || 0;
    const total = Object.values(stats).reduce((a, b) => a + b, 0) || 1;
    return {
      source: 'virustotal',
      reputation: attrs.reputation,
      malwareScore: Math.round(((malicious + suspicious) / total) * 100),
      malicious,
      suspicious,
      harmless: stats.harmless,
      asn: attrs.asn,
      country: attrs.country,
    };
  } catch (err) {
    if (err.response?.status === 404) {
      return { source: 'virustotal', malwareScore: 0, malicious: 0 };
    }
    throw err;
  }
};

module.exports = { name: 'virustotal', fetch, requiresKey: true };
