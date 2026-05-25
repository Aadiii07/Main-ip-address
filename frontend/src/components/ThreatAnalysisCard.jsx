import { motion } from 'framer-motion';
import { Shield, ShieldAlert, ShieldCheck, AlertTriangle } from 'lucide-react';

const riskStyles = {
  Low: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  Medium: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  High: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  Critical: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

const ThreatItem = ({ label, value, detected }) => (
  <div className="flex items-start gap-4 p-4 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
    <div className={`p-2 rounded-lg mt-1 ${detected ? 'bg-red-100 text-red-600 dark:bg-red-900/30' : 'bg-brand/10 text-brand-DEFAULT dark:bg-brand/20 dark:text-brand-light'}`}>
      {detected ? <ShieldAlert size={20} /> : <ShieldCheck size={20} />}
    </div>
    <div>
      <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">{label}</p>
      <p className="text-base font-semibold text-slate-800 dark:text-slate-100 mt-1">{value}</p>
    </div>
  </div>
);

const ThreatAnalysisCard = ({ data }) => {
  if (!data) return null;
  const t = data.threat || {};
  const level = data.riskLevel || 'Low';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut', delay: 0.1 }}
      className="glass w-full rounded-2xl p-6 md:p-8"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-200 dark:border-slate-700/50 pb-6 mb-6">
        <div className="flex items-center gap-3">
          <Shield className="text-brand-DEFAULT dark:text-brand-light" size={24} />
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">Risk Analysis</h3>
        </div>
        <div className={`mt-4 md:mt-0 px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-2 ${riskStyles[level] || riskStyles.Low}`}>
          <AlertTriangle size={14} />
          {level} Risk · Score {data.riskScore ?? 0}/100
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <ThreatItem label="Proxy" value={t.proxy ? 'Detected' : 'Not detected'} detected={t.proxy} />
        <ThreatItem label="VPN" value={t.vpn ? 'Likely' : 'Not detected'} detected={t.vpn} />
        <ThreatItem label="TOR Exit" value={t.tor ? 'Detected' : 'Not detected'} detected={t.tor} />
        <ThreatItem label="Hosting / DC" value={t.hosting ? 'Datacenter' : 'Non-hosting'} detected={t.hosting} />
        <ThreatItem label="Reputation" value={t.reputation || 'Unknown'} detected={t.blacklisted} />
        <ThreatItem label="Abuse Reports" value={String(t.abuseReports ?? 0)} detected={(t.abuseScore || 0) > 25} />
      </div>

      {data.riskFactors?.length > 0 && (
        <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-700/50">
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">Risk factors</p>
          <div className="flex flex-wrap gap-2">
            {data.riskFactors.map((f) => (
              <span key={f} className="px-3 py-1 text-xs rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {f}
              </span>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default ThreatAnalysisCard;
