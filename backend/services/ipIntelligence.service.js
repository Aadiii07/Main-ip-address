const { aggregateIntel } = require('./ip/aggregator');

/** Multi-provider IP intelligence (ip-api, IPInfo, IPGeolocation, AbuseIPDB, VirusTotal) */
const analyzeIp = async (ip = '') => aggregateIntel(ip);

module.exports = { analyzeIp };
