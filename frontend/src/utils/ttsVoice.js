import api from '../services/api';

const FALLBACK_VOICES = ['Microsoft Aria Online (Natural)', 'Microsoft Jenny Online (Natural)'];
const audioCache = new Map();

let currentAudio = null;
let currentUrl = null;
let speakingSession = 0;

const synth = () => (typeof window !== 'undefined' ? window.speechSynthesis : null);

const hashText = (text) => {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h << 5) - h + text.charCodeAt(i);
  return `tts_${h}`;
};

const pickFallbackVoice = () => {
  const voices = synth()?.getVoices?.() || [];
  for (const name of FALLBACK_VOICES) {
    const hit = voices.find((v) => v.name.includes(name.split(' ')[1]) && v.name.includes('Microsoft'));
    if (hit) return hit;
  }
  return voices.find((v) => /aria|jenny/i.test(v.name) && /microsoft/i.test(v.name)) || null;
};

const releaseAudio = () => {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = '';
    currentAudio = null;
  }
  if (currentUrl) {
    URL.revokeObjectURL(currentUrl);
    currentUrl = null;
  }
};

export const stopSoftSpeech = () => {
  speakingSession += 1;
  releaseAudio();
  synth()?.cancel();
};

const playBlob = (blob, session, { onStart, onEnd, onError }) => {
  releaseAudio();
  if (session !== speakingSession) return;

  const url = URL.createObjectURL(blob);
  currentUrl = url;
  const audio = new Audio(url);
  currentAudio = audio;

  audio.onplay = () => onStart?.();
  audio.onended = () => {
    if (session !== speakingSession) return;
    releaseAudio();
    onEnd?.();
  };
  audio.onerror = () => {
    if (session !== speakingSession) return;
    onError?.();
    onEnd?.();
  };

  audio.play().catch(() => {
    onError?.();
    onEnd?.();
  });
};

const fetchElevenLabsAudio = async (text) => {
  const key = hashText(text);
  if (audioCache.has(key)) return audioCache.get(key);

  const response = await api.post('/ai/tts', { text }, { responseType: 'blob' });
  const blob = response.data;
  audioCache.set(key, blob);
  return blob;
};

const speakWithFallback = (text, session, callbacks) => {
  const s = synth();
  if (!s || !text?.trim()) {
    callbacks.onError?.();
    callbacks.onEnd?.();
    return;
  }

  s.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = pickFallbackVoice();
  if (voice) utterance.voice = voice;
  utterance.rate = 0.92;
  utterance.pitch = 1.05;

  utterance.onstart = () => {
    if (session === speakingSession) callbacks.onStart?.();
  };
  utterance.onend = () => {
    if (session === speakingSession) callbacks.onEnd?.();
  };
  utterance.onerror = () => {
    if (session === speakingSession) {
      callbacks.onError?.();
      callbacks.onEnd?.();
    }
  };

  s.speak(utterance);
};

export const speakSoft = async (text, { onStart, onEnd, onError } = {}) => {
  if (!text?.trim()) return;

  stopSoftSpeech();
  const session = speakingSession;

  // Mobile Audio Unlock Hack
  // We must trigger audio playback synchronously during the click event
  // to get permission to play audio later (after the async API call).
  const audio = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA');
  audio.play().catch(() => {});
  currentAudio = audio;

  try {
    const blob = await fetchElevenLabsAudio(text);
    if (session !== speakingSession) return;
    
    // Reuse the unlocked Audio element instead of creating a new one
    const url = URL.createObjectURL(blob);
    currentUrl = url;
    
    currentAudio.src = url;
    currentAudio.onplay = () => onStart?.();
    currentAudio.onended = () => {
      if (session !== speakingSession) return;
      releaseAudio();
      onEnd?.();
    };
    currentAudio.onerror = () => {
      if (session !== speakingSession) return;
      onError?.();
      onEnd?.();
    };

    currentAudio.play().catch(() => {
      onError?.();
      onEnd?.();
    });
  } catch {
    if (session !== speakingSession) return;
    speakWithFallback(text, session, { onStart, onEnd, onError });
  }
};

export const pauseSoftSpeech = () => {
  if (currentAudio && !currentAudio.paused) {
    currentAudio.pause();
    return true;
  }
  if (synth()?.speaking && !synth().paused) {
    synth().pause();
    return true;
  }
  return false;
};

export const resumeSoftSpeech = () => {
  if (currentAudio?.paused) {
    currentAudio.play().catch(() => {});
    return true;
  }
  if (synth()?.paused) {
    synth().resume();
    return true;
  }
  return false;
};

export const isSoftSpeechPaused = () =>
  Boolean(currentAudio?.paused) || Boolean(synth()?.paused);

export const initTtsVoices = () => {
  synth()?.getVoices();
};
