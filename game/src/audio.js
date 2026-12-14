// audio.js — every sound is synthesised; no audio files ship.
// A cast whoosh, a plip, a bite chime, reel clicks and a landed thump.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (muted || typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensure(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, filterFreq, gain = 0.1, delay = 0) {
  const ac = ensure(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buffer;
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = filterFreq;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cast()   { noise(0.35, 1400, 0.08); },
  plip()   { tone(620, 0.16, 'sine', 0.14, 210); noise(0.12, 900, 0.05); },
  nibble() { tone(880, 0.07, 'triangle', 0.06); },
  bite()   { tone(1180, 0.14, 'triangle', 0.16); tone(1560, 0.2, 'triangle', 0.14, null, 0.09); },
  hook()   { noise(0.18, 700, 0.16); tone(300, 0.2, 'sawtooth', 0.05, 520); },
  click()  { tone(1900, 0.03, 'square', 0.025); },
  splash() { noise(0.4, 600, 0.14); },
  snap()   { tone(1400, 0.12, 'sawtooth', 0.12, 180); },
  caught() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.13, null, i * 0.09)); },
  coin()   { tone(1568, 0.12, 'square', 0.06); tone(2093, 0.22, 'square', 0.06, null, 0.08); },
  deny()   { tone(220, 0.18, 'triangle', 0.1, 170); },
};
