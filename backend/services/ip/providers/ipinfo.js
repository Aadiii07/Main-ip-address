const axios = require('axios');

const fetch = async (ip) => {
  const token = process.env.IPINFO_API_KEY?.trim();
  if (!token) return null;
  const { data } = await axios.get(`https://ipinfo.io/${ip}/json`, {
    params: { token },
    timeout: 10000,
  });
  const [lat, lon] = (data.loc || '').split(',').map(Number);
  return {
    source: 'ipinfo',
    ip: data.ip,
    country: data.country,
    region: data.region,
    city: data.city,
    zip: data.postal,
    timezone: data.timezone,
    org: data.org,
    isp: data.org,
    lat: lat || null,
    lon: lon || null,
    hostname: data.hostname,
    privacy: data.privacy,
  };
};

module.exports = { name: 'ipinfo', fetch, requiresKey: true };
