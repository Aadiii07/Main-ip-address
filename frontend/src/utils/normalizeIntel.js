/**
 * Normalizes API intelligence payload so UI components always receive
 * consistent location, network, and threat shapes.
 */
export const normalizeIntel = (raw) => {
  if (!raw || typeof raw !== 'object') return null;

  const location = {
    ...(raw.location || {}),
    country: raw.location?.country ?? raw.country,
    countryCode: raw.location?.countryCode ?? raw.countryCode,
    region: raw.location?.region ?? raw.regionName ?? raw.region,
    city: raw.location?.city ?? raw.city,
    postalCode: raw.location?.postalCode ?? raw.zip ?? raw.postalCode,
    timezone: raw.location?.timezone ?? raw.timezone,
    lat: raw.location?.lat ?? raw.lat,
    lng: raw.location?.lng ?? raw.lon ?? raw.lng,
    currency: raw.location?.currency ?? raw.currency,
    continent: raw.location?.continent ?? raw.continent,
    continentCode: raw.location?.continentCode ?? raw.continentCode,
    countryCallingCode: raw.location?.countryCallingCode ?? raw.countryCallingCode,
    localTime: raw.location?.localTime ?? raw.localTime,
  };

  const network = {
    ...(raw.network || {}),
    isp: raw.network?.isp ?? raw.isp,
    organization: raw.network?.organization ?? raw.org,
    asn: raw.network?.asn ?? raw.as,
    asnName: raw.network?.asnName ?? raw.asname,
    reverseDns:
      raw.network?.reverseDns ??
      raw.reverse ??
      (Array.isArray(raw.reverseHostnames) ? raw.reverseHostnames[0] : null),
    connectionType: raw.network?.connectionType,
    hosting: raw.network?.hosting ?? raw.hosting,
    mobile: raw.network?.mobile ?? raw.mobile,
  };

  const threat = {
    ...(raw.threat || {}),
    proxy: raw.threat?.proxy ?? raw.proxy,
    vpn: raw.threat?.vpn ?? raw.vpn ?? raw.threat?.proxy ?? raw.proxy,
    tor: raw.threat?.tor ?? raw.tor,
    hosting: raw.threat?.hosting ?? raw.hosting ?? network.hosting,
    abuseScore: raw.threat?.abuseScore ?? raw.abuseScore,
    abuseReports: raw.threat?.abuseReports ?? raw.abuseReports,
  };

  return {
    ...raw,
    ip: raw.ip ?? raw.query,
    location,
    network,
    threat,
    riskLevel: raw.riskLevel ?? threat.riskLevel ?? 'Low',
    riskScore: raw.riskScore ?? threat.riskScore ?? threat.threatScore ?? 0,
    riskFactors: raw.riskFactors ?? threat.factors ?? [],
    ai: raw.ai ?? null,
  };
};
