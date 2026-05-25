const axios = require('axios');

const fetch = async (ip) => {
  const key = process.env.IPGEOLOCATION_API_KEY?.trim();
  if (!key) return null;
  const { data } = await axios.get('https://api.ipgeolocation.io/ipgeo', {
    params: { apiKey: key, ip },
    timeout: 10000,
  });
  return {
    source: 'ipgeolocation',
    ip: data.ip,
    country: data.country_name,
    countryCode: data.country_code2,
    region: data.state_prov,
    city: data.city,
    zip: data.zipcode,
    timezone: data.time_zone?.name,
    currency: data.currency?.code,
    lat: data.latitude,
    lon: data.longitude,
    isp: data.isp,
    org: data.organization,
    asn: data.asn,
    connectionType: data.connection_type,
    threatScore: data.threat_score,
    isTor: data.is_tor,
    isProxy: data.is_proxy,
    isVpn: data.is_vpn,
  };
};

module.exports = { name: 'ipgeolocation', fetch, requiresKey: true };
