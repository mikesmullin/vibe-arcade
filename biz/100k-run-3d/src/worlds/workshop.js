// BUILD: your garage workshop. Three prototypes = three MVP tiers.
import * as THREE from "three";
import { World, marker } from "./World.js";
import { mat, glow, metal, glass, box, cyl, ball, cone, torus, mesh, group } from "../gfx/kit.js";
import { signBoard, groundTexture, canvasTexture } from "../gfx/textures.js";
import { tree, mountains } from "../props/nature.js";
import { desk, monitor, crate, plant, chair, robotArm, rover } from "../props/furniture.js";
import { cardModel } from "../props/cards/index.js";
import { createFounder } from "../actors/character.js";
import { createCoachDrone } from "../actors/coachDrone.js";
import { popIn, tween, ease } from "../core/tween.js";
import { PALETTE as P } from "../config.js";

const TIERS = [
  { x: -3.7, label: "QUICK MVP", color: 0xf29a4a, size: 0.72 },
  { x: 0, label: "STANDARD", color: 0x5b8def, size: 0.98 },
  { x: 3.7, label: "POLISHED", color: 0xc99a2e, size: 1.2 },
];

function blueprint() {
  return canvasTexture(512, 320, (ctx, w, h) => {
    ctx.fillStyle = "#1f4a8a"; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(190,220,255,.25)";
    for (let x = 0; x < w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.strokeStyle = "#dcebff"; ctx.lineWidth = 4;
    ctx.strokeRect(50, 60, 150, 100); ctx.strokeRect(300, 150, 160, 110);
    ctx.beginPath(); ctx.arc(370, 80, 46, 0, 6.3); ctx.moveTo(200, 110); ctx.lineTo(300, 200); ctx.stroke();
    ctx.fillStyle = "#dcebff"; ctx.font = "700 34px Fredoka, sans-serif"; ctx.fillText("SHIP IT", 52, 270);
  }).tex;
}

export class WorkshopWorld extends World {
  constructor(opts) {
    super({ ...opts, sky: "indoor" });
    this.view = { target: [0, 1.9, -0.4], dist: 17.5, yaw: 0.0, pitch: 0.3 };
    this.ambience = "workshop";
    this.music = "workshop";
    this.tiers = [];
    this.cardId = null;
    this.build();
    this.setWeather("motes");
  }

  build() {
    const s = this.scene;
    const outside = mesh(new THREE.CircleGeometry(100, 48), mat(0x3a4a40), [0, -0.05, 0], s);
    outside.rotation.x = -Math.PI / 2;
    mountains(s, { radius: 110, count: 34, base: 0x473a66 });
    for (let i = 0; i < 14; i++) tree(s, -26 + i * 4, -16 - (i % 3) * 3, { scale: 1.2 });

    const planks = groundTexture("#8a5c3c", "#b98a5c", 3);
    box(s, [18, 0.3, 13], mat(0xffffff, { map: planks, roughness: 0.7 }), [0, -0.14, 0], 0.05);
    for (let i = -8; i <= 8; i++) box(s, [0.025, 0.012, 13], P.woodDark, [i * 1.06, 0.015, 0], 0);

    const brick = mat(0xffffff, { map: groundTexture("#9c5a4c", "#d08a70", 4, true), roughness: 0.95 });
    // back wall with a wide window onto the mountains
    box(s, [18, 1.4, 0.35], brick, [0, 0.7, -6.4], 0.04);
    box(s, [18, 0.9, 0.35], brick, [0, 5.95, -6.4], 0.04);
    for (const [x, w] of [[-6.6, 4.8], [6.6, 4.8]]) box(s, [w, 4.2, 0.35], brick, [x, 3.45, -6.4], 0.04);
    box(s, [8.5, 4.2, 0.05], glass(0xbfd8ff, 0.1), [0, 3.45, -6.45], 0.01);
    for (const x of [-4.2, -1.4, 1.4, 4.2]) box(s, [0.14, 4.2, 0.2], P.woodDark, [x, 3.45, -6.3], 0.02);
    for (const y of [1.45, 3.5, 5.45]) box(s, [8.5, 0.14, 0.24], P.woodDark, [0, y, -6.3], 0.02);
    box(s, [0.35, 6.4, 13], brick, [-9, 3.2, 0], 0.04);

    // pegboard of tools
    box(s, [0.1, 2.4, 4.4], 0xd9b88a, [-8.75, 3.3, -1.4], 0.03);
    const tools = [P.red, P.amber, P.teal, P.metal];
    for (let i = 0; i < 18; i++) {
      const y = 2.6 + (i % 3) * 0.75, z = -3.2 + (i / 3 | 0) * 0.74;
      box(s, [0.08, 0.5, 0.09], tools[i % 4], [-8.65, y, z], 0.03);
      box(s, [0.1, 0.14, 0.28], metal(P.metal), [-8.65, y + 0.28, z], 0.03);
    }
    // shelves of crates and gadgets
    for (const y of [2.2, 3.6]) {
      box(s, [3.8, 0.12, 0.8], P.woodDark, [6.7, y, -5.85], 0.03);
      for (let i = 0; i < 5; i++) {
        if (i % 2) crate(s, 5.2 + i * 0.75, y + 0.06, -5.85, 0.52, i % 4 === 1 ? P.wood : 0xb98a5c);
        else cyl(s, 0.2, 0.2, 0.55, tools[(i + (y > 3 ? 1 : 0)) % 4], [5.2 + i * 0.75, y + 0.34, -5.85], 16);
      }
    }
    const sign = signBoard(3.6, 0.8, "GARAGE No. 1", { bg: "#2b2440", fg: "#8ff0e8", size: 70 });
    sign.position.set(-6.4, 5.2, -6.15);
    s.add(sign);
    const poster = mesh(new THREE.PlaneGeometry(2.8, 1.75), mat(0xffffff, { map: blueprint() }), [-6.4, 3.1, -6.18], s);
    poster.castShadow = false;

    // main bench with the "idea" hologram
    box(s, [4.6, 0.18, 1.6], 0xd9a870, [0, 1.15, -3.5], 0.05);
    for (const [x, z] of [[-2.1, -4.1], [2.1, -4.1], [-2.1, -2.9], [2.1, -2.9]]) box(s, [0.16, 1.1, 0.16], P.woodDark, [x, 0.55, z], 0.03);
    cyl(s, 0.6, 0.7, 0.14, mat(0x2a3048, { metalness: 0.5, roughness: 0.3 }), [0, 1.31, -3.5], 32);
    this.holo = group(s, [0, 1.75, -3.5]);
    const beam = mesh(new THREE.CylinderGeometry(0.85, 0.55, 1.5, 32, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x4fd8ff, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), [0, 2.1, -3.5], s);
    beam.castShadow = beam.receiveShadow = false;
    this.arm = robotArm(s, 1.8, 1.24, -3.7);
    this.arm.object.rotation.y = Math.PI * 0.1;
    this.arm2 = robotArm(s, -1.8, 1.24, -3.7, P.teal);

    // desk corner
    desk(s, 6.8, -2.2, -0.7);
    monitor(s, 6.6, 0.84, -2.35).rotation.y = -0.7;
    monitor(s, 7.2, 0.84, -1.9, P.pink).rotation.y = -1.0;
    chair(s, 6.2, -1.3, 2.4);
    plant(s, 8, 0.6, 1.5);
    plant(s, -7.8, -5.2, 1.8);
    crate(s, -7.6, 0, 1.8, 0.9);
    crate(s, -7.5, 0.9, 1.7, 0.65, 0xb98a5c);
    crate(s, -6.5, 0, 2.5, 0.7);
    this.helper = rover(s, 5.4, 2.2);

    // hanging lamps
    for (const x of [-4, 0, 4]) {
      cyl(s, 0.015, 0.015, 1.5, P.black, [x, 6.0, -1.4], 6);
      cone(s, 0.55, 0.4, 0x2f3a5a, [x, 5.15, -1.4], 20);
      ball(s, 0.16, glow(0xffd9a0, 2.6), [x, 4.98, -1.4], 10);
      const l = new THREE.PointLight(0xffc47a, 14, 11, 1.7);
      l.position.set(x, 4.7, -1.2);
      s.add(l);
    }

    // the three build tiers on the floor, in front
    TIERS.forEach((tier, i) => {
      const g = group(s, [tier.x, 0, 0.9]);
      cyl(g, 1.0, 1.15, 0.28, 0x3a3150, [0, 0.14, 0], 40);
      cyl(g, 0.55, 0.65, 0.8, mat(0x4a4064, { roughness: 0.4 }), [0, 0.68, 0], 32);
      cyl(g, 0.78, 0.78, 0.1, mat(tier.color, { metalness: 0.5, roughness: 0.3 }), [0, 1.13, 0], 40);
      const model = group(g, [0, 1.2, 0]);
      const sign = signBoard(2.0, 0.5, tier.label, { size: 48 });
      sign.position.set(0, 0.42, 1.2);
      sign.rotation.x = -0.4;
      g.add(sign);
      if (i === 0) for (let k = 0; k < 3; k++) box(g, [0.36, 0.05, 0.1], P.stone, [-0.5 + k * 0.45, 0.32, 0.7], 0.01).rotation.y = k;
      if (i === 2) for (let k = 0; k < 10; k++) ball(g, 0.055, glow(P.amber, 2), [Math.cos(k / 10 * 6.283) * 0.98, 0.31, Math.sin(k / 10 * 6.283) * 0.98], 8);
      const ring = marker(g, 1.42);
      ring.position.y = 0.04;
      this.pickable(g, "tier", i);
      this.anchors.push({ id: `tier-${i}`, pos: new THREE.Vector3(tier.x, 3.0, 0.9) });
      this.tiers.push({ g, model, ring, ...tier });
    });

    this.founder = createFounder();
    this.founder.object.position.set(-2.9, 0, -2.5);
    this.founder.object.rotation.y = 1.9;
    this.founder.setAnim("work");
    s.add(this.founder.object);
    this.drone = createCoachDrone();
    this.drone.object.position.set(3.4, 2.7, -1.8);
    s.add(this.drone.object);

    let spark = 0;
    this.every((dt, t) => {
      this.founder.update(dt);
      this.drone.update(dt);
      this.arm.update(t);
      this.arm2.update(t + 2.4);
      this.holo.rotation.y += dt * 0.7;
      this.holo.position.y = 1.75 + Math.sin(t * 1.6) * 0.08;
      this.helper.position.x = 5.4 + Math.sin(t * 0.5) * 1.6;
      this.helper.rotation.y = Math.cos(t * 0.5) > 0 ? Math.PI / 2 : -Math.PI / 2;
      for (const tier of this.tiers) tier.model.rotation.y = Math.sin(t * 0.6 + tier.x) * 0.7;
      spark -= dt;
      if (spark < 0) {
        spark = 0.4 + Math.random() * 1.2;
        this.fx.burst(new THREE.Vector3((Math.random() < 0.5 ? -1 : 1) * 0.75, 1.55, -3.4), { color: 0xffb45c, count: 14, speed: 2.2, life: 0.55, size: 0.12 });
      }
    });
  }

  sync(session) {
    const id = session.game?.state.committed;
    if (!id || id === this.cardId) return;
    this.cardId = id;
    this.holo.clear();
    const big = cardModel(id);
    big.scale.setScalar(1.35);
    this.holo.add(big);
    popIn(this.holo);
    this.tiers.forEach((tier, i) => {
      tier.model.clear();
      const m = cardModel(id);
      m.scale.setScalar(tier.size);
      tier.model.add(m);
    });
  }

  highlight({ hover = null, coach = null } = {}) {
    this.tiers.forEach((tier, i) => {
      tier.ring.visible = i === hover || i === coach;
      tier.ring.material.color.set(i === coach && i !== hover ? 0x6ef2e8 : 0xffd36b).multiplyScalar(1.6);
    });
  }
}
