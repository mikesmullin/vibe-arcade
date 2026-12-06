// Stylised rounded people with a tiny pose system:
// idle | walk | wave | cheer | work | sit | slump | talk
import * as THREE from "three";
import { mat, ball, capsule, box, cyl, torus, group, glow } from "../gfx/kit.js";

const SKIN = [0xffd7b5, 0xf0bc94, 0xd09a72, 0xa87150, 0x7d5038];
const HAIR = [0x2b2024, 0x5a3726, 0x9a5b2e, 0xe0b25a, 0x8f8f99, 0xc2503a];
const SHIRT = [0x5b8def, 0xe5645a, 0x59c58a, 0xf0b543, 0x9d7be0, 0x45c3c0, 0xf28bb0, 0xf2f0ea];
const PANTS = [0x33405c, 0x4a3b52, 0x2f4f4a, 0x59473a, 0x2b2b36];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function createCharacter(look = {}) {
  const l = {
    skin: pick(SKIN), hair: pick(HAIR), shirt: pick(SHIRT), pants: pick(PANTS),
    style: pick(["short", "bob", "bun", "spiky", "cap"]), ...look,
  };
  const root = new THREE.Group();
  const body = group(root);           // bobs and leans

  const legs = [-1, 1].map((side) => {
    const hip = group(body, [side * 0.13, 0.48, 0]);
    capsule(hip, 0.095, 0.24, l.pants, [0, -0.2, 0]);
    box(hip, [0.2, 0.11, 0.3], 0x2b2630, [0, -0.43, 0.04], 0.05);
    return hip;
  });

  const torso = group(body, [0, 0.48, 0]);
  capsule(torso, 0.25, 0.18, l.shirt, [0, 0.27, 0]).scale.z = 0.8;

  const arms = [-1, 1].map((side) => {
    const shoulder = group(torso, [side * 0.29, 0.44, 0]);
    capsule(shoulder, 0.075, 0.26, l.shirt, [side * 0.015, -0.17, 0]);
    ball(shoulder, 0.082, l.skin, [side * 0.02, -0.4, 0], 10);
    return shoulder;
  });

  const head = group(torso, [0, 0.82, 0]);
  ball(head, 0.29, l.skin, [0, 0, 0], 24);
  const eyes = [-1, 1].map((side) => ball(head, 0.037, 0x241c28, [side * 0.105, 0.01, 0.268], 10));
  for (const side of [-1, 1]) ball(head, 0.045, mat(0xff8f8f, { transparent: true, opacity: 0.45 }), [side * 0.175, -0.07, 0.225], 8).scale.z = 0.4;
  const mouth = torus(head, 0.052, 0.012, 0x7a3a40, [0, -0.085, 0.274], Math.PI);
  mouth.rotation.z = Math.PI;

  const hair = group(head);
  const cap = (r, color, y = 0.035) => {
    const m = ball(hair, r, color, [0, y, -0.03], 20);
    m.scale.set(1.02, 0.92, 1);
    return m;
  };
  const dome = (color) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.305, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), mat(color));
    m.rotation.x = -0.25; m.castShadow = true; hair.add(m);
  };
  if (l.style === "short") dome(l.hair);
  if (l.style === "bob") { dome(l.hair); cap(0.27, l.hair, -0.01).position.z = -0.1; }
  if (l.style === "bun") { dome(l.hair); ball(hair, 0.13, l.hair, [0, 0.3, -0.1]); }
  if (l.style === "spiky") { dome(l.hair); for (let i = -2; i <= 2; i++) { const s = cyl(hair, 0, 0.07, 0.18, l.hair, [i * 0.08, 0.3 - Math.abs(i) * 0.025, -0.02], 6); s.rotation.z = -i * 0.3; } }
  if (l.style === "cap") { dome(l.capColor ?? l.shirt); box(hair, [0.3, 0.04, 0.2], l.capColor ?? l.shirt, [0, 0.14, 0.3], 0.02); }

  if (l.glasses) {
    for (const side of [-1, 1]) torus(head, 0.075, 0.012, 0x2b2630, [side * 0.105, 0.01, 0.285]);
    box(head, [0.06, 0.015, 0.015], 0x2b2630, [0, 0.02, 0.29], 0);
  }
  if (l.headset) {
    torus(head, 0.31, 0.02, 0x2b2630, [0, 0.02, 0], Math.PI);
    ball(head, 0.07, glow(l.headset, 0.5), [0.3, 0, 0.02], 10);
  }
  if (l.tie) box(torso, [0.07, 0.24, 0.03], l.tie, [0, 0.3, 0.2], 0.01);
  if (l.apron) box(torso, [0.34, 0.36, 0.05], l.apron, [0, 0.17, 0.19], 0.02);
  if (l.backpack) box(torso, [0.32, 0.38, 0.18], l.backpack, [0, 0.27, -0.26], 0.07);

  let anim = "idle";
  let walk = null;      // { to: Vector3, speed, done }
  let clock = Math.random() * 10;
  let blink = 2 + Math.random() * 3;
  const baseY = () => root.userData.baseY ?? 0;

  const api = {
    object: root,
    head,
    setAnim(next) { anim = next; return api; },
    get anim() { return anim; },
    walkTo(x, z, { speed = 2.6, then = "idle", done } = {}) {
      walk = { to: new THREE.Vector3(x, root.position.y, z), speed, then, done };
      anim = "walk";
    },
    update(dt) {
      clock += dt;
      blink -= dt;
      if (blink < 0) blink = 2 + Math.random() * 4;
      for (const e of eyes) e.scale.y = blink < 0.12 ? 0.15 : 1;

      if (walk) {
        const d = walk.to.clone().sub(root.position);
        d.y = 0;
        const dist = d.length();
        if (dist < 0.08) {
          anim = walk.then;
          const { done } = walk;
          walk = null;
          done?.();
        } else {
          root.position.addScaledVector(d.normalize(), Math.min(dist, walk.speed * dt));
          const want = Math.atan2(d.x, d.z);
          root.rotation.y += Math.atan2(Math.sin(want - root.rotation.y), Math.cos(want - root.rotation.y)) * Math.min(1, dt * 12);
        }
      }

      // reset, then layer the current pose
      body.position.y = 0; body.rotation.set(0, 0, 0); torso.rotation.set(0, 0, 0);
      head.rotation.set(0, 0, 0); mouth.scale.set(1, 1, 1);
      for (const j of [...arms, ...legs]) j.rotation.set(0, 0, 0);
      arms[0].rotation.z = -0.12; arms[1].rotation.z = 0.12;
      const s = Math.sin(clock * 9);
      if (anim === "walk") {
        legs[0].rotation.x = s * 0.65; legs[1].rotation.x = -s * 0.65;
        arms[0].rotation.x = -s * 0.55; arms[1].rotation.x = s * 0.55;
        body.position.y = Math.abs(Math.cos(clock * 9)) * 0.045;
      } else if (anim === "cheer") {
        body.position.y = Math.abs(Math.sin(clock * 6)) * 0.28;
        arms[0].rotation.z = -2.6 - s * 0.12; arms[1].rotation.z = 2.6 + s * 0.12;
      } else if (anim === "wave") {
        arms[1].rotation.z = 2.5 + Math.sin(clock * 8) * 0.3;
        head.rotation.z = 0.08;
      } else if (anim === "work") {
        arms[1].rotation.x = -1.2 + Math.sin(clock * 10) * 0.45;
        arms[0].rotation.x = -1.0;
        torso.rotation.x = 0.14; head.rotation.x = 0.18;
      } else if (anim === "sit" || anim === "slump") {
        body.position.y = -0.22;
        legs[0].rotation.x = legs[1].rotation.x = -1.45;
        arms[0].rotation.x = arms[1].rotation.x = -0.55;
        if (anim === "slump") { torso.rotation.x = 0.42; head.rotation.x = 0.35; mouth.scale.y = -0.6; }
      } else if (anim === "talk") {
        arms[1].rotation.x = -0.7 + Math.sin(clock * 3.2) * 0.3;
        head.rotation.y = Math.sin(clock * 1.7) * 0.18;
        mouth.scale.y = 1 + Math.max(0, Math.sin(clock * 11)) * 0.9;
      } else {
        torso.rotation.z = Math.sin(clock * 1.3) * 0.015;
        head.rotation.y = Math.sin(clock * 0.55) * 0.28;
        body.position.y = Math.sin(clock * 2.2) * 0.008;
      }
      root.position.y = baseY();
    },
  };
  return api;
}

/** The player character. */
export const createFounder = () =>
  createCharacter({ skin: 0xf0bc94, hair: 0x3a2a26, shirt: 0xff8a4c, pants: 0x33405c, style: "spiky", backpack: 0x3f5f8f, glasses: true });
