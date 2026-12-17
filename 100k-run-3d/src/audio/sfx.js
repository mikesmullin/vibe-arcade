// Named one-shot sound effects.
import { audio, midi } from "./engine.js";

const now = () => audio.ctx.currentTime;
const arp = (notes, step, opts) => notes.forEach((n, i) => audio.tone({ freq: midi(n), at: now() + i * step, ...opts }));

const SOUNDS = {
  hover: () => audio.tone({ freq: 880, release: 0.05, gain: 0.035 }),
  click: () => { audio.tone({ freq: 520, slide: 760, release: 0.08, gain: 0.12, type: "triangle" }); },
  select: () => arp([72, 79], 0.06, { type: "triangle", release: 0.18, gain: 0.12, verb: 0.3 }),
  whoosh: () => audio.hiss({ attack: 0.15, release: 0.35, gain: 0.12, type: "bandpass", freq: 300, slide: 2400, q: 1.2 }),
  coin: () => { arp([88, 93], 0.07, { type: "square", release: 0.22, gain: 0.05, verb: 0.4 }); },
  cash: () => { for (let i = 0; i < 7; i++) audio.tone({ freq: midi(86 + (i % 3) * 3 + i), at: now() + i * 0.05, type: "square", release: 0.12, gain: 0.04, verb: 0.3 }); audio.hiss({ release: 0.25, gain: 0.06, freq: 6000 }); },
  reveal: () => arp([76, 80, 83, 88, 92], 0.06, { release: 0.6, gain: 0.09, verb: 0.9 }),
  commit: () => { arp([60, 64, 67, 72], 0.09, { type: "triangle", release: 0.5, gain: 0.16, verb: 0.5 }); audio.tone({ freq: 90, slide: 45, release: 0.4, gain: 0.35 }); },
  build: () => { for (let i = 0; i < 5; i++) { audio.hiss({ at: now() + i * 0.17, release: 0.07, gain: 0.2, type: "bandpass", freq: 900 + i * 260, q: 3, verb: 0.4 }); audio.tone({ freq: 180, slide: 80, at: now() + i * 0.17, release: 0.09, gain: 0.18 }); } setTimeout(() => arp([72, 76, 79, 84], 0.08, { type: "triangle", release: 0.5, gain: 0.14, verb: 0.6 }), 850); },
  campaign: () => { SOUNDS.whoosh(); arp([67, 71, 74, 79], 0.07, { type: "sawtooth", release: 0.15, gain: 0.05, cutoff: 2400, verb: 0.3 }); },
  customer: () => audio.tone({ freq: midi(84 + Math.floor(Math.random() * 8)), release: 0.12, gain: 0.07, verb: 0.3 }),
  month: () => { audio.tone({ freq: midi(67), release: 1.4, gain: 0.14, verb: 0.9 }); audio.tone({ freq: midi(79), at: now() + 0.02, release: 0.9, gain: 0.06, verb: 0.9 }); audio.hiss({ release: 0.18, gain: 0.07, type: "bandpass", freq: 3000, slide: 900 }); },
  good: () => arp([72, 76, 79], 0.08, { type: "triangle", release: 0.3, gain: 0.12, verb: 0.4 }),
  bad: () => arp([63, 58], 0.14, { type: "sawtooth", release: 0.3, gain: 0.07, cutoff: 1200 }),
  error: () => { audio.tone({ freq: 160, type: "square", release: 0.16, gain: 0.08, cutoff: 900 }); audio.tone({ freq: 120, type: "square", at: now() + 0.1, release: 0.18, gain: 0.08, cutoff: 900 }); },
  hire: () => arp([67, 72, 76], 0.1, { type: "triangle", release: 0.35, gain: 0.12, verb: 0.5 }),
  win: () => arp([60, 64, 67, 72, 67, 72, 76, 79, 84], 0.12, { type: "square", release: 0.5, gain: 0.07, cutoff: 3500, verb: 0.6 }),
  lose: () => arp([64, 60, 57, 52, 45], 0.32, { type: "triangle", release: 1.1, gain: 0.14, verb: 0.9 }),
  firework: () => { audio.hiss({ release: 0.8, gain: 0.09, type: "bandpass", freq: 1600, slide: 200, verb: 0.9 }); audio.tone({ freq: 110, slide: 40, release: 0.3, gain: 0.12, verb: 0.6 }); },
};

export function sfx(name) {
  if (!audio.ctx || audio.ctx.state !== "running") return;
  SOUNDS[name]?.();
}
