const boolVal = (v) => v === true || v === 'Yes' || v === 'yes' || v === 1;

const pickSummary = (data) => {
  if (!data) return '';
  if (typeof data.summary === 'string') return data.summary;
  if (typeof data.aiSummary === 'string') return data.aiSummary;
  if (typeof data.ai?.summary === 'string') return data.ai.summary;
  return '';
};

export const toPublicExportJson = (data) => {
  if (!data || typeof data !== 'object') return null;

  const loc = data.location || {};
  const net = data.network || {};
  const threat = data.threat || {};

  return {
    ip: data.ip || data.query || '',
    country: loc.country ?? data.country ?? '',
    region: loc.region ?? data.regionName ?? data.region ?? '',
    city: loc.city ?? data.city ?? '',
    timezone: loc.timezone ?? data.timezone ?? '',
    isp: net.isp ?? data.isp ?? '',
    organization: net.organization ?? data.org ?? '',
    riskLevel: data.riskLevel ?? '',
    threatScore: Number(data.riskScore ?? data.threatScore ?? threat.threatScore ?? 0) || 0,
    vpn: boolVal(threat.vpn ?? data.vpn),
    proxy: boolVal(threat.proxy ?? data.proxy),
    tor: boolVal(threat.tor ?? data.tor),
    summary: pickSummary(data),
  };
};

export const formatCopyReport = (data) => {
  const r = toPublicExportJson(data);
  if (!r) return '';

  const yn = (v) => (v ? 'Yes' : 'No');

  return [
    '## IP INTELLIGENCE REPORT',
    '',
    `IP Address: ${r.ip || 'N/A'}`,
    '',
    'Location',
    '',
    `* Country: ${r.country || 'N/A'}`,
    `* Region: ${r.region || 'N/A'}`,
    `* City: ${r.city || 'N/A'}`,
    `* Timezone: ${r.timezone || 'N/A'}`,
    '',
    'Network',
    '',
    `* ISP: ${r.isp || 'N/A'}`,
    `* Organization: ${r.organization || 'N/A'}`,
    '',
    'Risk Analysis',
    '',
    `* Risk Level: ${r.riskLevel || 'N/A'}`,
    `* Threat Score: ${r.threatScore}`,
    `* VPN: ${yn(r.vpn)}`,
    `* Proxy: ${yn(r.proxy)}`,
    `* TOR: ${yn(r.tor)}`,
    '',
    'AI Summary',
    r.summary || 'Not available.',
  ].join('\n');
};
