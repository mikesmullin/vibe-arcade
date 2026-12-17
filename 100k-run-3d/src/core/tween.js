// Minimal tween scheduler, driven by the main loop.
const active = new Set();

export const ease = {
  linear: (k) => k,
  out: (k) => 1 - Math.pow(1 - k, 3),
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  back: (k) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2),
};

export function tween(duration, step, { easing = ease.out, delay = 0, done } = {}) {
  const t = { time: -delay, duration, step, easing, done };
  active.add(t);
  return () => active.delete(t);
}

export function updateTweens(dt) {
  for (const t of active) {
    t.time += dt;
    if (t.time < 0) continue;
    const k = Math.min(1, t.time / t.duration);
    t.step(t.easing(k), k);
    if (k >= 1) { active.delete(t); t.done?.(); }
  }
}

/** Pop an object in with an overshoot. */
export function popIn(obj, delay = 0, scale = 1) {
  obj.scale.setScalar(0.001);
  tween(0.55, (k) => obj.scale.setScalar(Math.max(0.001, k * scale)), { easing: ease.back, delay });
}
