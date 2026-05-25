import { motion } from 'framer-motion';
import { Globe, Calendar, Server } from 'lucide-react';

const InfoItem = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-4 p-4 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
    <div className="p-2 bg-brand/10 dark:bg-brand/20 rounded-lg text-brand-DEFAULT dark:text-brand-light mt-1">
      <Icon size={20} />
    </div>
    <div>
      <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">{label}</p>
      <p className="text-base font-semibold text-slate-800 dark:text-slate-100 mt-1 break-all">
        {value || 'N/A'}
      </p>
    </div>
  </div>
);

const DomainIntelCard = ({ whois, dns }) => {
  if (!whois && !dns) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut', delay: 0.12 }}
      className="glass w-full rounded-2xl p-6 md:p-8"
    >
      <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-700/50 pb-6 mb-6">
        <Globe className="text-brand-DEFAULT dark:text-brand-light" size={24} />
        <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">WHOIS & DNS</h3>
      </div>

      {whois && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          <InfoItem icon={Globe} label="Registrar" value={whois.registrar} />
          <InfoItem icon={Calendar} label="Created" value={String(whois.createdDate || '')} />
          <InfoItem icon={Calendar} label="Expires" value={String(whois.expirationDate || '')} />
          <InfoItem icon={Calendar} label="Domain Age (days)" value={whois.domainAgeDays} />
          <InfoItem icon={Server} label="Name Servers" value={(whois.nameServers || []).slice(0, 3).join(', ')} />
        </div>
      )}

      {dns?.records && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-700/50">
          {['A', 'AAAA', 'MX', 'TXT', 'NS', 'CNAME'].map((type) => {
            const rec = dns.records[type];
            if (!rec?.length) return null;
            const val = Array.isArray(rec)
              ? rec.map((r) => (typeof r === 'object' ? r.exchange || JSON.stringify(r) : r)).join(', ')
              : String(rec);
            return <InfoItem key={type} icon={Server} label={`DNS ${type}`} value={val} />;
          })}
        </div>
      )}
    </motion.div>
  );
};

export default DomainIntelCard;
