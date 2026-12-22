// audio.js — every sound in the lighthouse is synthesized with WebAudio:
// rain on the glass, a struck match, the winch creak, Morse clicks, the
// fog bell answering, and the stair door finally giving way. No files.

let ctx = null;
let rainNodes = null;
let enabled = true;

export function setSoundEnabled(on) {
  enabled = on;
  if (!on) stopRain();
}

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone({ freq = 440, to = null, type = "sine", dur = 0.18, gain = 0.12, delay = 0 }) {
  if (!enabled) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.25, gain = 0.1, low = 400, high = 2400, delay = 0 }) {
  if (!enabled) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = (low + high) / 2;
  filter.Q.value = 0.7;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export function startRain() {
  if (!enabled || rainNodes) return;
  const ac = audio();
  if (!ac) return;
  const len = ac.sampleRate * 2;
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.03 * white) / 1.03;      // soften into a wash
    data[i] = last * 3.2;
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  const amp = ac.createGain();
  amp.gain.value = 0.045;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
  rainNodes = { src, amp };
}

export function stopRain() {
  if (!rainNodes) return;
  try { rainNodes.src.stop(); } catch { /* already stopped */ }
  rainNodes = null;
}

export const sfx = {
  click:   () => tone({ freq: 720, to: 520, type: "triangle", dur: 0.07, gain: 0.05 }),
  pickup:  () => { tone({ freq: 660, dur: 0.1, gain: 0.08 }); tone({ freq: 990, dur: 0.16, gain: 0.08, delay: 0.08 }); },
  match:   () => { noiseBurst({ dur: 0.3, gain: 0.16, low: 1200, high: 5200 }); tone({ freq: 180, to: 90, dur: 0.4, gain: 0.05, delay: 0.12 }); },
  page:    () => noiseBurst({ dur: 0.22, gain: 0.07, low: 700, high: 3000 }),
  creak:   () => tone({ freq: 140, to: 260, type: "sawtooth", dur: 0.5, gain: 0.035 }),
  clunk:   () => { tone({ freq: 110, to: 55, dur: 0.28, gain: 0.16 }); noiseBurst({ dur: 0.12, gain: 0.08, low: 200, high: 900 }); },
  keypad:  () => tone({ freq: 1180, type: "square", dur: 0.06, gain: 0.03 }),
  wrong:   () => { tone({ freq: 220, type: "square", dur: 0.16, gain: 0.06 }); tone({ freq: 185, type: "square", dur: 0.22, gain: 0.06, delay: 0.14 }); },
  unlock:  () => { tone({ freq: 520, dur: 0.09, gain: 0.09 }); tone({ freq: 780, dur: 0.12, gain: 0.09, delay: 0.09 }); sfx.clunk(); },
  dot:     () => tone({ freq: 880, type: "sine", dur: 0.11, gain: 0.11 }),
  dash:    () => tone({ freq: 880, type: "sine", dur: 0.34, gain: 0.11 }),
  bell:    () => {
    for (const delay of [0, 0.85, 1.7]) {
      tone({ freq: 196, dur: 1.5, gain: 0.16, delay });
      tone({ freq: 294, dur: 1.1, gain: 0.07, delay });
      tone({ freq: 523, dur: 0.6, gain: 0.035, delay });
    }
  },
  beam:    () => { tone({ freq: 392, dur: 0.5, gain: 0.07 }); tone({ freq: 587, dur: 0.7, gain: 0.07, delay: 0.16 }); tone({ freq: 784, dur: 1.0, gain: 0.07, delay: 0.32 }); },
  door:    () => { sfx.creak(); noiseBurst({ dur: 0.7, gain: 0.1, low: 300, high: 1600, delay: 0.2 }); sfx.bell(); },
  win:     () => [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, dur: 0.55, gain: 0.1, delay: i * 0.17 })),
  lose:    () => [392, 330, 262, 196].forEach((f, i) => tone({ freq: f, type: "triangle", dur: 0.6, gain: 0.1, delay: i * 0.22 })),
};
