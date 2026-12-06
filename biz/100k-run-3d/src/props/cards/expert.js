// "Expert-dependent" businesses.
import { mat, glow, metal, box, cyl, ball, cone, capsule, torus, group } from "../../gfx/kit.js";
import { PALETTE as P } from "../../config.js";

function gear(g, r, color, pos) {
  const w = group(g, pos);
  torus(w, r, r * 0.3, metal(color), [0, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283;
    box(w, [r * 0.34, r * 0.4, r * 0.5], metal(color), [Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35, 0], 0.01).rotation.z = a - Math.PI / 2;
  }
}

export default {
  "ai-consulting"(g) {
    box(g, [0.8, 0.34, 0.45], 0x8a6a4a, [0, 0.17, 0], 0.07);
    torus(g, 0.13, 0.028, P.black, [0, 0.35, 0], Math.PI);
    gear(g, 0.17, P.metal, [-0.18, 0.72, 0]);
    gear(g, 0.11, P.amber, [0.21, 0.9, 0]);
  },
  "robotics-integration"(g) {
    cyl(g, 0.26, 0.3, 0.16, P.black, [-0.2, 0.08, 0]);
    box(g, [0.14, 0.6, 0.14], P.orange, [-0.12, 0.43, 0]).rotation.z = -0.28;
    ball(g, 0.11, metal(P.metal), [-0.03, 0.73, 0]);
    box(g, [0.5, 0.11, 0.11], P.orange, [0.2, 0.79, 0]).rotation.z = 0.18;
    ball(g, 0.08, metal(P.metal), [0.44, 0.83, 0]);
    for (const s of [-1, 1]) box(g, [0.035, 0.19, 0.06], metal(P.metal), [0.44 + s * 0.07, 0.7, 0], 0.008).rotation.z = -s * 0.2;
    box(g, [0.18, 0.18, 0.18], P.teal, [0.44, 0.09, 0], 0.025);
  },
  "exec-coaching"(g) {
    capsule(g, 0.17, 0.26, P.black, [-0.1, 0.3, 0]);
    ball(g, 0.16, 0xd09a72, [-0.1, 0.74, 0]);
    box(g, [0.07, 0.24, 0.02], P.red, [-0.1, 0.34, 0.17], 0.01);
    ball(g, 0.2, mat(0xf7f4ee), [0.32, 0.93, 0]).scale.set(1.15, 0.85, 0.55);
    cone(g, 0.06, 0.15, 0xf7f4ee, [0.19, 0.77, 0], 8).rotation.z = Math.PI - 0.6;
    for (let i = -1; i <= 1; i++) ball(g, 0.03, P.purple, [0.32 + i * 0.1, 0.93, 0.12], 8);
  },
  "construction-cert"(g) {
    const hat = mat(P.amber, { roughness: 0.35 });
    ball(g, 0.36, hat, [0, 0.42, 0], 24).scale.y = 0.75;
    cyl(g, 0.46, 0.46, 0.07, hat, [0, 0.38, 0.04], 32);
    box(g, [0.11, 0.12, 0.62], hat, [0, 0.66, 0], 0.04);
    box(g, [0.72, 0.3, 0.5], P.woodDark, [0, 0.15, 0], 0.03);
    cyl(g, 0.11, 0.11, 0.1, mat(0xf7f4ee), [0.44, 0.46, 0.1]).rotation.z = 1.2;
  },
  "vet-teletriage"(g) {
    // a puppy with a stethoscope
    const fur = 0xd9a066;
    ball(g, 0.3, fur, [0, 0.62, 0]);
    ball(g, 0.15, 0xf6e1c3, [0, 0.53, 0.24]).scale.set(1.1, 0.8, 0.9);
    ball(g, 0.05, P.black, [0, 0.57, 0.39], 10);
    for (const s of [-1, 1]) {
      ball(g, 0.04, P.black, [s * 0.11, 0.7, 0.27], 8);
      ball(g, 0.14, 0x9a6a40, [s * 0.28, 0.66, 0]).scale.set(0.55, 1.35, 0.7);
    }
    capsule(g, 0.19, 0.08, fur, [0, 0.2, 0]);
    torus(g, 0.2, 0.025, P.teal, [0, 0.38, 0.02]).rotation.x = Math.PI / 2;
    cyl(g, 0.075, 0.075, 0.05, metal(0xd5dde6), [0.1, 0.24, 0.22]).rotation.x = Math.PI / 2;
  },
};
