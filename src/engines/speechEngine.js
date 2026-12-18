/**
 * Đọc đề tùy chọn bằng Web Speech API (vi-VN).
 * KHÔNG tự động đọc — chỉ phát âm khi Na bấm vào biểu tượng loa.
 */

let enabled = true;
let cachedVoices = [];

function refreshVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const list = window.speechSynthesis.getVoices() || [];
  if (list.length > 0) cachedVoices = list;
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.onvoiceschanged = refreshVoices;
}

export function setSpeechEnabled(v) {
  enabled = Boolean(v);
  if (!enabled) stopSpeaking();
}

export function stopSpeaking() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Bỏ qua
  }
}

export function getViVoiceAvailable() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  return refreshVoices().some((v) => v.lang && v.lang.toLowerCase().startsWith('vi'));
}

export function speakVietnamese(text) {
  if (!enabled || !text) return false;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (!clean) return false;

  const voices = refreshVoices();
  const viVoice =
    voices.find((v) => v.lang?.toLowerCase() === 'vi-vn') ||
    voices.find((v) => v.lang?.toLowerCase().startsWith('vi')) ||
    null;

  if (!viVoice && voices.length > 0) {
    // Không ép giọng tiếng Anh đọc chữ tiếng Việt
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = viVoice?.lang || 'vi-VN';
    if (viVoice) utter.voice = viVoice;
    utter.rate = 0.94;
    utter.pitch = 1.02;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}
