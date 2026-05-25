const crypto = require('crypto');
const axios = require('axios');
const { cacheGet, cacheSet } = require('../utils/redisClient');

const VOICE_ID = process.env.ELEVENLABS_VOICE_ID || 'mg9npuuaf8WJphS6E0Rt';
const MODEL_ID = 'eleven_multilingual_v2';
const TTS_CACHE_TTL = 60 * 60 * 24 * 7;

const cacheKey = (text) =>
  `tts:el:${crypto.createHash('sha256').update(`${VOICE_ID}:${text}`).digest('hex')}`;

const synthesizeSpeech = async (text) => {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error('ElevenLabs API key not configured');
    err.code = 'ELEVENLABS_UNAVAILABLE';
    throw err;
  }

  const trimmed = String(text || '').trim().slice(0, 4000);
  if (!trimmed) {
    const err = new Error('Text required');
    err.code = 'INVALID_TEXT';
    throw err;
  }

  const key = cacheKey(trimmed);
  const cached = await cacheGet(key);
  if (cached?.audio) {
    return Buffer.from(cached.audio, 'base64');
  }

  const response = await axios.post(
    `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`,
    {
      text: trimmed,
      model_id: MODEL_ID,
      voice_settings: {
        stability: 0.42,
        similarity_boost: 0.82,
        style: 0.35,
        use_speaker_boost: true,
      },
    },
    {
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      responseType: 'arraybuffer',
      timeout: 60000,
    }
  );

  const buffer = Buffer.from(response.data);
  await cacheSet(key, { audio: buffer.toString('base64') }, TTS_CACHE_TTL);
  return buffer;
};

module.exports = { synthesizeSpeech, VOICE_ID };
