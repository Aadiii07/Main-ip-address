const dns = require('dns').promises;

const safeResolve = async (fn, fallback = []) => {
  try {
    return await fn();
  } catch (e) {
    if (e.code === 'ENODATA' || e.code === 'ENOTFOUND') return fallback;
    throw e;
  }
};

const lookupDns = async (domain) => {
  const cleanDomain = domain.replace(/^https?:\/\//, '').split('/')[0];

  const [a, aaaa, mx, txt, ns, cname] = await Promise.all([
    safeResolve(() => dns.resolve4(cleanDomain)),
    safeResolve(() => dns.resolve6(cleanDomain)),
    safeResolve(() => dns.resolveMx(cleanDomain)),
    safeResolve(() => dns.resolveTxt(cleanDomain)),
    safeResolve(() => dns.resolveNs(cleanDomain)),
    safeResolve(() => dns.resolveCname(cleanDomain)),
  ]);

  return {
    domain: cleanDomain,
    records: {
      A: a,
      AAAA: aaaa,
      MX: mx.map((r) => ({ exchange: r.exchange, priority: r.priority })),
      TXT: txt.map((r) => (Array.isArray(r) ? r.join('') : r)),
      NS: ns,
      CNAME: Array.isArray(cname) ? cname : cname ? [cname] : [],
    },
    primaryIp: a[0] || null,
  };
};

module.exports = { lookupDns };
