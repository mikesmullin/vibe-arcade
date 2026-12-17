// Desks, crates, plants, robots, chairs and other set dressing.
import { mat, glow, metal, box, cyl, ball, torus, group } from "../gfx/kit.js";
import { PALETTE as P } from "../config.js";

export function desk(parent, x, z, rot = 0) {
  const g = group(parent, [x, 0, z], rot);
  box(g, [1.5, 0.1, 0.8], P.wood, [0, 0.78, 0], 0.03);
  for (const [dx, dz] of [[-0.65, -0.3], [0.65, -0.3], [-0.65, 0.3], [0.65, 0.3]]) box(g, [0.08, 0.76, 0.08], P.woodDark, [dx, 0.38, dz], 0.02);
  return g;
}

export function monitor(parent, x, y, z, screen = 0x6ef2e8) {
  const g = group(parent, [x, y, z]);
  box(g, [0.62, 0.4, 0.05], P.black, [0, 0.32, 0], 0.02);
  box(g, [0.54, 0.32, 0.02], glow(screen, 0.9), [0, 0.32, 0.035], 0.01);
  box(g, [0.06, 0.14, 0.05], P.metal, [0, 0.07, -0.02], 0.01);
  box(g, [0.24, 0.03, 0.16], P.metal, [0, 0.015, 0], 0.01);
  return g;
}

export function crate(parent, x, y, z, size = 0.6, color = P.wood) {
  const g = group(parent, [x, y, z]);
  box(g, [size, size, size], color, [0, size / 2, 0], 0.04);
  box(g, [size * 1.02, size * 0.12, size * 1.02], P.woodDark, [0, size / 2, 0], 0.01);
  g.rotation.y = x * 1.7;
  return g;
}

export function plant(parent, x, z, scale = 1) {
  const g = group(parent, [x, 0, z]);
  g.scale.setScalar(scale);
  cyl(g, 0.24, 0.17, 0.36, 0xc96f4a, [0, 0.18, 0]);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28;
    const leaf = ball(g, 0.17, P.leaf, [Math.cos(a) * 0.14, 0.55 + (i % 3) * 0.14, Math.sin(a) * 0.14], 8);
    leaf.scale.set(0.6, 1.3, 0.6);
    leaf.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
  }
  return g;
}

export function chair(parent, x, z, rot = 0, color = 0x45506a) {
  const g = group(parent, [x, 0, z], rot);
  box(g, [0.55, 0.1, 0.55], color, [0, 0.45, 0]);
  box(g, [0.55, 0.6, 0.1], color, [0, 0.8, -0.25]);
  cyl(g, 0.05, 0.05, 0.4, P.metal, [0, 0.22, 0], 8);
  cyl(g, 0.28, 0.28, 0.05, P.black, [0, 0.03, 0], 12);
  return g;
}

/** A small rolling helper bot: shown per "automate ops" stack. */
export function rover(parent, x, z, color = P.teal) {
  const g = group(parent, [x, 0, z]);
  box(g, [0.5, 0.34, 0.6], mat(0xf4f1ea, { roughness: 0.35 }), [0, 0.32, 0], 0.12);
  ball(g, 0.2, color, [0, 0.62, 0.08]);
  box(g, [0.22, 0.08, 0.05], glow(0x6ef2e8, 2), [0, 0.64, 0.27], 0.02);
  for (const [dx, dz] of [[-0.28, -0.18], [0.28, -0.18], [-0.28, 0.18], [0.28, 0.18]]) cyl(g, 0.13, 0.13, 0.08, P.black, [dx, 0.13, dz], 12).rotation.z = Math.PI / 2;
  return g;
}

/** Articulated arm. Returns { object, update(t) }. */
export function robotArm(parent, x, y, z, color = P.orange) {
  const root = group(parent, [x, y, z]);
  cyl(root, 0.36, 0.44, 0.24, P.black, [0, 0.12, 0]);
  const yaw = group(root, [0, 0.24, 0]);
  const shoulder = group(yaw);
  box(shoulder, [0.2, 1.1, 0.2], color, [0, 0.55, 0]);
  const elbow = group(shoulder, [0, 1.1, 0]);
  ball(elbow, 0.16, metal(P.metal), [0, 0, 0]);
  box(elbow, [0.15, 0.95, 0.15], color, [0, 0.48, 0]);
  const wrist = group(elbow, [0, 0.95, 0]);
  ball(wrist, 0.11, metal(P.metal), [0, 0, 0]);
  const claw = torus(wrist, 0.1, 0.028, metal(P.metal), [0, 0.14, 0], Math.PI * 1.4);
  claw.rotation.z = -Math.PI * 0.2;
  const tip = ball(wrist, 0.045, glow(0x8fd8ff, 3), [0, 0.16, 0], 8);
  return {
    object: root,
    tip,
    update(t) {
      yaw.rotation.y = Math.sin(t * 0.7) * 0.5;
      shoulder.rotation.z = 0.35 + Math.sin(t * 1.1) * 0.14;
      elbow.rotation.z = 1.15 + Math.sin(t * 1.7) * 0.22;
      wrist.rotation.z = 0.8 + Math.sin(t * 3.1) * 0.25;
      tip.visible = Math.sin(t * 2.2) > 0;
    },
  };
}

export function moneyBag(parent, x, z, scale = 1) {
  const g = group(parent, [x, 0, z]);
  g.scale.setScalar(scale);
  ball(g, 0.38, 0xc9a066, [0, 0.34, 0]).scale.y = 0.95;
  cyl(g, 0.16, 0.1, 0.22, 0xc9a066, [0, 0.74, 0]);
  torus(g, 0.12, 0.03, P.woodDark, [0, 0.67, 0]).rotation.x = Math.PI / 2;
  cyl(g, 0.14, 0.14, 0.03, glow(P.amber, 0.35), [0, 0.36, 0.37]).rotation.x = Math.PI / 2;
  return g;
}

export function coin(parent, x, y, z, r = 0.16) {
  const c = cyl(parent, r, r, r * 0.28, mat(P.amber, { metalness: 0.8, roughness: 0.25, emissive: 0x6a4a00 }), [x, y, z], 18);
  c.rotation.x = Math.PI / 2;
  return c;
}
