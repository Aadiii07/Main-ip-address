const { synthesizeSpeech } = require('../services/elevenlabs.service');
const { fail } = require('../utils/apiResponse');

const speak = async (req, res) => {
  try {
    const text = req.body?.text;
    if (!text || !String(text).trim()) {
      return fail(res, 'Text required', 400);
    }

    const audio = await synthesizeSpeech(text);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'private, max-age=604800');
    return res.send(audio);
  } catch (error) {
    if (error.code === 'ELEVENLABS_UNAVAILABLE') {
      return fail(res, 'Text-to-speech unavailable', 503, { code: 'TTS_UNAVAILABLE' });
    }
    console.error('[TTS]', error.message);
    return fail(res, 'Failed to generate speech', 500);
  }
};

module.exports = { speak };
