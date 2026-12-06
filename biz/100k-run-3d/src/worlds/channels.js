// The five marketing channels as places in the district.
// Each builder returns { grow(level), burst(fx) } for campaign feedback.
import * as THREE from "three";
import { mat, glow, metal, glass, box, cyl, ball, cone, torus, mesh, group } from "../gfx/kit.js";
import { signBoard, canvasTexture, fitText, stripes } from "../gfx/textures.js";
import { tree, bush, stringLights } from "../props/nature.js";
import { desk, monitor, crate, chair, coin } from "../props/furniture.js";
import { createCharacter } from "../actors/character.js";
import { PALETTE as P } from "../config.js";

/** Cold outbound: a call pod throwing paper planes. */
function cold(g, every) {
  box(g, [3, 0.12, 2.4], 0x45557a, [0, 0.06, 0], 0.03);
  desk(g, 0, 0.1);
  monitor(g, -0.3, 0.84, 0);
  const caller = createCharacter({ headset: P.teal, shirt: P.blue });
  caller.object.position.set(0, 0, -0.55);
  caller.object.userData.baseY = 0.12;
  caller.setAnim("talk");
  g.add(caller.object);
  cyl(g, 0.05, 0.05, 2.8, P.metal, [1.25, 1.4, -0.9], 8);
  for (let i = 0; i < 3; i++) torus(g, 0.2 + i * 0.18, 0.022, glow(P.teal, 1.8), [1.25, 2.85, -0.9], Math.PI * 0.6).rotation.z = Math.PI * 0.2;
  const planes = [];
  for (let i = 0; i < 4; i++) {
    const plane = group(g);
    cone(plane, 0.11, 0.42, 0xf7f4ee, [0, 0, 0], 3).rotation.x = Math.PI / 2;
    planes.push(plane);
  }
  every((dt, t) => {
    caller.update(dt);
    planes.forEach((p, i) => {
      const a = t * 0.9 + i * 1.57;
      p.position.set(Math.cos(a) * 1.7, 2.1 + Math.sin(a * 2) * 0.35, Math.sin(a) * 1.2);
      p.rotation.y = -a;
    });
  });
}

/** Paid ads: a lit billboard that shows your business name. */
function ads(g, every) {
  for (const x of [-1.1, 1.1]) cyl(g, 0.11, 0.14, 2.2, metal(P.metal), [x, 1.1, 0], 10);
  let name = "YOUR AD HERE";
  const paint = (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#ff6f91"); grad.addColorStop(1, "#ffc75f");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2b1d3a";
    fitText(ctx, name, w / 2, h * 0.42, w - 40, h * 0.66, 66);
    ctx.font = "600 28px Nunito, sans-serif";
    ctx.fillText("try it today →", w / 2, h - 30);
  };
  const board = canvasTexture(512, 256, paint);
  box(g, [3.4, 1.8, 0.16], 0x2f2a44, [0, 2.9, 0], 0.05);
  mesh(new THREE.PlaneGeometry(3.15, 1.57), mat(0xffffff, { map: board.tex, emissive: 0xffffff, emissiveMap: board.tex, emissiveIntensity: 0.45 }), [0, 2.9, 0.09], g);
  for (const x of [-1.2, 0, 1.2]) {
    box(g, [0.12, 0.1, 0.34], P.black, [x, 3.9, 0.2], 0.02);
    ball(g, 0.07, glow(0xfff0c0, 3), [x, 3.85, 0.38], 8);
  }
  for (let i = 0; i < 3; i++) coin(g, -0.9 + i * 0.35, 0.18, 0.7, 0.18);
  return { setName(next) { if (next !== name) { name = next; board.redraw(); } } };
}

/** Content / SEO: a garden that grows with every dollar planted. */
function seo(g, every) {
  cyl(g, 1.7, 1.85, 0.2, 0x7a5236, [0, 0.1, 0], 32);
  const leaf = mat(0x56b567);
  const trunk = tree(g, 0, -0.2, { kind: "round", scale: 0.75, leaf });
  const sprouts = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 6.283;
    const s = group(g, [Math.cos(a) * 1.25, 0.2, Math.sin(a) * 1.1]);
    cyl(s, 0.025, 0.03, 0.34, 0x3f8a4a, [0, 0.17, 0], 6);
    ball(s, 0.11, glow([P.pink, P.amber, P.purple, 0xffffff][i % 4], 0.35), [0, 0.38, 0], 8);
    s.scale.setScalar(0.45);
    sprouts.push(s);
  }
  for (let i = 0; i < 4; i++) box(g, [0.55, 0.12, 0.4], [P.red, P.blue, P.amber, P.green][i], [1.25, 0.28 + i * 0.12, 0.85], 0.02).rotation.y = i * 0.25;
  return {
    grow(level) {
      trunk.scale.setScalar(0.75 + level * 0.85);
      sprouts.forEach((s, i) => s.scale.setScalar(i / 14 < level ? 1.15 : 0.45));
    },
  };
}

/** Communities: friends around a campfire. */
function community(g, every) {
  cyl(g, 1.85, 1.85, 0.08, 0xb99a72, [0, 0.04, 0], 32);
  for (let i = 0; i < 5; i++) cyl(g, 0.09, 0.09, 0.75, P.woodDark, [0, 0.18, 0], 8).rotation.set(Math.PI / 2 - 0.25, i * 1.26, 0, "YXZ");
  const flames = [0xff7a3c, 0xffb43c, 0xffe27a].map((c, i) => cone(g, 0.28 - i * 0.07, 0.8 - i * 0.14, glow(c, 2), [0, 0.55 - i * 0.04, i * 0.05], 8));
  for (const f of flames) f.castShadow = false;
  const light = new THREE.PointLight(0xff9a4a, 8, 7, 1.8);
  light.position.set(0, 1.0, 0);
  g.add(light);
  const friends = [0.5, 2.2, 3.9, 5.4].map((a) => {
    const c = createCharacter();
    c.object.position.set(Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3);
    c.object.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));
    c.object.scale.setScalar(0.88);
    cyl(g, 0.2, 0.22, 0.28, P.wood, [Math.cos(a) * 1.33, 0.14, Math.sin(a) * 1.33], 10);
    c.setAnim("sit");
    g.add(c.object);
    return c;
  });
  every((dt, t) => {
    for (const f of friends) f.update(dt);
    friends[Math.floor(t / 3) % 4].setAnim("talk");
    friends[(Math.floor(t / 3) + 3) % 4].setAnim("sit");
    flames.forEach((f, i) => f.scale.set(1, 1 + Math.sin(t * 9 + i * 2) * 0.18, 1));
    light.intensity = 8 + Math.sin(t * 11) * 1.5;
  });
}

/** Marketplaces: a listing arcade full of parcels. */
function market(g, every) {
  box(g, [3.1, 0.12, 2.4], 0x8a6a9a, [0, 0.06, 0], 0.03);
  box(g, [2.8, 2.0, 0.2], 0xf2e2c8, [0, 1.12, -0.9], 0.04);
  const awning = mesh(new THREE.BoxGeometry(3, 0.1, 1.3), new THREE.MeshStandardMaterial({ map: stripes("#9d7be0", "#fff4e0", 10) }), [0, 2.2, -0.35], g);
  awning.rotation.x = 0.25;
  const sign = signBoard(2.4, 0.55, "LISTINGS ★★★★★", { size: 44 });
  sign.position.set(0, 2.65, -0.85);
  g.add(sign);
  for (const y of [0.8, 1.45]) {
    box(g, [2.4, 0.07, 0.4], P.wood, [0, y, -0.65], 0.02);
    for (let i = 0; i < 6; i++) box(g, [0.26, 0.3, 0.26], [P.red, P.teal, P.amber, P.blue, P.green, P.pink][(i + (y > 1 ? 2 : 0)) % 6], [-0.95 + i * 0.38, y + 0.19, -0.65], 0.03);
  }
  crate(g, -1.0, 0.12, 0.4, 0.55);
  crate(g, 1.05, 0.12, 0.2, 0.45);
  crate(g, 1.0, 0.57, 0.2, 0.32, P.amber);
}

export const CHANNEL_SITES = {
  cold:      { pos: [-10.2, 1.0], rot: 0.5,  build: cold,      color: 0x45c3c0, icon: "📞" },
  ads:       { pos: [-6.6, -5.4], rot: 0.3,  build: ads,       color: 0xff6f91, icon: "📢" },
  seo:       { pos: [9.9, 1.2],   rot: -0.4, build: seo,       color: 0x59c58a, icon: "🌱" },
  community: { pos: [-5.4, 5.6],  rot: 0.2,  build: community, color: 0xf29a4a, icon: "🔥" },
  market:    { pos: [6.8, -5.2],  rot: -0.3, build: market,    color: 0x9d7be0, icon: "🛍️" },
};
