/**
 * Âm thanh phản hồi dịu nhẹ bằng Web Audio API (100% offline, không dùng file mp3).
 */

let ctx = null;
let enabled = true;

function getCtx() {
  if (typeof window === 'undefined') return null;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  if (!ctx) ctx = new AudioCtor();
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function setSoundEnabled(v) {
  enabled = Boolean(v);
}

function tone(freq, { delay = 0, duration = 0.14, gainVal = 0.1, type = 'sine' } = {}) {
  if (!enabled) return;
  const ac = getCtx();
  if (!ac) return;
  try {
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Bỏ qua nếu chưa có tương tác đầu tiên
  }
}

export function playTap() {
  tone(470, { duration: 0.055, gainVal: 0.065, type: 'triangle' });
}

export function playCorrect() {
  tone(523.25, { delay: 0, duration: 0.14, gainVal: 0.1, type: 'sine' });
  tone(659.25, { delay: 0.085, duration: 0.17, gainVal: 0.1, type: 'sine' });
  tone(783.99, { delay: 0.17, duration: 0.24, gainVal: 0.09, type: 'triangle' });
}

export function playTryAgain() {
  tone(315, { delay: 0, duration: 0.12, gainVal: 0.075, type: 'triangle' });
  tone(270, { delay: 0.1, duration: 0.15, gainVal: 0.065, type: 'triangle' });
}

export function playCelebration() {
  [523.25, 587.33, 659.25, 783.99, 1046.5].forEach((n, i) => {
    tone(n, {
      delay: i * 0.075,
      duration: i === 4 ? 0.34 : 0.15,
      gainVal: 0.095,
      type: i === 4 ? 'triangle' : 'sine',
    });
  });
}
