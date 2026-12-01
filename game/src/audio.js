// Tiny synthesized sounds via WebAudio — no audio files needed.
let ctx = null;

function ac() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freq, dur, type, vol, when = 0) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + when;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(vol || 0.12, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function sfx(name, muted) {
  if (muted) return;
  try {
    if (name === 'plant') { blip(320, 0.12, 'triangle', 0.12); blip(480, 0.1, 'triangle', 0.08, 0.07); }
    else if (name === 'water') { blip(900, 0.08, 'sine', 0.06); blip(700, 0.08, 'sine', 0.06, 0.06); blip(520, 0.1, 'sine', 0.06, 0.12); }
    else if (name === 'harvest') { blip(523, 0.1, 'triangle', 0.12); blip(659, 0.1, 'triangle', 0.12, 0.08); blip(784, 0.16, 'triangle', 0.12, 0.16); }
    else if (name === 'coin') { blip(988, 0.09, 'square', 0.05); blip(1319, 0.18, 'square', 0.05, 0.08); }
    else if (name === 'buy') { blip(440, 0.08, 'triangle', 0.1); blip(587, 0.12, 'triangle', 0.1, 0.07); }
    else if (name === 'day') { blip(392, 0.1, 'sine', 0.08); blip(523, 0.14, 'sine', 0.08, 0.09); }
    else if (name === 'error') { blip(160, 0.15, 'sawtooth', 0.06); }
    else if (name === 'quest') { blip(523, 0.1, 'triangle', 0.12); blip(659, 0.1, 'triangle', 0.12, 0.1); blip(784, 0.1, 'triangle', 0.12, 0.2); blip(1047, 0.22, 'triangle', 0.12, 0.3); }
  } catch {
    // audio is decoration; never break the game
  }
}
