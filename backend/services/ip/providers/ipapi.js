const axios = require('axios');

const FIELDS =
  'status,message,continent,continentCode,country,countryCode,region,regionName,city,district,zip,lat,lon,timezone,offset,currency,isp,org,as,asname,reverse,mobile,proxy,hosting,query';

const fetch = async (ip) => {
  const { data } = await axios.get(`http://ip-api.com/json/${ip || ''}?fields=${FIELDS}`, {
    timeout: 10000,
  });
  if (data.status === 'fail') throw new Error(data.message || 'ip-api failed');
  return {
    source: 'ip-api',
    ip: data.query,
    country: data.country,
    countryCode: data.countryCode,
    region: data.regionName,
    city: data.city,
    zip: data.zip,
    timezone: data.timezone,
    currency: data.currency,
    lat: data.lat,
    lon: data.lon,
    isp: data.isp,
    org: data.org,
    asn: data.as,
    asnName: data.asname,
    reverseDns: data.reverse,
    proxy: data.proxy,
    hosting: data.hosting,
    mobile: data.mobile,
    continent: data.continent,
  };
};

module.exports = { name: 'ip-api', fetch, requiresKey: false };
