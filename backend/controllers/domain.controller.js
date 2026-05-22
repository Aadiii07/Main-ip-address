const dns = require('dns').promises;

const resolveDomain = async (req, res) => {
  try {
    const domain = req.params.domain;

    // Resolve A records (IPv4)
    let ips = [];
    try {
      ips = await dns.resolve4(domain);
    } catch (e) {
      if (e.code !== 'ENODATA' && e.code !== 'ENOTFOUND') {
        throw e;
      }
    }

    // Resolve AAAA records (IPv6)
    let ipv6s = [];
    try {
      ipv6s = await dns.resolve6(domain);
    } catch (e) {
      if (e.code !== 'ENODATA' && e.code !== 'ENOTFOUND') {
        throw e;
      }
    }

    if (ips.length === 0 && ipv6s.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Could not resolve domain to any IP address'
      });
    }

    // Get the primary IP to look up
    const primaryIp = ips.length > 0 ? ips[0] : ipv6s[0];

    // Attempt reverse DNS (PTR) on the primary IP
    let reverseHostnames = [];
    try {
      reverseHostnames = await dns.reverse(primaryIp);
    } catch (e) {
      // It's normal for many IPs not to have PTR records
    }

    res.status(200).json({
      success: true,
      data: {
        domain,
        resolvedIps: {
          ipv4: ips,
          ipv6: ipv6s
        },
        primaryIp,
        reverseHostnames
      }
    });

  } catch (error) {
    console.error('Domain Resolution Error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to resolve domain',
      error: error.message
    });
  }
};

module.exports = {
  resolveDomain
};
