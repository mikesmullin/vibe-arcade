// Canvas-painted textures: signs, awnings, billboards, ground.
import * as THREE from "three";
import { box, mesh, mat } from "./kit.js";

export function canvasTexture(w, h, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const redraw = (fn = paint) => {
    ctx.clearRect(0, 0, w, h);
    fn(ctx, w, h);
    tex.needsUpdate = true;
  };
  redraw();
  return { tex, redraw };
}

/** Centre `text` inside a box, wrapping and shrinking until it fits. */
export function fitText(ctx, text, cx, cy, maxW, maxH, size, weight = 700, family = "Fredoka") {
  let lines;
  for (; size > 12; size -= 2) {
    ctx.font = `${weight} ${size}px ${family}, sans-serif`;
    lines = [];
    let line = "";
    for (const word of String(text).split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > maxW) { lines.push(line); line = word; }
      else line = next;
    }
    lines.push(line);
    if (lines.length * size * 1.15 <= maxH && lines.every((l) => ctx.measureText(l).width <= maxW)) break;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((l, i) => ctx.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * size * 1.15));
}

/** A framed sign board with painted text. Returns the group; call .setText() to repaint. */
export function signBoard(w, h, text, { bg = "#fff1d6", fg = "#2b2233", frame = 0x6e4630, size = 64 } = {}) {
  const group = new THREE.Group();
  box(group, [w + 0.14, h + 0.14, 0.1], frame, [0, 0, 0]);
  const px = 160;
  let current = text;
  const paint = (ctx, cw, ch) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = fg;
    fitText(ctx, current, cw / 2, ch / 2 + 3, cw - 30, ch - 14, size);
  };
  const t = canvasTexture(Math.round(w * px), Math.round(h * px), paint);
  mesh(new THREE.PlaneGeometry(w, h), mat(0xffffff, { map: t.tex, roughness: 0.9 }), [0, 0, 0.056], group).castShadow = false;
  group.setText = (next) => { if (next !== current) { current = next; t.redraw(); } };
  return group;
}

export function stripes(colorA, colorB, count = 8) {
  return canvasTexture(256, 64, (ctx, w, h) => {
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = i % 2 ? colorB : colorA;
      ctx.fillRect((i * w) / count, 0, w / count + 1, h);
    }
  }).tex;
}

/** Speckled / cobbled ground texture, tiled. */
export function groundTexture(base, speck, repeat = 8, cobble = false) {
  const t = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = speck;
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    if (cobble) {
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        ctx.globalAlpha = 0.12 + rnd() * 0.4;
        ctx.beginPath();
        ctx.roundRect(x * 32 + (y % 2) * 16 + 2, y * 32 + 2, 28, 28, 9);
        ctx.fill();
      }
    } else {
      for (let i = 0; i < 700; i++) {
        ctx.globalAlpha = 0.1 + rnd() * 0.35;
        ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2 + rnd() * 3);
      }
    }
    ctx.globalAlpha = 1;
  }).tex;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  return t;
}
