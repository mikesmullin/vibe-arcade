// "Pip", the floating coach robot.
import { mat, glow, metal, ball, box, cyl, torus, group } from "../gfx/kit.js";

export function createCoachDrone() {
  const root = group();
  const body = group(root);
  ball(body, 0.3, mat(0xf4f1ea, { roughness: 0.3 }), [0, 0, 0], 24).scale.y = 0.92;
  box(body, [0.38, 0.22, 0.12], mat(0x1b2036, { roughness: 0.2 }), [0, 0.02, 0.23], 0.06);
  const eyes = [-1, 1].map((s) => ball(body, 0.037, glow(0x6ef2e8, 2.4), [s * 0.085, 0.03, 0.295], 10));
  for (const s of [-1, 1]) cyl(body, 0.08, 0.08, 0.07, 0xffb347, [s * 0.31, 0, 0], 16).rotation.z = Math.PI / 2;
  cyl(body, 0.012, 0.012, 0.16, metal(0x9aa6b2), [0, 0.34, 0], 8);
  const tip = ball(body, 0.045, glow(0xffc75a, 2), [0, 0.43, 0], 10);
  const ring = torus(root, 0.2, 0.02, glow(0x6ef2e8, 1.2), [0, -0.42, 0]);
  ring.rotation.x = Math.PI / 2;
  ring.castShadow = false;

  let clock = 0, excited = 0;
  return {
    object: root,
    excite() { excited = 1; },
    update(dt) {
      clock += dt;
      excited = Math.max(0, excited - dt);
      body.position.y = Math.sin(clock * 2.1) * 0.08;
      body.rotation.y = Math.sin(clock * 0.7) * 0.35 + excited * excited * Math.PI * 4;
      ring.position.y = -0.42 + body.position.y * 0.5;
      ring.scale.setScalar(1 + Math.sin(clock * 4) * 0.08);
      tip.scale.setScalar(1 + Math.max(0, Math.sin(clock * 5)) * 0.35);
      for (const e of eyes) e.scale.y = clock % 4 < 0.12 ? 0.2 : 1;
    },
  };
}
