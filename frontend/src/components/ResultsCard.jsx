import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Globe, Clock, Building, ShieldAlert, Navigation } from 'lucide-react';

const ResultsCard = ({ data }) => {
  if (!data) return null;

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

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="glass w-full rounded-2xl p-6 md:p-8"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-200 dark:border-slate-700/50 pb-6 mb-6">
        <div>
          <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-brand to-purple-500">
            {data.ip || data.domain}
          </h2>
          {data.domain && data.primaryIp && (
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Resolved IP: <span className="font-semibold text-slate-700 dark:text-slate-200">{data.primaryIp}</span>
            </p>
          )}
        </div>
        <div className="mt-4 md:mt-0 px-4 py-2 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-full text-xs font-medium flex items-center gap-2">
          <ShieldAlert size={14} />
          Location is approximate
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.location && (
          <>
            <InfoItem 
              icon={MapPin} 
              label="Location" 
              value={`${data.location.city}, ${data.location.region}, ${data.location.countryCode}`} 
            />
            <InfoItem 
              icon={Globe} 
              label="Postal Code" 
              value={data.location.postalCode} 
            />
            <InfoItem 
              icon={Clock} 
              label="Timezone" 
              value={data.location.timezone} 
            />
            <InfoItem 
              icon={Navigation} 
              label="Coordinates" 
              value={`${data.location.lat}, ${data.location.lng}`} 
            />
          </>
        )}
        
        {data.network && (
          <>
            <InfoItem 
              icon={Building} 
              label="ISP" 
              value={data.network.isp} 
            />
            <InfoItem 
              icon={Building} 
              label="Organization / ASN" 
              value={`${data.network.organization} ${data.network.asn ? `(${data.network.asn})` : ''}`} 
            />
          </>
        )}

        {data.reverseHostnames && data.reverseHostnames.length > 0 && (
          <InfoItem 
            icon={Globe} 
            label="Reverse DNS" 
            value={data.reverseHostnames.join(', ')} 
          />
        )}
      </div>
    </motion.div>
  );
};

export default ResultsCard;
