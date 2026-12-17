// "Easy / high money" businesses. Each model sits on y=0, about 1 unit tall.
import { mat, glow, metal, glass, box, cyl, ball, cone, capsule, torus, group } from "../../gfx/kit.js";
import { PALETTE as P } from "../../config.js";

export default {
  "dental-voice"(g) {
    // a smiling tooth wearing a headset
    const enamel = mat(0xfdfcf7, { roughness: 0.2 });
    ball(g, 0.36, enamel, [0, 0.62, 0]).scale.set(1, 0.92, 0.82);
    for (const s of [-1, 1]) {
      const root = cone(g, 0.15, 0.42, enamel, [s * 0.17, 0.22, 0], 12);
      root.rotation.z = Math.PI + s * 0.14;
      ball(g, 0.04, P.black, [s * 0.12, 0.66, 0.29], 8);
    }
    torus(g, 0.09, 0.018, P.black, [0, 0.56, 0.3], Math.PI).rotation.z = Math.PI;
    torus(g, 0.41, 0.032, P.blue, [0, 0.66, 0], Math.PI);
    for (const s of [-1, 1]) ball(g, 0.1, P.blue, [s * 0.4, 0.66, 0], 12);
    capsule(g, 0.02, 0.22, P.black, [-0.3, 0.46, 0.2]).rotation.set(0, 0, 1.1);
  },
  eldercare(g) {
    // two clasped figures under a heart
    for (const [x, h, c] of [[-0.2, 0.34, P.purple], [0.22, 0.22, P.teal]]) {
      capsule(g, 0.14, h, c, [x, 0.14 + h / 2, 0]);
      ball(g, 0.13, 0xf0bc94, [x, h + 0.42, 0]);
    }
    const heart = group(g, [0, 1.12, 0]);
    const red = glow(P.red, 0.35);
    for (const s of [-1, 1]) ball(heart, 0.12, red, [s * 0.085, 0.03, 0]);
    cone(heart, 0.185, 0.24, red, [0, -0.1, 0], 20).rotation.z = Math.PI;
  },
  "robot-cleaning"(g) {
    cyl(g, 0.46, 0.5, 0.24, mat(0xf4f1ea, { roughness: 0.3 }), [0, 0.18, 0], 32);
    cyl(g, 0.22, 0.22, 0.06, P.teal, [0, 0.33, 0], 32);
    ball(g, 0.06, glow(0x6ef2e8, 2.5), [0, 0.2, 0.49], 10);
    for (const s of [-1, 1]) cyl(g, 0.15, 0.15, 0.05, P.amber, [s * 0.36, 0.04, 0.34], 8);
    for (const [x, y, r] of [[-0.3, 0.68, 0.09], [0.1, 0.86, 0.13], [0.34, 0.6, 0.07]]) ball(g, r, glass(0xbfeaff, 0.5), [x, y, 0]);
  },
  "elevator-iot"(g) {
    box(g, [0.72, 1.0, 0.5], metal(0x9aa6b2), [0, 0.5, 0], 0.05);
    for (const s of [-1, 1]) box(g, [0.27, 0.72, 0.04], metal(0xd5dde6), [s * 0.145, 0.43, 0.26], 0.01);
    box(g, [0.3, 0.1, 0.04], glow(P.amber, 1.4), [0, 0.89, 0.26], 0.01);
    for (let i = 0; i < 3; i++) torus(g, 0.1 + i * 0.09, 0.014, glow(0x6ef2e8, 1.6), [0, 1.05, 0], Math.PI * 0.6).rotation.z = Math.PI * 0.2;
  },
  "glp1-clinic"(g) {
    const pen = group(g, [0, 0.55, 0]);
    pen.rotation.z = -0.55;
    cyl(pen, 0.13, 0.13, 0.7, mat(0xf4f1ea, { roughness: 0.3 }), [0, 0, 0]);
    cyl(pen, 0.14, 0.14, 0.26, P.teal, [0, 0.42, 0]);
    cyl(pen, 0.09, 0.09, 0.1, P.blue, [0, 0.6, 0]);
    cyl(pen, 0.015, 0.015, 0.2, metal(0xd5dde6), [0, -0.45, 0], 8);
    box(pen, [0.06, 0.3, 0.02], glass(0x7fd8ff, 0.8), [0, -0.05, 0.13], 0.01);
    const cross = glow(P.green, 0.5);
    box(g, [0.3, 0.1, 0.1], cross, [-0.34, 0.9, 0], 0.02);
    box(g, [0.1, 0.3, 0.1], cross, [-0.34, 0.9, 0], 0.02);
  },
  "medspa-os"(g) {
    cyl(g, 0.22, 0.26, 0.5, glass(P.pink, 0.75), [-0.14, 0.25, 0]);
    cyl(g, 0.1, 0.1, 0.12, metal(P.amber), [-0.14, 0.56, 0]);
    cyl(g, 0.17, 0.17, 0.2, mat(0xf4f1ea), [0.3, 0.1, 0.1]);
    cyl(g, 0.18, 0.18, 0.07, metal(P.amber), [0.3, 0.23, 0.1]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.28;
      ball(g, 0.1, 0xffc2d8, [0.2 + Math.cos(a) * 0.12, 0.82 + Math.sin(a) * 0.12, 0]).scale.z = 0.5;
    }
    ball(g, 0.07, glow(P.amber, 0.8), [0.2, 0.82, 0.04]);
  },
  "med-debt"(g) {
    box(g, [0.62, 0.8, 0.08], mat(0xf7f4ee), [-0.05, 0.45, 0], 0.03);
    for (let i = 0; i < 4; i++) box(g, [0.4, 0.04, 0.02], P.stone, [-0.08, 0.68 - i * 0.12, 0.05], 0.005);
    cyl(g, 0.24, 0.24, 0.08, mat(P.green, { metalness: 0.4 }), [0.24, 0.3, 0.16], 28).rotation.x = Math.PI / 2;
    box(g, [0.06, 0.2, 0.03], 0xf7f4ee, [0.18, 0.28, 0.21], 0.01).rotation.z = 0.7;
    box(g, [0.06, 0.3, 0.03], 0xf7f4ee, [0.28, 0.32, 0.21], 0.01).rotation.z = -0.65;
  },
};
