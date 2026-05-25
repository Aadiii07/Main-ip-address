const dns = require('dns').promises;
const { success, fail } = require('../utils/apiResponse');

const resolveDomain = async (req, res) => {
  try {
    const domain = req.params.domain;

    let ips = [];
    try {
      ips = await dns.resolve4(domain);
    } catch (e) {
      if (e.code !== 'ENODATA' && e.code !== 'ENOTFOUND') throw e;
    }

    let ipv6s = [];
    try {
      ipv6s = await dns.resolve6(domain);
    } catch (e) {
      if (e.code !== 'ENODATA' && e.code !== 'ENOTFOUND') throw e;
    }

    if (ips.length === 0 && ipv6s.length === 0) {
      return fail(res, 'Could not resolve domain to any IP address', 404);
    }

    const primaryIp = ips.length > 0 ? ips[0] : ipv6s[0];

    let reverseHostnames = [];
    try {
      reverseHostnames = await dns.reverse(primaryIp);
    } catch {
      // PTR optional
    }

    return success(res, {
      domain,
      resolvedIps: { ipv4: ips, ipv6: ipv6s },
      primaryIp,
      reverseHostnames,
    });
  } catch (error) {
    console.error('Domain Resolution Error:', error.message);
    return fail(res, 'Failed to resolve domain', 500, { error: error.message });
  }
};

module.exports = { resolveDomain };
