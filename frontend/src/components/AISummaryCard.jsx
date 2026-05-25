import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, VolumeX, Pause, Play } from 'lucide-react';
import { toast } from 'sonner';
import { fetchAiSummary } from '../services/api';
import {
  speakSoft,
  stopSoftSpeech,
  pauseSoftSpeech,
  resumeSoftSpeech,
  isSoftSpeechPaused,
} from '../utils/ttsVoice';

const AISummaryCard = ({ data }) => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const speechActiveRef = useRef(false);

  useEffect(() => {
    if (!data?.ip) return;

    let cancelled = false;

    const load = async () => {
      if (data.ai?.summary) {
        setSummary(data.ai);
        setError(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const aiData = await fetchAiSummary(data.ip, data);
        if (!cancelled) {
          setSummary(aiData);
          if (!aiData?.available && aiData?.summary) {
            setError('Using rule-based summary (AI key not configured or unavailable)');
          }
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err.message || 'Failed to load AI summary';
          setError(msg);
          toast.error(msg);
          setSummary({
            summary: `Automated analysis for ${data.ip}: ${data.riskLevel || 'Unknown'} risk in ${data.location?.city || 'unknown location'}.`,
            ispExplanation: data.network?.isp
              ? `Network operator: ${data.network.isp}.`
              : 'ISP data unavailable.',
            threatAssessment: `Threat score ${data.riskScore ?? 0}/100.`,
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [data]);

  const fullText = summary?.summary || '';

  const stopSpeech = () => {
    speechActiveRef.current = false;
    stopSoftSpeech();
    setSpeaking(false);
    setPaused(false);
  };

  const toggleSpeech = async () => {
    if (!fullText) return;

    if (speaking && !paused) {
      if (pauseSoftSpeech()) {
        setPaused(true);
      }
      return;
    }

    if (speaking && paused) {
      if (resumeSoftSpeech()) {
        setPaused(false);
      }
      return;
    }

    stopSpeech();
    speechActiveRef.current = true;
    await speakSoft(fullText, {
      onStart: () => {
        setSpeaking(true);
        setPaused(false);
      },
      onEnd: () => {
        if (!speechActiveRef.current) return;
        speechActiveRef.current = false;
        setSpeaking(false);
        setPaused(false);
      },
      onError: stopSpeech,
    });
    if (speechActiveRef.current && isSoftSpeechPaused()) {
      setPaused(true);
    }
  };

  useEffect(() => () => stopSpeech(), []);

  if (!data) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut', delay: 0.2 }}
      className="glass w-full rounded-2xl p-6 md:p-8"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-200 dark:border-slate-700/50 pb-6 mb-6 gap-4">
        <div className="flex items-center gap-3">
          <Sparkles className="text-brand-DEFAULT dark:text-brand-light" size={24} />
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">AI Security Summary</h3>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={toggleSpeech}
            disabled={loading || !fullText}
            className="btn-primary py-2 px-4 text-sm disabled:opacity-50"
          >
            {speaking && !paused ? <Pause size={16} /> : <Play size={16} />}
            {speaking && !paused ? 'Pause' : speaking && paused ? 'Resume' : 'Listen'}
          </button>
          {speaking && (
            <button type="button" onClick={stopSpeech} className="btn-icon py-2 px-3" aria-label="Stop">
              <VolumeX size={16} />
            </button>
          )}
        </div>
      </div>

      {loading && (
        <p className="text-slate-500 dark:text-slate-400 animate-pulse">Generating AI threat analysis...</p>
      )}

      {!loading && error && (
        <p className="text-amber-600 dark:text-amber-400 text-sm mb-3">{error}</p>
      )}

      {!loading && summary && (
        <div className="space-y-4 text-slate-700 dark:text-slate-200">
          {summary.summary && <p className="leading-relaxed">{summary.summary}</p>}
          {summary.ispExplanation && (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              <strong>ISP:</strong> {summary.ispExplanation}
            </p>
          )}
          {summary.threatAssessment && (
            <p className="text-sm">
              <strong>Assessment:</strong> {summary.threatAssessment}
            </p>
          )}
        </div>
      )}
    </motion.div>
  );
};

export default AISummaryCard;
