import { motion } from 'framer-motion';
import {
  Globe,
  Server,
  Wifi,
  Hash,
  Layers,
  MapPin,
  Clock,
  Building,
  Shield,
  Navigation,
} from 'lucide-react';

const formatValue = (value) => {
  if (value === null || value === undefined || value === '') return 'N/A';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
};

const InfoItem = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-4 p-4 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
    <div className="p-2 bg-brand/10 dark:bg-brand/20 rounded-lg text-brand-DEFAULT dark:text-brand-light mt-1">
      <Icon size={20} />
    </div>
    <div>
      <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">{label}</p>
      <p className="text-base font-semibold text-slate-800 dark:text-slate-100 mt-1 break-all">
        {formatValue(value)}
      </p>
    </div>
  </div>
);

const DeepAnalysisCard = ({ data, loading }) => {
  if (loading) {
    return (
      <div className="glass w-full rounded-2xl p-6 md:p-8">
        <p className="text-slate-500 dark:text-slate-400 animate-pulse">Loading deep analysis...</p>
      </div>
    );
  }

  if (!data) return null;

  const loc = data.location || {};
  const net = data.network || {};
  const threat = data.threat || {};

  const coordinates =
    loc.lat != null && loc.lng != null ? `${loc.lat}, ${loc.lng}` : null;

  const countryDisplay = loc.country
    ? `${loc.country}${loc.countryCode ? ` (${loc.countryCode})` : ''}`
    : loc.countryCode;

  const continentDisplay = loc.continent
    ? `${loc.continent}${loc.continentCode ? ` (${loc.continentCode})` : ''}`
    : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut', delay: 0.15 }}
      className="glass w-full rounded-2xl p-6 md:p-8"
    >
      <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-700/50 pb-6 mb-6">
        <Layers className="text-brand-DEFAULT dark:text-brand-light" size={24} />
        <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">Deep Analysis</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <InfoItem icon={Globe} label="Country" value={countryDisplay} />
        <InfoItem icon={MapPin} label="Region" value={loc.region} />
        <InfoItem icon={Globe} label="ZIP / Postal Code" value={loc.postalCode} />
        <InfoItem icon={Clock} label="Timezone" value={loc.timezone} />
        <InfoItem icon={Globe} label="Currency" value={loc.currency} />
        <InfoItem icon={Globe} label="Continent" value={continentDisplay} />
        <InfoItem icon={Globe} label="Country Calling Code" value={loc.countryCallingCode} />
        <InfoItem icon={Wifi} label="Local Time" value={loc.localTime} />
        <InfoItem icon={Navigation} label="Coordinates" value={coordinates} />
        <InfoItem icon={Building} label="ISP" value={net.isp} />
        <InfoItem icon={Building} label="Organization" value={net.organization} />
        <InfoItem icon={Server} label="ASN" value={net.asn} />
        <InfoItem icon={Hash} label="Reverse DNS" value={net.reverseDns} />
        <InfoItem icon={Server} label="Connection Type" value={net.connectionType || threat.connectionCategory} />
        <InfoItem icon={Shield} label="Threat Score" value={`${data.riskScore ?? threat.riskScore ?? 0}/100 (${data.riskLevel ?? threat.riskLevel ?? 'Low'})`} />
        <InfoItem icon={Shield} label="Proxy Detection" value={threat.proxy ? 'Detected' : 'Not detected'} />
        <InfoItem icon={Shield} label="VPN Detection" value={threat.vpn ? 'Detected' : 'Not detected'} />
        <InfoItem icon={Shield} label="TOR Detection" value={threat.tor ? 'Detected' : 'Not detected'} />
        <InfoItem icon={Server} label="Hosting Detection" value={threat.hosting ? 'Datacenter/Hosting' : 'Not detected'} />
        <InfoItem icon={Server} label="Abuse Reports" value={threat.abuseReports ?? 0} />
        <InfoItem icon={Server} label="ASN Name" value={net.asnName} />
      </div>
    </motion.div>
  );
};

export default DeepAnalysisCard;
