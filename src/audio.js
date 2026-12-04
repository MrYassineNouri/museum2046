// Tiny synthesized sound engine — no audio files needed.
// Everything is generated with the Web Audio API and starts only after a user gesture.

let ctx = null;
let master = null;
let ambient = null;
let muted = false;
const listeners = new Set();

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  return ctx;
}

function noiseBuffer(seconds = 2) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

export const sound = {
  get muted() {
    return muted;
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  unlock() {
    const c = ensure();
    if (c && c.state === 'suspended') c.resume();
  },
  setMuted(value) {
    muted = value;
    if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.55, ctx.currentTime, 0.15);
    listeners.forEach(fn => fn(muted));
  },
  toggle() {
    this.unlock();
    this.setMuted(!muted);
  },

  /** Soft evolving pad. `root` sets the mood of each room. */
  ambient(root = 110) {
    const c = ensure();
    if (!c) return;
    this.stopAmbient();
    const out = c.createGain();
    out.gain.value = 0;
    out.gain.linearRampToValueAtTime(0.16, c.currentTime + 3);
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.6;
    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 420;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();
    const oscs = [1, 1.5, 2, 2.997, 4.01].map((ratio, i) => {
      const o = c.createOscillator();
      o.type = i % 2 ? 'triangle' : 'sine';
      o.frequency.value = root * ratio;
      o.detune.value = (i - 2) * 6;
      const g = c.createGain();
      g.gain.value = 0.22 / (i + 1);
      o.connect(g).connect(filter);
      o.start();
      return o;
    });
    filter.connect(out).connect(master);
    ambient = { out, oscs, lfo };
  },
  stopAmbient() {
    if (!ambient || !ctx) return;
    const { out, oscs, lfo } = ambient;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    setTimeout(() => {
      oscs.forEach(o => o.stop());
      lfo.stop();
      out.disconnect();
    }, 2200);
    ambient = null;
  },

  /** Rising whoosh used when a portal opens. */
  whoosh(duration = 1.8) {
    const c = ensure();
    if (!c) return;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(duration + 0.2);
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(180, c.currentTime);
    bp.frequency.exponentialRampToValueAtTime(5200, c.currentTime + duration);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.9, c.currentTime + duration * 0.75);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + duration + 0.15);
    src.connect(bp).connect(g).connect(master);
    src.start();
    // a sub swell underneath
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(48, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(140, c.currentTime + duration);
    const og = c.createGain();
    og.gain.setValueAtTime(0.0001, c.currentTime);
    og.gain.exponentialRampToValueAtTime(0.5, c.currentTime + duration * 0.8);
    og.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + duration + 0.2);
    o.connect(og).connect(master);
    o.start();
    o.stop(c.currentTime + duration + 0.3);
  },

  /** Bright bell chime on arrival. */
  chime(base = 660) {
    const c = ensure();
    if (!c) return;
    [1, 1.5, 2.01].forEach((r, i) => {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = base * r;
      const g = c.createGain();
      const t = c.currentTime + i * 0.07;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18 / (i + 1), t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + 2.3);
    });
  },

  /** Clinking casino chips. */
  chips(n = 3) {
    const c = ensure();
    if (!c || muted) return;
    for (let i = 0; i < n; i++) {
      const t = c.currentTime + i * 0.055 + Math.random() * 0.02;
      const o = c.createOscillator();
      o.type = 'square';
      o.frequency.value = 2400 + Math.random() * 1600;
      const g = c.createGain();
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800;
      o.connect(hp).connect(g).connect(master);
      o.start(t);
      o.stop(t + 0.06);
    }
  },
  /** Card being dealt: a short filtered noise "flick". */
  card() {
    const c = ensure();
    if (!c || muted) return;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(0.12);
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3200;
    bp.Q.value = 0.8;
    const g = c.createGain();
    g.gain.setValueAtTime(0.25, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.1);
    src.connect(bp).connect(g).connect(master);
    src.start();
  },
  /** Fanfare for wins (major arpeggio). */
  win(big = false) {
    const c = ensure();
    if (!c || muted) return;
    const notes = big ? [523, 659, 784, 1047, 1319, 1568] : [523, 659, 784, 1047];
    notes.forEach((f, i) => {
      const t = c.currentTime + i * 0.09;
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.14, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + 0.55);
    });
  },
  lose() {
    const c = ensure();
    if (!c || muted) return;
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(320, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(110, c.currentTime + 0.45);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    const g = c.createGain();
    g.gain.setValueAtTime(0.08, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.5);
    o.connect(lp).connect(g).connect(master);
    o.start();
    o.stop(c.currentTime + 0.55);
  },
  /** Train horn for the Channel crossing. */
  horn() {
    const c = ensure();
    if (!c || muted) return;
    [233, 294, 349].forEach(f => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1200;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.05, c.currentTime + 0.08);
      g.gain.setValueAtTime(0.05, c.currentTime + 0.9);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 1.2);
      o.connect(lp).connect(g).connect(master);
      o.start();
      o.stop(c.currentTime + 1.25);
    });
  },

  /** Subtle UI tick for hover / select. */
  tick(freq = 1200) {
    const c = ensure();
    if (!c || muted) return;
    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(0.05, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.08);
    o.connect(g).connect(master);
    o.start();
    o.stop(c.currentTime + 0.1);
  },
};

export const roomRoots = { hall: 98, city: 110, cosmos: 82.4, garden: 130.8, ocean: 92.5 };
