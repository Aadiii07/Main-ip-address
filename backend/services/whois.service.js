let whoiserInstance = null;
const getWhoiser = async () => {
  if (!whoiserInstance) {
    const mod = await import('whoiser');
    whoiserInstance = mod.default || mod;
  }
  return whoiserInstance;
};

const lookupWhois = async (domain) => {
  const cleanDomain = domain.replace(/^https?:\/\//, '').split('/')[0];

  try {
    const whoiser = await getWhoiser();
    const result = await whoiser.domain(cleanDomain);
    const entry = result[cleanDomain] || Object.values(result)[0] || {};

    const created = entry['Created Date'] || entry.creationDate || entry.created;
    const expires = entry['Registry Expiry Date'] || entry.expirationDate || entry.expires;
    const updated = entry['Updated Date'] || entry.updatedDate;

    let domainAge = null;
    if (created) {
      const createdDate = new Date(Array.isArray(created) ? created[0] : created);
      if (!isNaN(createdDate)) {
        domainAge = Math.floor((Date.now() - createdDate.getTime()) / (1000 * 60 * 60 * 24));
      }
    }

    return {
      domain: cleanDomain,
      registrar: entry.Registrar || entry.registrar || entry['Registrar Name'],
      createdDate: created,
      expirationDate: expires,
      updatedDate: updated,
      domainAgeDays: domainAge,
      nameServers: entry['Name Server'] || entry.nameServers || [],
      status: entry['Domain Status'] || entry.status,
      registrant: entry.Registrant || entry.registrant,
      raw: entry,
    };
  } catch (error) {
    const err = new Error(`WHOIS lookup failed: ${error.message}`);
    err.statusCode = 400;
    throw err;
  }
};

module.exports = { lookupWhois };

