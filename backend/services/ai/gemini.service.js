const { GoogleGenAI } = require('@google/genai');

const GEMINI_MODELS = [
  'gemini-2.0-flash-001',
  'gemini-2.0-flash-lite-001',
  'gemini-2.5-flash',
];

const SYSTEM_CHAT = `You are a professional Network Assistant for IP Address - Intelligence.`;
const SYSTEM_SUMMARY = `Respond with ONLY valid JSON: summary, ispExplanation, threatAssessment, recommendations (array of 3 strings).`;

let client = null;

const getClient = () => {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  if (!client) client = new GoogleGenAI({ apiKey: key });
  return client;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const generateContent = async (model, contents, systemInstruction, temperature = 0.7) => {
  const ai = getClient();
  if (!ai) return null;
  const response = await ai.models.generateContent({
    model,
    contents,
    config: { systemInstruction, temperature },
  });
  return response?.text?.trim() || null;
};

const sanitizeHistory = (history = []) =>
  history
    .filter((m) => m?.text?.trim() && (m.role === 'user' || m.role === 'model'))
    .filter((m) => !m.text.includes("Hello! I'm your Network Assistant"))
    .slice(-10)
    .map((m) => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: m.text.trim() }],
    }));

/** Fallback chat when Groq unavailable */
const generateChat = async (message, history = [], contextData = null, options = {}) => {
  const ai = getClient();
  if (!ai) return { text: null, available: false, error: 'GEMINI_API_KEY missing' };

  const contents = [...sanitizeHistory(history)];
  let userText = message.trim();
  if (contextData) userText += `\n\nContext: ${JSON.stringify(contextData).slice(0, 6000)}`;
  contents.push({ role: 'user', parts: [{ text: userText }] });

  const models = options.model ? [options.model, ...GEMINI_MODELS] : GEMINI_MODELS;
  for (let i = 0; i < models.length; i++) {
    try {
      const text = await generateContent(models[i], contents, SYSTEM_CHAT, 0.7);
      if (text) {
        return { text, available: true, provider: 'gemini', model: models[i], fallback: true };
      }
    } catch (err) {
      console.error(`[Gemini chat fallback] ${models[i]}:`, err.message);
      if (i < models.length - 1) await sleep(800);
    }
  }
  return { text: null, available: false, error: 'Gemini chat failed' };
};

/** Primary path for AI summaries (cached via Redis in ai.controller) */
const generateSummary = async (intel, options = {}) => {
  const ai = getClient();
  if (!ai || !intel) {
    return buildSummaryFallback(intel, 'GEMINI_API_KEY not set');
  }

  const prompt = `${SYSTEM_SUMMARY}\n\nData: ${JSON.stringify(intel)}`;
  const models = options.model ? [options.model, ...GEMINI_MODELS] : GEMINI_MODELS;

  for (const model of models) {
    try {
      const text = await generateContent(
        model,
        [{ role: 'user', parts: [{ text: prompt }] }],
        SYSTEM_SUMMARY,
        0.5
      );
      if (text) {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : { summary: text };
        return { ...parsed, available: true, provider: 'gemini', model };
      }
    } catch (err) {
      console.error(`[Gemini summary] ${model}:`, err.message);
    }
  }
  return buildSummaryFallback(intel, 'Gemini summary failed');
};

const buildSummaryFallback = (intel, reason) => ({
  summary: `IP ${intel?.ip || 'unknown'} — ${intel?.location?.city || 'unknown'}, ${intel?.location?.countryCode || ''}. ${reason}. Risk: ${intel?.riskLevel || 'Unknown'}.`,
  ispExplanation: intel?.network?.isp ? `ISP: ${intel.network.isp}.` : 'ISP unknown.',
  threatAssessment: `Score ${intel?.riskScore ?? 0}/100 (${intel?.riskLevel || 'Unknown'}).`,
  recommendations: ['Monitor this IP.', 'Enable firewall logging.', 'Re-scan later.'],
  available: false,
  provider: 'fallback',
});

const getStatus = () => ({
  configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  models: GEMINI_MODELS,
  role: 'summary_and_chat_fallback',
});

module.exports = { generateChat, generateSummary, getStatus, buildSummaryFallback };
