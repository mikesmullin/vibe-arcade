// "Easy / low money" businesses.
import { mat, glow, metal, glass, box, cyl, ball, cone, torus, group } from "../../gfx/kit.js";
import { PALETTE as P } from "../../config.js";

export default {
  "power-plans"(g) {
    box(g, [0.66, 0.46, 0.5], 0xf2dcc0, [-0.12, 0.23, 0], 0.04);
    cone(g, 0.54, 0.34, P.red, [-0.12, 0.62, 0], 4).rotation.y = Math.PI / 4;
    box(g, [0.14, 0.24, 0.04], P.woodDark, [-0.12, 0.12, 0.26], 0.01);
    cyl(g, 0.035, 0.035, 0.55, metal(P.metal), [0.38, 0.4, 0.15], 8).rotation.z = 0.8;
    box(g, [0.14, 0.2, 0.12], P.amber, [0.52, 0.17, 0.15], 0.03);
    for (let i = 0; i < 6; i++) ball(g, 0.035 + (i % 3) * 0.012, glass(P.water, 0.85), [0.17 - i * 0.04, 0.62 + Math.sin(i * 2) * 0.1, 0.2 + (i % 2) * 0.05], 8);
  },
  vending(g) {
    box(g, [0.66, 1.1, 0.46], P.red, [0, 0.55, 0], 0.07);
    box(g, [0.4, 0.62, 0.03], glass(0xdff4ff, 0.45), [-0.08, 0.7, 0.245], 0.01);
    const cans = [P.amber, P.teal, P.purple, P.green];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cyl(g, 0.045, 0.045, 0.12, glow(cans[(r + c) % 4], 0.25), [-0.2 + c * 0.12, 0.5 + r * 0.19, 0.235], 10);
    box(g, [0.1, 0.3, 0.03], glow(0x6ef2e8, 0.9), [0.22, 0.75, 0.24], 0.01);
    box(g, [0.4, 0.12, 0.04], P.black, [-0.08, 0.2, 0.235], 0.01);
  },
  "airbnb-arb"(g) {
    box(g, [0.5, 0.78, 0.44], 0xf4e3c8, [-0.16, 0.39, 0], 0.03);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) box(g, [0.12, 0.13, 0.03], glow(0xffd58a, r === c ? 1.2 : 0.2), [-0.27 + c * 0.22, 0.18 + r * 0.22, 0.23], 0.008);
    box(g, [0.56, 0.07, 0.5], P.woodDark, [-0.16, 0.82, 0], 0.02);
    const key = group(g, [0.32, 0.55, 0.12]);
    key.rotation.z = -0.5;
    torus(key, 0.14, 0.045, metal(P.amber), [0, 0.18, 0]);
    box(key, [0.07, 0.4, 0.07], metal(P.amber), [0, -0.12, 0], 0.01);
    for (const y of [-0.24, -0.13]) box(key, [0.13, 0.06, 0.06], metal(P.amber), [0.07, y, 0], 0.01);
  },
  "seo-studio"(g) {
    torus(g, 0.28, 0.055, metal(P.blue), [-0.08, 0.7, 0]);
    cyl(g, 0.25, 0.25, 0.02, glass(0xbfe6ff, 0.35), [-0.08, 0.7, 0], 28).rotation.x = Math.PI / 2;
    cyl(g, 0.055, 0.055, 0.45, P.woodDark, [0.23, 0.36, 0], 12).rotation.z = 0.75;
    for (let i = 0; i < 3; i++) box(g, [0.1, 0.14 + i * 0.11, 0.1], glow(P.green, 0.45), [-0.22 + i * 0.14, 0.07 + i * 0.055, 0.25], 0.015);
  },
};
