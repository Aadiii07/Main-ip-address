const providerManager = require('./ai');
const groq = require('./ai/groq.service');
const gemini = require('./ai/gemini.service');

/** Chat: Groq primary → Gemini fallback (see providerManager.js) */
const generateChatResponse = (message, history, contextData, options = {}) =>
  providerManager.generateChatResponse(message, history, contextData, options);

/** Summaries: Gemini only (cached in ip.controller) */
const generateThreatSummary = (intel, options = {}) =>
  providerManager.generateThreatSummary(intel, options);

const listAvailableModels = () => ({
  providers: [
    {
      id: 'groq',
      name: 'Groq (Primary Chat)',
      available: Boolean(process.env.GROQ_API_KEY?.trim()),
      models: groq.GROQ_MODELS,
      role: 'chat_primary',
    },
    {
      id: 'gemini',
      name: 'Google Gemini',
      available: Boolean(process.env.GEMINI_API_KEY),
      models: gemini.getStatus().models,
      role: 'summary_and_chat_fallback',
    },
  ],
  defaultProvider: process.env.GROQ_API_KEY?.trim() ? 'groq' : 'gemini',
  health: providerManager.getProviderHealth(),
});

module.exports = {
  generateThreatSummary,
  generateChatResponse,
  listAvailableModels,
};
