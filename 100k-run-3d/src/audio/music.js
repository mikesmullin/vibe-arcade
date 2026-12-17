// Generative soundtrack: each theme is a chord loop + patterns, scheduled live.
import { audio, midi } from "./engine.js";

// chords as MIDI notes; patterns are 16 steps per bar
const THEMES = {
  market: {      // warm evening bossa
    bpm: 92, swing: 0.14,
    chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [55, 59, 62, 65]],
    bass: "x.....x.x.....x.", keys: "..x..x....x..x..", lead: 0.2,
    kick: "x.......x.......", snare: "....x.......x...", hat: "..x...x...x...x.",
  },
  workshop: {    // lo-fi tinkering
    bpm: 78, swing: 0.2,
    chords: [[48, 52, 55, 59], [57, 60, 64, 67], [50, 53, 57, 60], [55, 59, 62, 65]],
    bass: "x......x..x.....", keys: "x.......x.......", lead: 0.14,
    kick: "x.....x...x.....", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.xx",
  },
  district: {    // bright momentum
    bpm: 108, swing: 0.06,
    chords: [[55, 59, 62, 66], [52, 55, 59, 62], [48, 52, 55, 59], [50, 54, 57, 60]],
    bass: "x..x..x.x..x..x.", keys: "..x...x...x...x.", lead: 0.28,
    kick: "x...x...x...x...", snare: "....x.......x...", hat: "..x...x...x...x.",
  },
  win: {
    bpm: 118, swing: 0,
    chords: [[48, 52, 55, 60], [53, 57, 60, 65], [55, 59, 62, 67], [48, 55, 60, 64]],
    bass: "x.x.x.x.x.x.x.x.", keys: "x..x..x...x.x...", lead: 0.5,
    kick: "x...x...x...x...", snare: "....x.......x..x", hat: "x.x.x.x.x.x.x.x.",
  },
  calm: {
    bpm: 70, swing: 0.1,
    chords: [[53, 57, 60, 64], [48, 52, 55, 59]],
    bass: "x.......x.......", keys: "x.....x.....x...", lead: 0.12,
    kick: "", snare: "", hat: "....x.......x...",
  },
  lose: {
    bpm: 60, swing: 0,
    chords: [[45, 48, 52, 55], [41, 45, 48, 52], [38, 41, 45, 48], [40, 44, 47, 50]],
    bass: "x...............", keys: "x.......x.......", lead: 0.1,
    kick: "", snare: "", hat: "",
  },
};

const PENTA = [0, 2, 4, 7, 9];

export function createMusic() {
  let theme = "market";
  let step = 0;
  let nextTime = 0;
  let timer = null;

  function playStep(s, t) {
    const th = THEMES[theme];
    const bar = Math.floor(s / 16);
    const i = s % 16;
    const beat = 60 / th.bpm / 4;
    const chord = th.chords[bar % th.chords.length];
    const on = (p) => p[i] === "x";
    const at = t + (i % 2 ? beat * th.swing : 0);

    if (i === 0) {
      for (const n of chord) for (const detune of [-7, 7]) {
        audio.tone({ freq: midi(n), type: "sawtooth", at, attack: 0.5, hold: beat * 11, release: beat * 8, gain: 0.022, cutoff: 900, detune, bus: "music", verb: 0.5 });
      }
    }
    if (on(th.bass)) audio.tone({ freq: midi(chord[0] - 12 + (i > 8 && bar % 2 ? 7 : 0)), type: "triangle", at, release: beat * 3, gain: 0.2, bus: "music" });
    if (on(th.keys)) chord.slice(1).forEach((n, k) => {
      audio.tone({ freq: midi(n + 12), type: "sine", at: at + k * 0.012, release: 0.7, gain: 0.055, bus: "music", verb: 0.35 });
      audio.tone({ freq: midi(n + 24), type: "sine", at: at + k * 0.012, release: 0.18, gain: 0.014, bus: "music" });
    });
    // sparse melody, only on eighth notes, varies by bar
    if (i % 2 === 0 && bar % 4 !== 3 && Math.random() < th.lead) {
      const root = th.chords[0][0] + 24;
      const note = root + PENTA[Math.floor(Math.random() * PENTA.length)];
      audio.tone({ freq: midi(note), type: "triangle", at, attack: 0.01, release: 0.5, gain: 0.07, bus: "music", verb: 0.7 });
    }
    if (on(th.kick)) audio.tone({ freq: 120, slide: 42, at, release: 0.16, gain: 0.28, bus: "music" });
    if (on(th.snare)) audio.hiss({ at, release: 0.13, gain: 0.07, type: "bandpass", freq: 1900, bus: "music", verb: 0.3 });
    if (on(th.hat)) audio.hiss({ at, release: 0.04, gain: 0.035, freq: 8000, bus: "music" });
  }

  function schedule() {
    const ctx = audio.ctx;
    if (!ctx || ctx.state !== "running") return;
    if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.1;
    while (nextTime < ctx.currentTime + 0.25) {
      playStep(step, nextTime);
      nextTime += 60 / THEMES[theme].bpm / 4;
      step += 1;
    }
  }

  audio.onReady(() => { timer ??= setInterval(schedule, 60); });

  return {
    get theme() { return theme; },
    play(name) {
      if (!THEMES[name] || name === theme) return;
      theme = name;
      step = 0;
    },
  };
}
