// Capital + MRR over the run, with the $100K target line.
import { TARGET_MRR, MONTHS } from "../../../100k-run/src/data.js";
import { money } from "../../../100k-run/src/engine.js";

export function drawChart(canvas, history) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const pad = { l: 84, r: 28, t: 40, b: 32 };
  ctx.clearRect(0, 0, W, H);
  ctx.font = "600 18px Nunito, sans-serif";
  const series = [["capital", "#58b8ff", "Capital"], ["mrr", "#5fe08a", "MRR"]];
  const max = Math.max(TARGET_MRR, ...history.map((p) => Math.max(p.capital, p.mrr))) * 1.12;
  const x = (m) => pad.l + ((m - 1) / (MONTHS - 1)) * (W - pad.l - pad.r);
  const y = (v) => H - pad.b - (Math.max(0, v) / max) * (H - pad.t - pad.b);

  ctx.textBaseline = "middle";
  for (let i = 0; i <= 4; i++) {
    const v = (max / 4) * i;
    ctx.strokeStyle = "rgba(255,255,255,.09)";
    ctx.beginPath(); ctx.moveTo(pad.l, y(v)); ctx.lineTo(W - pad.r, y(v)); ctx.stroke();
    ctx.fillStyle = "#a9a4c4"; ctx.textAlign = "right"; ctx.fillText(money(v), pad.l - 8, y(v));
  }
  ctx.textAlign = "center";
  for (const m of [1, 6, 12, 18, 24]) ctx.fillText(`m${m}`, x(m), H - 12);

  ctx.setLineDash([8, 6]); ctx.strokeStyle = "#ffc75a"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(pad.l, y(TARGET_MRR)); ctx.lineTo(W - pad.r, y(TARGET_MRR)); ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = "left";
  [...series, ["target", "#ffc75a", "$100K target"]].forEach(([, color, label], i) => {
    ctx.fillStyle = color;
    ctx.fillRect(pad.l + i * 130, 12, 14, 14);
    ctx.fillStyle = "#e9e6f7";
    ctx.fillText(label, pad.l + i * 130 + 20, 20);
  });
  if (!history.length) { ctx.fillStyle = "#a9a4c4"; ctx.fillText("No closed months yet", pad.l + 20, H / 2); return; }

  for (const [key, color] of series) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3; ctx.lineJoin = "round";
    ctx.beginPath();
    history.forEach((p, i) => (i ? ctx.lineTo(x(p.m), y(p[key])) : ctx.moveTo(x(p.m), y(p[key]))));
    ctx.stroke();
    const last = history[history.length - 1];
    ctx.beginPath(); ctx.arc(x(last.m), y(last[key]), 5, 0, 6.3); ctx.fill();
  }
}
