const axios = require('axios');

const getIpIntelligence = async (req, res) => {
  try {
    const ip = req.params.ip || '';
    
    // We are using ip-api.com for free HTTP IP intelligence (no HTTPS needed from our backend)
    // It provides reliable data up to 45 requests per minute.
    const response = await axios.get(`http://ip-api.com/json/${ip}?fields=status,message,country,countryCode,region,regionName,city,zip,lat,lon,timezone,isp,org,as,query`);
    
    if (response.data.status === 'fail') {
      return res.status(400).json({
        success: false,
        message: response.data.message || 'Invalid IP address',
      });
    }

    const data = response.data;

    // Map to a standardized response format
    const result = {
      ip: data.query,
      location: {
        country: data.country,
        countryCode: data.countryCode,
        region: data.regionName,
        city: data.city,
        postalCode: data.zip,
        lat: data.lat,
        lng: data.lon,
        timezone: data.timezone,
      },
      network: {
        isp: data.isp,
        organization: data.org,
        asn: data.as
      }
    };

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('IP Intelligence Error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch IP intelligence',
      error: error.message
    });
  }
};

module.exports = {
  getIpIntelligence
};
