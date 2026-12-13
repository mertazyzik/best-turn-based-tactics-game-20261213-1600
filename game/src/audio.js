// Synthesised WebAudio only — no audio files. M mutes.
let ctx = null, muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.16, slide = 0, delay = 0) {
  if (muted) return; const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.12, freq = 900, delay = 0) {
  if (muted) return; const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = c.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination); src.start(t);
}
export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.10); },
  move() { noise(0.12, 0.05, 500); },
  step() { noise(0.05, 0.035, 380); },
  sword() { noise(0.16, 0.16, 2400); tone(190, 0.12, 'sawtooth', 0.06, -110); },
  bow() { tone(880, 0.14, 'triangle', 0.10, -520); noise(0.08, 0.06, 1800); },
  magic() { tone(320, 0.34, 'sine', 0.14, 640); tone(960, 0.28, 'triangle', 0.07, 480, 0.05); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.10, 0, i * 0.09)); },
  hit() { noise(0.14, 0.18, 700); tone(120, 0.16, 'square', 0.07, -50); },
  crit() { noise(0.22, 0.22, 1200); tone(1400, 0.2, 'triangle', 0.12, -900); },
  miss() { noise(0.14, 0.07, 2600); },
  die() { tone(300, 0.5, 'sawtooth', 0.09, -240); noise(0.4, 0.08, 300); },
  level() { [440, 554, 659, 880].forEach((f, i) => tone(f, 0.24, 'triangle', 0.11, 0, i * 0.1)); },
  turn() { tone(392, 0.16, 'triangle', 0.10); tone(587, 0.2, 'triangle', 0.10, 0, 0.12); },
  enemy() { tone(196, 0.22, 'sawtooth', 0.07); tone(147, 0.28, 'sawtooth', 0.07, 0, 0.14); },
  win() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, 0, i * 0.16)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.42, 'triangle', 0.11, 0, i * 0.22)); },
  wait() { tone(440, 0.09, 'sine', 0.07); },
};
