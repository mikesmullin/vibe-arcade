// WebAudio graph + synth voices. Everything is synthesized; no audio files.
const STORE_KEY = "100krun3d-audio";
const DEFAULTS = { music: 0.55, sfx: 0.8, muted: false };

function loadSettings() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORE_KEY)) }; } catch { return { ...DEFAULTS }; }
}

export const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

export const audio = {
  ctx: null,
  settings: loadSettings(),
  bus: {},
  noise: null,
  readyFns: [],

  /** Must be called from a user gesture (browser autoplay rules). */
  unlock() {
    if (this.ctx) { this.ctx.resume(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = (this.ctx = new Ctx());
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    const master = ctx.createGain();
    master.connect(comp).connect(ctx.destination);
    this.bus.master = master;
    for (const name of ["music", "sfx", "amb"]) {
      const g = ctx.createGain();
      g.connect(master);
      this.bus[name] = g;
    }
    // shared reverb from a generated impulse response
    const len = ctx.sampleRate * 2.2;
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    const verb = ctx.createConvolver();
    verb.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    verb.connect(wet).connect(master);
    this.bus.verb = verb;

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const n = this.noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;

    this.apply();
    for (const fn of this.readyFns) fn();
  },

  onReady(fn) { if (this.ctx) fn(); else this.readyFns.push(fn); },

  apply() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(this.settings)); } catch {}
    if (!this.ctx) return;
    const { music, sfx, muted } = this.settings;
    const t = this.ctx.currentTime;
    this.bus.master.gain.setTargetAtTime(muted ? 0 : 0.9, t, 0.05);
    this.bus.music.gain.setTargetAtTime(music * 0.6, t, 0.05);
    this.bus.sfx.gain.setTargetAtTime(sfx, t, 0.05);
    this.bus.amb.gain.setTargetAtTime(sfx * 0.6, t, 0.05);
  },

  set(key, value) { this.settings[key] = value; this.apply(); },

  /** One enveloped oscillator. */
  tone({ freq, type = "sine", at = 0, attack = 0.005, hold = 0, release = 0.2, gain = 0.2, bus = "sfx", slide, detune = 0, cutoff, verb = 0 }) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = Math.max(ctx.currentTime, at || ctx.currentTime);
    const end = t + attack + hold + release;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, end);
    osc.detune.value = detune;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gain, t + attack);
    env.gain.setValueAtTime(gain, t + attack + hold);
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    let head = osc;
    if (cutoff) {
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = cutoff;
      head = osc.connect(f);
    }
    head.connect(env);
    env.connect(this.bus[bus]);
    if (verb) {
      const send = ctx.createGain();
      send.gain.value = verb;
      env.connect(send).connect(this.bus.verb);
    }
    osc.start(t);
    osc.stop(end + 0.05);
  },

  /** Filtered noise burst: drums, whooshes, hammers. */
  hiss({ at = 0, attack = 0.003, release = 0.1, gain = 0.2, type = "highpass", freq = 4000, slide, q = 0.7, bus = "sfx", verb = 0 }) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = Math.max(ctx.currentTime, at || ctx.currentTime);
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (slide) f.frequency.exponentialRampToValueAtTime(slide, t + attack + release);
    f.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gain, t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
    src.connect(f).connect(env).connect(this.bus[bus]);
    if (verb) {
      const send = ctx.createGain();
      send.gain.value = verb;
      env.connect(send).connect(this.bus.verb);
    }
    src.start(t, Math.random());
    src.stop(t + attack + release + 0.05);
  },
};
