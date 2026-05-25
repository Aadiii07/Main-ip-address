const dns = require('dns').promises;
const { getCallingCode } = require('../../utils/countryCodes');
const ipapi = require('./providers/ipapi');
const ipinfo = require('./providers/ipinfo');
const ipgeolocation = require('./providers/ipgeolocation');
const abuseipdb = require('./providers/abuseipdb');
const virustotal = require('./providers/virustotal');

const providers = [ipapi, ipinfo, ipgeolocation, abuseipdb, virustotal];

const safeFetch = async (provider, ip) => {
  try {
    const data = await provider.fetch(ip);
    return { ok: true, data, provider: provider.name };
  } catch (err) {
    console.warn(`[IP Intel] ${provider.name} failed:`, err.message);
    return { ok: false, provider: provider.name, error: err.message };
  }
};

const pick = (...vals) => vals.find((v) => v != null && v !== '');

const computeRisk = (intel) => {
  let score = 0;
  if (intel.threat?.proxy) score += 15;
  if (intel.threat?.vpn) score += 15;
  if (intel.threat?.tor) score += 25;
  if (intel.threat?.hosting) score += 10;
  if (intel.threat?.abuseConfidence) score += Math.min(40, intel.threat.abuseConfidence * 0.4);
  if (intel.threat?.malwareScore) score += Math.min(30, intel.threat.malwareScore * 0.3);
  score = Math.min(100, Math.round(score));
  const riskLevel = score >= 70 ? 'High' : score >= 40 ? 'Medium' : score >= 15 ? 'Low' : 'Minimal';
  return { riskScore: score, riskLevel };
};

const aggregateIntel = async (ip) => {
  const results = await Promise.all(providers.map((p) => safeFetch(p, ip)));
  const bySource = {};
  const providerStatus = {};

  for (const r of results) {
    providerStatus[r.provider] = r.ok ? 'ok' : 'error';
    if (r.ok && r.data) bySource[r.provider] = r.data;
  }

  const base = bySource['ip-api'] || bySource.ipinfo || bySource.ipgeolocation;
  if (!base?.ip && !ip) {
    const err = new Error('Unable to resolve IP intelligence');
    err.statusCode = 400;
    throw err;
  }

  const resolvedIp = pick(base?.ip, bySource.ipinfo?.ip, ip);
  let reverseHostnames = [];
  try {
    reverseHostnames = await dns.reverse(resolvedIp);
  } catch {
    /* ignore */
  }

  const abuse = bySource.abuseipdb || {};
  const vt = bySource.virustotal || {};
  const geo = bySource.ipgeolocation || {};
  const info = bySource.ipinfo || {};

  const proxy = Boolean(
    base?.proxy || geo?.isProxy || info?.privacy?.proxy || info?.privacy?.vpn
  );
  const vpn = Boolean(geo?.isVpn || info?.privacy?.vpn || proxy);
  const tor = Boolean(geo?.isTor || abuse?.isTor);
  const hosting = Boolean(base?.hosting || base?.mobile === false && base?.hosting);

  const connectionType = geo.connectionType
    || (base?.mobile ? 'Mobile' : hosting ? 'Datacenter/Hosting' : proxy ? 'Proxy' : 'Residential/Broadband');

  const intel = {
    ip: resolvedIp,
    location: {
      continent: pick(base?.continent),
      country: pick(base?.country, info?.country),
      countryCode: pick(base?.countryCode, geo?.countryCode, abuse?.countryCode),
      region: pick(base?.region, info?.region),
      city: pick(base?.city, info?.city),
      postalCode: pick(base?.zip, info?.zip),
      lat: pick(base?.lat, info?.lat, geo?.lat),
      lng: pick(base?.lon, info?.lon, geo?.lon),
      timezone: pick(base?.timezone, info?.timezone, geo?.timezone),
      currency: pick(base?.currency, geo?.currency),
      countryCallingCode: getCallingCode(pick(base?.countryCode, geo?.countryCode)),
      localTime: pick(base?.timezone, geo?.timezone)
        ? new Date().toLocaleString('en-US', { timeZone: pick(base?.timezone, geo?.timezone) })
        : null,
    },
    network: {
      isp: pick(base?.isp, geo?.isp, abuse?.isp, info?.isp),
      organization: pick(base?.org, geo?.org, info?.org),
      asn: pick(base?.asn, geo?.asn, vt?.asn),
      asnName: pick(base?.asnName),
      reverseDns: pick(base?.reverseDns, info?.hostname, reverseHostnames[0]),
      connectionType,
      hosting: Boolean(base?.hosting || hosting),
      mobile: Boolean(base?.mobile),
    },
    threat: {
      proxy,
      vpn,
      tor,
      hosting: Boolean(base?.hosting || hosting),
      abuseConfidence: abuse.abuseConfidence ?? null,
      totalReports: abuse.totalReports ?? null,
      malwareScore: vt.malwareScore ?? null,
      malwareReputation: vt.reputation ?? null,
      threatScore: geo.threatScore ?? null,
      connectionCategory: connectionType,
    },
    meta: {
      sources: Object.keys(bySource),
      providerStatus,
      fetchedAt: new Date().toISOString(),
    },
  };

  const risk = computeRisk(intel);
  return { ...intel, ...risk, providerStatus };
};

const KEY_ENV = {
  ipinfo: 'IPINFO_API_KEY',
  ipgeolocation: 'IPGEOLOCATION_API_KEY',
  abuseipdb: 'ABUSEIPDB_API_KEY',
  virustotal: 'VIRUSTOTAL_API_KEY',
};

const getProviderHealth = () =>
  providers.map((p) => ({
    name: p.name,
    configured: !p.requiresKey || Boolean(process.env[KEY_ENV[p.name]]?.trim()),
    requiresKey: p.requiresKey,
  }));

module.exports = { aggregateIntel, getProviderHealth, providers };
