// "Moat-built" businesses.
import { mat, glow, metal, glass, box, cyl, ball, cone, torus, group } from "../../gfx/kit.js";
import { PALETTE as P } from "../../config.js";

function wheel(g, x, z, r) {
  cyl(g, r, r, 0.1, P.black, [x, r, z], 20).rotation.x = Math.PI / 2;
  cyl(g, r * 0.45, r * 0.45, 0.11, metal(0xd5dde6), [x, r, z], 12).rotation.x = Math.PI / 2;
}

export default {
  "saas-autorepair"(g) {
    box(g, [0.92, 0.24, 0.42], P.blue, [0, 0.28, 0], 0.1);
    box(g, [0.48, 0.22, 0.4], P.blue, [-0.04, 0.49, 0], 0.1);
    box(g, [0.36, 0.13, 0.41], glass(0xdff4ff, 0.7), [-0.04, 0.5, 0], 0.03);
    for (const x of [-0.29, 0.29]) for (const z of [-0.22, 0.22]) wheel(g, x, z, 0.15);
    const w = group(g, [0.05, 0.9, 0]);
    w.rotation.z = -0.8;
    box(w, [0.1, 0.42, 0.07], metal(P.metal), [0, -0.05, 0], 0.02);
    torus(w, 0.11, 0.045, metal(P.metal), [0, 0.22, 0], Math.PI * 1.45).rotation.z = Math.PI * 0.78;
  },
  "trades-marketplace"(g) {
    const hammer = group(g, [-0.18, 0.5, 0]);
    hammer.rotation.z = 0.55;
    cyl(hammer, 0.045, 0.045, 0.7, P.wood, [0, 0, 0], 10);
    box(hammer, [0.34, 0.15, 0.15], metal(P.metal), [0, 0.36, 0], 0.03);
    const spanner = group(g, [0.18, 0.5, 0.04]);
    spanner.rotation.z = -0.55;
    box(spanner, [0.09, 0.62, 0.06], metal(0xd5dde6), [0, 0, 0], 0.02);
    torus(spanner, 0.11, 0.045, metal(0xd5dde6), [0, 0.38, 0], Math.PI * 1.45).rotation.z = Math.PI * 0.77;
    cyl(g, 0.36, 0.4, 0.12, P.orange, [0, 0.06, 0], 28);
  },
  "cleaning-rollup"(g) {
    cyl(g, 0.22, 0.17, 0.36, P.blue, [-0.2, 0.18, 0.05]);
    torus(g, 0.2, 0.016, metal(P.metal), [-0.2, 0.36, 0.05], Math.PI);
    for (const [x, y, r] of [[-0.26, 0.4, 0.09], [-0.13, 0.43, 0.08], [-0.19, 0.5, 0.06]]) ball(g, r, mat(0xffffff, { roughness: 0.25 }), [x, y, 0.05], 12);
    cyl(g, 0.028, 0.028, 1.0, P.wood, [0.22, 0.6, 0], 8).rotation.z = -0.2;
    cone(g, 0.18, 0.28, P.amber, [0.12, 0.14, 0], 10);
    for (let i = 0; i < 3; i++) box(g, [0.15, 0.15, 0.15], P.purple, [0.46, 0.08 + i * 0.16, 0.1], 0.02);
  },
  "ai-chips"(g) {
    const chip = group(g, [0, 0.55, 0]);
    chip.rotation.x = 0.85;
    box(chip, [0.72, 0.12, 0.72], mat(0x20263a, { roughness: 0.3, metalness: 0.4 }), [0, 0, 0], 0.03);
    box(chip, [0.36, 0.05, 0.36], glow(P.purple, 1.3), [0, 0.08, 0], 0.015);
    for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) {
      box(chip, [0.13, 0.035, 0.05], metal(P.amber), [s * 0.42, 0, i * 0.13], 0.005);
      box(chip, [0.05, 0.035, 0.13], metal(P.amber), [i * 0.13, 0, s * 0.42], 0.005);
    }
    cyl(g, 0.2, 0.26, 0.1, P.black, [0, 0.05, 0]);
  },
  "trial-match"(g) {
    const flask = glass(0xcdeeff, 0.38);
    cone(g, 0.34, 0.52, flask, [-0.12, 0.28, 0], 24);
    cyl(g, 0.09, 0.09, 0.26, flask, [-0.12, 0.62, 0]);
    cone(g, 0.24, 0.26, glow(P.green, 0.7), [-0.12, 0.16, 0], 24);
    for (let i = 0; i < 9; i++) {
      const y = 0.1 + i * 0.11, a = i * 0.75;
      for (const s of [-1, 1]) ball(g, 0.045, s > 0 ? P.teal : P.pink, [0.34 + Math.cos(a) * 0.13 * s, y, Math.sin(a) * 0.13 * s], 8);
      box(g, [0.24, 0.015, 0.015], P.stone, [0.34, y, 0], 0).rotation.y = -a;
    }
  },
  "smb-lending"(g) {
    box(g, [0.86, 0.1, 0.5], P.stone, [0, 0.05, 0], 0.02);
    for (let i = 0; i < 4; i++) cyl(g, 0.055, 0.065, 0.46, mat(0xf7f4ee), [-0.3 + i * 0.2, 0.33, 0.12], 12);
    box(g, [0.76, 0.46, 0.2], 0xe9e2d2, [0, 0.33, -0.1], 0.02);
    box(g, [0.86, 0.1, 0.5], P.stone, [0, 0.61, 0], 0.02);
    cone(g, 0.52, 0.24, P.stone, [0, 0.78, 0], 4).rotation.y = Math.PI / 4;
    cyl(g, 0.12, 0.12, 0.05, glow(P.amber, 0.6), [0, 1.04, 0], 24).rotation.x = Math.PI / 2;
  },
  "cpg-soda"(g) {
    const can = mat(P.pink, { metalness: 0.55, roughness: 0.28 });
    cyl(g, 0.25, 0.25, 0.74, can, [-0.08, 0.4, 0], 28);
    cyl(g, 0.255, 0.255, 0.2, mat(0xf7f4ee, { roughness: 0.4 }), [-0.08, 0.42, 0], 28);
    for (const y of [0.03, 0.77]) cyl(g, 0.22, 0.25, 0.05, metal(0xd5dde6), [-0.08, y, 0], 28);
    torus(g, 0.065, 0.016, metal(0xd5dde6), [-0.08, 0.82, 0]).rotation.x = 1.3;
    ball(g, 0.15, P.amber, [0.3, 0.15, 0.14]);
    for (let i = 0; i < 5; i++) ball(g, 0.025 + (i % 3) * 0.01, glass(0xffffff, 0.75), [0.2 + (i % 2) * 0.1, 0.5 + i * 0.13, 0], 8);
  },
};
