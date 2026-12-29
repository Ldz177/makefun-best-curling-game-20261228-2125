// WebAudio-synthesised sound: sliding granite, stone clacks, brush swish.
// No external files. Created lazily on first user gesture.
let ctx = null, master = null, slideGain = null, sweepGain = null;

function noiseBuffer() {
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { // pinkish noise
    const w = Math.random() * 2 - 1;
    last = last * 0.72 + w * 0.28;
    d[i] = last * 1.6;
  }
  return buf;
}

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { return; }
  master = ctx.createGain(); master.gain.value = 0.55;
  master.connect(ctx.destination);
  const buf = noiseBuffer();
  const mkLoop = (freq, q, type) => {
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(master); src.start();
    return g;
  };
  slideGain = mkLoop(420, 0.6, 'lowpass');   // granite rumble on pebble
  sweepGain = mkLoop(2600, 0.8, 'bandpass'); // brush swish
}

export function setSlide(level) { // 0..1 from stone speed
  if (!ctx || !slideGain) return;
  slideGain.gain.setTargetAtTime(Math.min(0.5, level * 0.5), ctx.currentTime, 0.08);
}
export function setSweep(level) {
  if (!ctx || !sweepGain) return;
  sweepGain.gain.setTargetAtTime(Math.min(0.4, level * 0.4), ctx.currentTime, 0.05);
}

export function clack(impact) { // granite-on-granite
  if (!ctx) return;
  const t = ctx.currentTime;
  const vol = Math.min(0.9, 0.15 + impact / 420);
  for (const [freq, decay, gain] of [[1900, 0.05, 0.5], [3100, 0.03, 0.3], [820, 0.09, 0.35]]) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol * gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay * 3);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + decay * 3 + 0.02);
  }
}

export function chime(good) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const notes = good ? [660, 880, 1320] : [440, 349];
  notes.forEach((f, i) => {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t + i * 0.11);
    g.gain.exponentialRampToValueAtTime(0.22, t + i * 0.11 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.11 + 0.5);
    o.connect(g); g.connect(master); o.start(t + i * 0.11); o.stop(t + i * 0.11 + 0.55);
  });
}

export function release() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(240, t);
  o.frequency.exponentialRampToValueAtTime(120, t + 0.18);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.12, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.22);
}
