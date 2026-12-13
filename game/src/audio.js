// audio.js — Emberline Tactics: all sound, synthesized with WebAudio.
// One clear job: tiny oscillator blips for moves, hits, misses and victories.
// No audio files, no network — every sound is built at run time.

let ctx = null;

function audioCtx() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function blip(freq, dur, type, gain, when = 0) {
  const ac = audioCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime + when);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(ac.currentTime + when);
  osc.stop(ac.currentTime + when + dur + 0.02);
}

export const sfx = {
  select() { blip(660, 0.07, "sine", 0.08); },
  turn() { blip(523, 0.1, "triangle", 0.09); blip(784, 0.12, "triangle", 0.09, 0.09); },
  move() { blip(440, 0.08, "triangle", 0.1); blip(560, 0.08, "triangle", 0.08, 0.07); },
  hit() { blip(180, 0.15, "square", 0.12); blip(120, 0.2, "sawtooth", 0.08, 0.05); },
  miss() { blip(320, 0.12, "sine", 0.07); blip(240, 0.16, "sine", 0.06, 0.1); },
  ability() { blip(520, 0.1, "sine", 0.1); blip(780, 0.12, "sine", 0.1, 0.08); blip(1040, 0.18, "sine", 0.09, 0.16); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.25, "triangle", 0.12, i * 0.14)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => blip(f, 0.3, "triangle", 0.1, i * 0.16)); },
};
