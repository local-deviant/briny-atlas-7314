// Tiny WebAudio synth: no audio files, every sound is an oscillator blip.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  card: () => tone(520, 0.09, 'triangle', 0.06, 240),
  hit: () => { tone(160, 0.16, 'sawtooth', 0.09, -90); tone(90, 0.2, 'square', 0.05, -40); },
  block: () => tone(300, 0.12, 'triangle', 0.07, -60),
  hurt: () => tone(220, 0.22, 'sawtooth', 0.08, -140),
  gold: () => { tone(880, 0.09, 'sine', 0.06); tone(1320, 0.14, 'sine', 0.06, 0, 0.07); },
  heal: () => { tone(523, 0.16, 'sine', 0.06); tone(784, 0.22, 'sine', 0.06, 0, 0.1); },
  turn: () => tone(392, 0.12, 'triangle', 0.05, 120),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.07, 0, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'sine', 0.07, 0, i * 0.16)),
  click: () => tone(660, 0.05, 'triangle', 0.04),
};
