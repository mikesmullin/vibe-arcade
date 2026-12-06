// Looping environmental beds: filtered noise + occasional one-shots.
import { audio, midi } from "./engine.js";

const rnd = (a, b) => a + Math.random() * (b - a);

const SCENES = {
  evening: {
    beds: [{ type: "bandpass", freq: 420, q: 0.5, gain: 0.05, wobble: 0.35 }],
    events: [
      { every: [0.5, 1.4], play: () => { const f = rnd(4200, 4600); for (let i = 0; i < 3; i++) audio.tone({ freq: f, at: audio.ctx.currentTime + i * 0.055, release: 0.04, gain: 0.011, bus: "amb" }); } },
      { every: [4, 9], play: () => audio.tone({ freq: midi(84 + Math.floor(rnd(0, 8))), release: 1.6, gain: 0.018, bus: "amb", verb: 1 }) },
    ],
  },
  workshop: {
    beds: [{ type: "lowpass", freq: 160, q: 1, gain: 0.16, wobble: 0.1 }],
    events: [
      { every: [1.2, 3.5], play: () => { const t = audio.ctx.currentTime; for (let i = 0; i < 2 + (Math.random() * 3 | 0); i++) { audio.tone({ freq: rnd(1300, 1500), type: "square", at: t + i * 0.28, release: 0.07, gain: 0.012, bus: "amb", verb: 0.6 }); audio.hiss({ at: t + i * 0.28, release: 0.05, gain: 0.04, freq: 2500, bus: "amb" }); } } },
      { every: [3, 7], play: () => audio.tone({ freq: rnd(180, 260), type: "sawtooth", slide: rnd(420, 600), attack: 0.2, release: 0.7, gain: 0.018, cutoff: 900, bus: "amb" }) },
    ],
  },
  town: {
    beds: [{ type: "lowpass", freq: 500, q: 0.4, gain: 0.05, wobble: 0.4 }],
    events: [
      { every: [1.5, 4.5], play: () => { const t = audio.ctx.currentTime, f = rnd(2400, 3600); for (let i = 0; i < 2 + (Math.random() * 3 | 0); i++) audio.tone({ freq: f * rnd(0.92, 1.08), slide: f * rnd(1.1, 1.4), at: t + i * 0.13, release: 0.09, gain: 0.02, bus: "amb", verb: 0.5 }); } },
    ],
  },
  beach: {
    beds: [{ type: "lowpass", freq: 700, q: 0.3, gain: 0.14, wobble: 0.95, rate: 0.11 }],
    events: [{ every: [3, 8], play: () => audio.tone({ freq: rnd(1400, 1800), type: "triangle", slide: 900, attack: 0.05, release: 0.45, gain: 0.025, bus: "amb", verb: 0.8 }) }],
  },
  rain: {
    beds: [
      { type: "highpass", freq: 1800, q: 0.3, gain: 0.09, wobble: 0.15 },
      { type: "lowpass", freq: 300, q: 0.4, gain: 0.1, wobble: 0.3 },
    ],
    events: [{ every: [7, 14], play: () => audio.hiss({ attack: 0.4, release: 3, gain: 0.35, type: "lowpass", freq: 190, slide: 60, bus: "amb", verb: 0.8 }) }],
  },
  none: { beds: [], events: [] },
};

export function createAmbience() {
  let current = "none";
  let wanted = "none";
  let nodes = [];
  let timers = [];

  function stop() {
    const ctx = audio.ctx;
    for (const n of nodes) {
      n.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
      n.src.stop(ctx.currentTime + 1.5);
      n.lfo.stop(ctx.currentTime + 1.5);
    }
    for (const t of timers) clearTimeout(t.id);
    nodes = [];
    timers = [];
  }

  function start(name) {
    const ctx = audio.ctx;
    current = name;
    for (const bed of SCENES[name].beds) {
      const src = ctx.createBufferSource();
      src.buffer = audio.noise;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = bed.type;
      filter.frequency.value = bed.freq;
      filter.Q.value = bed.q;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(bed.gain, ctx.currentTime, 0.8);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = bed.rate ?? 0.17;
      const depth = ctx.createGain();
      depth.gain.value = bed.gain * bed.wobble;
      lfo.connect(depth).connect(gain.gain);
      src.connect(filter).connect(gain).connect(audio.bus.amb);
      src.start();
      lfo.start();
      nodes.push({ src, gain, lfo });
    }
    for (const ev of SCENES[name].events) {
      const slot = {};
      const loop = () => {
        slot.id = setTimeout(() => {
          if (audio.ctx.state === "running" && !document.hidden) ev.play();
          loop();
        }, rnd(...ev.every) * 1000);
      };
      loop();
      timers.push(slot);
    }
  }

  audio.onReady(() => start(wanted));

  return {
    get current() { return current; },
    play(name) {
      wanted = name;
      if (!audio.ctx || name === current) return;
      stop();
      start(name);
    },
  };
}
