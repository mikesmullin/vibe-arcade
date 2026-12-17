// "Labor-heavy commodity" businesses.
import { mat, glow, metal, box, cyl, ball, cone, torus, group } from "../../gfx/kit.js";
import { PALETTE as P } from "../../config.js";

export default {
  "smb-agency"(g) {
    const horn = group(g, [0, 0.56, 0]);
    horn.rotation.z = Math.PI / 2 - 0.3;
    cone(horn, 0.32, 0.64, P.red, [0, 0, 0], 24);
    cyl(horn, 0.33, 0.33, 0.07, mat(0xf7f4ee), [0, -0.32, 0], 24);
    cyl(horn, 0.09, 0.09, 0.16, P.black, [0, 0.36, 0]);
    box(g, [0.11, 0.32, 0.11], P.black, [0.12, 0.34, 0], 0.03);
    for (let i = 0; i < 3; i++) torus(g, 0.1 + i * 0.07, 0.015, glow(P.amber, 1.2), [-0.42, 0.7, 0], Math.PI * 0.55).rotation.z = Math.PI * 0.7;
  },
  "tech-gym"(g) {
    const bar = group(g, [0, 0.42, 0]);
    bar.rotation.z = 0.12;
    cyl(bar, 0.045, 0.045, 1.04, metal(0xd5dde6), [0, 0, 0], 12).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
      cyl(bar, 0.27, 0.27, 0.11, P.black, [s * 0.36, 0, 0], 24).rotation.z = Math.PI / 2;
      cyl(bar, 0.19, 0.19, 0.1, P.red, [s * 0.47, 0, 0], 24).rotation.z = Math.PI / 2;
    }
    box(g, [0.34, 0.1, 0.3], P.purple, [0, 0.05, 0], 0.03);
  },
  "event-av"(g) {
    box(g, [0.5, 0.34, 0.3], P.black, [0, 0.68, 0], 0.06);
    cyl(g, 0.13, 0.15, 0.18, metal(0x4a5164), [0, 0.68, 0.22], 24).rotation.x = Math.PI / 2;
    ball(g, 0.095, mat(0x3a6ad0, { metalness: 0.8, roughness: 0.1 }), [0, 0.68, 0.29], 16);
    ball(g, 0.04, glow(P.red, 2.5), [0.18, 0.88, 0.1], 8);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * 6.283 + 0.5;
      cyl(g, 0.025, 0.025, 0.58, metal(P.metal), [Math.cos(a) * 0.14, 0.27, Math.sin(a) * 0.14], 8).rotation.set(-Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45);
    }
    for (const s of [-1, 1]) cone(g, 0.11, 0.17, glow(s > 0 ? P.teal : P.pink, 0.9), [s * 0.42, 0.12, 0.1], 12).rotation.z = Math.PI + s * 0.5;
  },
};
