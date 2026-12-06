// GO-TO-MARKET: your HQ, five channel sites, and customers walking between them.
// HQ grows with MRR, seasons follow the calendar, hires and bots move in.
import * as THREE from "three";
import { World, marker } from "./World.js";
import { CHANNEL_SITES } from "./channels.js";
import { mat, glow, metal, glass, box, cyl, ball, cone, torus, mesh, group } from "../gfx/kit.js";
import { signBoard, groundTexture } from "../gfx/textures.js";
import { tree, bush, meadow, mountains, house, lampPost, cloud, stringLights } from "../props/nature.js";
import { rover, plant, coin, crate } from "../props/furniture.js";
import { cardModel } from "../props/cards/index.js";
import { createCharacter, createFounder } from "../actors/character.js";
import { createCoachDrone } from "../actors/coachDrone.js";
import { Crowd } from "../actors/crowd.js";
import { popIn, tween } from "../core/tween.js";
import { PALETTE as P, QUAD_COLOR } from "../config.js";
import { CHANNELS, CARD_BY_ID, HIRING, TARGET_MRR } from "../../../100k-run/src/data.js";
import { money } from "../../../100k-run/src/engine.js";

const SEASONS = [
  // [months of year], sky, grass, leaf, blossom leaf, weather
  { sky: "morning", grass: 0x8ec96a, leaf: 0x5fae5c, alt: 0xffabc4, weather: "petals" },   // spring
  { sky: "noon",    grass: 0x77bd55, leaf: 0x3f9449, alt: 0x59a84e, weather: null },       // summer
  { sky: "autumn",  grass: 0xb5a44e, leaf: 0xd9772e, alt: 0xe8b13a, weather: "leaves" },   // autumn
  { sky: "winter",  grass: 0xc3cfe6, leaf: 0x567d7c, alt: 0xdfe8f2, weather: "snow" },     // winter
];
export const seasonOf = (month) => Math.floor(((month - 1) % 12) / 3);

const HIRE_LOOK = {
  growth: { shirt: P.pink, headset: P.pink },
  sales: { shirt: 0x2f3a5a, tie: P.red, style: "short" },
  ops: { shirt: P.teal, glasses: true, style: "cap" },
};
const HIRE_SPOT = { growth: [-3.2, 1.7], sales: [3.2, 1.7], ops: [4.2, 0.2] };
const DOOR = [0, 1.9];

export class DistrictWorld extends World {
  constructor(opts) {
    super({ ...opts, sky: "morning" });
    this.view = { target: [0, 2.4, 0.2], dist: 29, yaw: 0, pitch: 0.43 };
    this.ambience = "town";
    this.music = "district";
    this.sites = {};
    this.state = { floors: 0, cardId: null, season: -1, residents: 0 };
    this.build();
  }

  build() {
    const s = this.scene;
    this.grassMat = new THREE.MeshStandardMaterial({ map: groundTexture("#e4e4e4", "#ffffff", 30), roughness: 1 });
    const ground = mesh(new THREE.CircleGeometry(120, 64), this.grassMat, [0, 0, 0], s);
    ground.rotation.x = -Math.PI / 2;

    // plaza + paths to every channel
    const paving = mat(0xffffff, { map: groundTexture("#b8a894", "#e8dcc8", 3, true), roughness: 0.95 });
    const plaza = mesh(new THREE.CircleGeometry(4.6, 48), paving, [0, 0.02, 0.6], s);
    plaza.rotation.x = -Math.PI / 2;
    for (const site of Object.values(CHANNEL_SITES)) {
      const [x, z] = site.pos;
      const len = Math.hypot(x, z - 0.6);
      const path = box(s, [1.1, 0.04, len], 0xcdbb9c, [x / 2, 0.02, (z + 0.6) / 2], 0.01);
      path.rotation.y = Math.atan2(x, z - 0.6);
      path.castShadow = false;
    }
    // street out front
    box(s, [70, 0.05, 2.6], 0x4a4a58, [0, 0.015, 10.2], 0).castShadow = false;
    for (let i = -16; i <= 16; i++) box(s, [0.9, 0.02, 0.12], 0xf2d98a, [i * 2.1, 0.05, 10.2], 0).castShadow = false;
    this.cars = [P.red, P.blue, P.amber].map((color, i) => {
      const car = group(s, [0, 0, 9.65 + (i % 2) * 1.1]);
      box(car, [1.5, 0.4, 0.8], color, [0, 0.42, 0], 0.16);
      box(car, [0.8, 0.34, 0.74], glass(0xdff4ff, 0.8), [-0.1, 0.75, 0], 0.12);
      for (const x of [-0.48, 0.48]) for (const z of [-0.4, 0.4]) cyl(car, 0.2, 0.2, 0.12, P.black, [x, 0.2, z], 14).rotation.x = Math.PI / 2;
      car.userData = { x: i * 18 - 20, speed: (i % 2 ? -1 : 1) * (3 + i) };
      return car;
    });

    mountains(s, { radius: 130, count: 36, base: 0x6a78a8 });
    this.leaf = new THREE.MeshStandardMaterial({ roughness: 0.8 });
    this.leafAlt = new THREE.MeshStandardMaterial({ roughness: 0.8 });
    this.meadow = meadow(s, { count: 700, inner: 13.5, outer: 34, seed: 8 });
    this.meadow.tufts.material = this.leaf;
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * 6.283;
      const r = 17 + ((i * 29) % 16);
      const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.85;
      if (z > 7) continue;
      tree(s, x, z, { kind: i % 3 ? "round" : "pine", scale: 0.8 + (i % 4) * 0.2, leaf: i % 5 ? this.leaf : this.leafAlt });
    }
    for (let i = 0; i < 12; i++) {
      const x = -27.5 + i * 5;
      house(s, x, -15 - (i % 3) * 2, { w: 3, h: 2 + (i % 4) * 0.7, wall: [0xf2dcc0, 0xd8e4ee, 0xeccfc4][i % 3], roof: [P.red, 0x4f6fb0, 0x3f8f7a, P.purple][i % 4], lit: i % 3 === 0 });
    }
    for (const [x, z] of [[-4.4, 2.8], [4.4, 2.8], [-3.6, -2.6], [3.6, -2.6]]) bush(s, x, z, this.leafAlt, 1.1);
    for (const x of [-12, -2.6, 2.6, 12]) lampPost(s, x, 8.4);
    this.clouds = [[-30, 17, -38, 1.5], [4, 20, -48, 2], [30, 15, -32, 1.2]].map(([x, y, z, k]) => cloud(s, x, y, z, k));

    // HQ
    this.hq = group(s, [0, 0, -0.9]);
    this.hq.scale.setScalar(1.22);
    this.floorGroup = group(this.hq);
    this.roof = group(this.hq);
    box(this.roof, [3.6, 0.24, 3.0], 0x3a3150, [0, 0.12, 0], 0.07);
    for (const x of [-1.2, 1.2]) box(this.roof, [0.7, 0.3, 0.5], P.stone, [x, 0.38, -0.8], 0.05);
    this.roofModel = group(this.roof, [0, 0.34, 0.1]);
    this.hqSign = signBoard(2.7, 0.34, "HQ", { bg: "#2b2440", fg: "#ffd98a", size: 34 });
    this.hqSign.position.set(0, 1.12, 1.48);
    this.hq.add(this.hqSign);
    this.pickable(this.hq, "hq", 0);

    // goal tower: a glass tube that fills toward $100K MRR
    const tower = group(s, [3.6, 0, -2.4]);
    cyl(tower, 0.75, 0.9, 0.4, P.stoneDark, [0, 0.2, 0], 32);
    cyl(tower, 0.42, 0.42, 6, glass(0xcdeeff, 0.22), [0, 3.4, 0], 24);
    for (let i = 1; i <= 4; i++) torus(tower, 0.45, 0.035, metal(i === 4 ? P.amber : P.metal), [0, 0.4 + i * 1.5, 0]).rotation.x = Math.PI / 2;
    this.fill = cyl(tower, 0.34, 0.34, 1, glow(P.green, 0.9), [0, 0.4, 0], 24);
    this.fillLevel = 0;
    this.fillGoal = 0;
    this.flag = group(tower, [0, 6.4, 0]);
    cyl(this.flag, 0.03, 0.03, 1.1, metal(P.metal), [0, 0.55, 0], 8);
    box(this.flag, [0.7, 0.42, 0.04], glow(P.amber, 0.5), [0.36, 0.86, 0], 0.02);
    this.pickable(tower, "goal", 0);
    this.anchors.push({ id: "goal", pos: new THREE.Vector3(3.6, 7.9, -2.4) });

    // channel sites
    for (const ch of CHANNELS) {
      const def = CHANNEL_SITES[ch.id];
      const g = group(s, [def.pos[0], 0, def.pos[1]], def.rot);
      const extra = def.build(g, (fn) => this.every(fn)) ?? {};
      const ring = marker(g, 2.35);
      ring.position.y = 0.14;
      this.pickable(g, "channel", ch.id);
      this.anchors.push({ id: `channel-${ch.id}`, pos: new THREE.Vector3(def.pos[0], ch.id === "ads" ? 4.8 : 3.5, def.pos[1]) });
      this.sites[ch.id] = { g, ring, ...def, ...extra };
    }

    // dealing desk: one parcel per open pipeline deal
    this.pipeline = group(s, [2.9, 0, 4.3]);
    box(this.pipeline, [3.2, 0.16, 1.1], P.woodDark, [0, 0.5, 0], 0.04);
    for (const x of [-1.4, 1.4]) box(this.pipeline, [0.14, 0.5, 0.8], P.woodDark, [x, 0.25, 0], 0.02);
    this.parcels = group(this.pipeline, [0, 0.6, 0]);
    this.pipeline.visible = false;
    this.anchors.push({ id: "pipeline", pos: new THREE.Vector3(2.9, 2.0, 4.3) });
    this.pickable(this.pipeline, "pipeline", 0);

    this.rovers = [0, 1, 2].map((i) => {
      const r = rover(s, 0, 0, [P.teal, P.purple, P.orange][i]);
      r.visible = false;
      return r;
    });
    this.rival = group(s, [12.6, 0, -9.2], -0.5);
    house(this.rival, 0, 0, { wall: 0x4a3038, roof: 0xb02a2a, h: 2.4 });
    const rivalSign = signBoard(2.2, 0.5, "RIVAL INC.", { bg: "#b02a2a", fg: "#ffffff", size: 48 });
    rivalSign.position.set(0, 3.9, 0.4);
    this.rival.add(rivalSign);
    this.rival.visible = false;

    this.crowd = new Crowd(s);
    this.staff = new Crowd(s);
    this.hired = {};
    this.founder = createFounder();
    this.founder.object.position.set(-1.5, 0, 2.5);
    s.add(this.founder.object);
    this.drone = createCoachDrone();
    s.add(this.drone.object);

    this.every((dt, t) => {
      this.crowd.update(dt);
      this.staff.update(dt);
      this.founder.update(dt);
      this.drone.update(dt);
      const f = this.founder.object.position;
      this.drone.object.position.set(f.x - 0.9, 2.05, f.z);
      this.roofModel.rotation.y = t * 0.5;
      this.fillLevel += (this.fillGoal - this.fillLevel) * Math.min(1, dt * 2);
      const h = Math.max(0.02, this.fillLevel * 6);
      this.fill.scale.y = h;
      this.fill.position.y = 0.4 + h / 2;
      this.flag.rotation.y = Math.sin(t * 2) * 0.25;
      for (const car of this.cars) {
        car.userData.x += car.userData.speed * dt;
        if (Math.abs(car.userData.x) > 34) car.userData.x = -Math.sign(car.userData.x) * 34;
        car.position.x = car.userData.x;
        car.rotation.y = car.userData.speed > 0 ? 0 : Math.PI;
      }
      for (const c of this.clouds) { c.position.x += dt * 0.35; if (c.position.x > 55) c.position.x = -55; }
      this.rovers.forEach((r, i) => {
        const a = t * (0.4 + i * 0.07) + i * 2.1;
        r.position.set(Math.cos(a) * 3.1, 0, 0.2 + Math.sin(a) * 2.9);
        r.rotation.y = -a;
      });
      for (const site of Object.values(this.sites)) site.ring.scale.setScalar(1 + Math.sin(t * 4) * 0.025);
    });
  }

  rebuildHQ(floors, accent) {
    this.floorGroup.clear();
    for (let i = 0; i < floors; i++) {
      const f = group(this.floorGroup, [0, i * 1.15, 0]);
      box(f, [3.3, 1.07, 2.7], i % 2 ? 0xf4ead8 : 0xfff5e4, [0, 0.55, 0], 0.07);
      box(f, [3.42, 0.12, 2.82], accent, [0, 1.1, 0], 0.03);
      const lit = glow(0xffd58a, 0.65), dark = mat(0x6f98c0, { roughness: 0.12, metalness: 0.5 });
      for (let w = 0; w < 4; w++) {
        if (i === 0 && (w === 1 || w === 2)) continue;
        box(f, [0.5, 0.6, 0.06], (w + i * 3) % 3 ? dark : lit, [-1.17 + w * 0.78, 0.58, 1.36], 0.02);
      }
      for (const side of [-1, 1]) for (let w = 0; w < 3; w++) box(f, [0.06, 0.6, 0.5], (w + i) % 2 ? dark : lit, [side * 1.66, 0.58, -0.75 + w * 0.75], 0.02);
      if (i === 0) {
        box(f, [1.0, 0.9, 0.07], glass(0x9fd8ff, 0.65), [0, 0.46, 1.36], 0.02);
        box(f, [0.05, 0.9, 0.09], P.woodDark, [0, 0.46, 1.37], 0.01);
      }
    }
    this.roof.position.y = floors * 1.15;
    const top = floors * 1.15;
    this.anchors = this.anchors.filter((a) => a.id !== "hq");
    this.anchors.push({ id: "hq", pos: new THREE.Vector3(0, top * 1.22 + 3.1, -0.9) });
    this.hqTop = top * 1.22;
  }

  sync(session) {
    const g = session.game;
    const co = g?.state.company;
    if (!co) return;
    const s = g.state;
    const card = CARD_BY_ID[co.cardId];
    const mrr = g.mrr();

    const floors = 1 + Math.min(5, Math.floor(mrr / 17000));
    if (floors !== this.state.floors || co.cardId !== this.state.cardId) {
      const grew = this.state.floors && floors > this.state.floors;
      this.rebuildHQ(floors, QUAD_COLOR[card.quadrant]);
      if (co.cardId !== this.state.cardId) {
        this.roofModel.clear();
        const m = cardModel(co.cardId);
        m.scale.setScalar(1.7);
        this.roofModel.add(m);
        popIn(this.roofModel);
        this.hqSign.setText(card.name);
        this.sites.ads.setName(card.name);
        this.crowd.clear();
        this.state.residents = 0;
      }
      if (grew) this.fx.burst(new THREE.Vector3(0, this.hqTop + 1, -0.6), { confetti: true, count: 120, speed: 6, life: 2.2, size: 0.18 });
      this.state.floors = floors;
      this.state.cardId = co.cardId;
    }

    // resident customers mill about the plaza (log-ish scale)
    const want = co.customers ? Math.min(34, Math.ceil(Math.sqrt(co.customers) * 1.8)) : 0;
    const wander = () => {
      const a = Math.random() * Math.PI - 0.05, r = 2.6 + Math.random() * 3.4;
      return [Math.cos(a) * r * (Math.random() < 0.5 ? 1 : 1.25), 1.2 + Math.abs(Math.sin(a)) * r * 0.9];
    };
    const residents = this.crowd.people.filter((p) => !p.temp);
    for (let i = residents.length; i < want; i++) { const [x, z] = wander(); this.crowd.add({ x, z, wander, scale: 0.72 }); }
    for (let i = residents.length - 1; i >= want; i--) this.crowd.remove(residents[i]);

    this.fillGoal = Math.min(1, mrr / TARGET_MRR);

    for (const role of Object.keys(HIRING)) {
      if (co.hires[role] && !this.hired[role]) {
        const [x, z] = HIRE_SPOT[role];
        this.hired[role] = this.staff.add({ x, z, look: HIRE_LOOK[role], facing: 0, anim: "wave" });
        this.fx.text(new THREE.Vector3(x, 2.6, z), HIRING[role].name, "#bfe8ff", 0.9);
        const person = this.hired[role];
        setTimeout(() => person.char.setAnim("idle"), 2200);
      } else if (!co.hires[role] && this.hired[role]) {
        this.staff.remove(this.hired[role]);
        this.hired[role] = null;
      }
    }
    this.rovers.forEach((r, i) => { r.visible = i < co.autoStacks; });

    for (const [id, site] of Object.entries(this.sites)) site.grow?.(Math.min(1, (co.channelSpend[id] ?? 0) / 30000));

    this.pipeline.visible = co.deals.length > 0;
    this.parcels.clear();
    co.deals.slice(0, 18).forEach((d, i) => {
      const age = s.month - d.created;
      const ready = age >= Math.max(1, Math.round(card.truth.salesCycle / 2));
      const size = d.whale ? 0.46 : 0.28;
      const p = group(this.parcels, [-1.3 + (i % 9) * 0.33, size / 2 + (i / 9 | 0) * 0.34, 0]);
      box(p, [size, size, size], d.whale ? P.blue : ready ? P.amber : 0xb98a5c, [0, 0, 0], 0.04);
      box(p, [size * 1.04, size * 0.16, size * 1.04], ready ? glow(P.green, 1.2) : P.woodDark, [0, 0, 0], 0.01);
    });

    this.rival.visible = s.mods.some((m) => m.kind === "compAdd");

    const season = seasonOf(Math.min(s.month, 24));
    if (season !== this.state.season) {
      this.state.season = season;
      const look = SEASONS[season];
      this.sky.apply(look.sky);
      this.grassMat.color.set(look.grass);
      this.leaf.color.set(look.leaf);
      this.leafAlt.color.set(look.alt);
      this.meadow.blooms.visible = season < 2;
      this.setWeather(look.weather);
    }
  }

  react({ was, now }) {
    // campaigns: visitors walk from the channel to your door
    for (const id of Object.keys(this.sites)) {
      const spent = (now.spend[id] ?? 0) - (was.spend[id] ?? 0);
      if (spent <= 0) continue;
      const [x, z] = this.sites[id].pos;
      this.fx.burst(new THREE.Vector3(x, 2.5, z), { color: this.sites[id].color, count: 80, speed: 5 });
      this.fx.text(new THREE.Vector3(x, 3.4, z), `−${money(spent)}`, "#ffb0a0");
      const n = Math.min(14, 3 + Math.round(spent / 1500));
      for (let i = 0; i < n; i++) {
        this.crowd.commute([x + (Math.random() - 0.5), z + (Math.random() - 0.5)], DOOR, {
          delay: 0.2 + i * 0.22, speed: 4.2,
          arrive: (p) => this.fx.burst(new THREE.Vector3(p.x, 1.2, p.z), { color: 0xffd36b, count: 8, speed: 1.6, life: 0.6 }),
        });
      }
      this.founder.setAnim("cheer");
      setTimeout(() => this.founder.setAnim("idle"), 1600);
    }
    const gained = now.customers - was.customers;
    if (gained) this.fx.text(new THREE.Vector3(-0.2, 2.9, 2.6), `${gained > 0 ? "+" : "−"}${Math.abs(gained)} customers`, gained > 0 ? "#a8ffc0" : "#ffb0a0");
    if (now.month !== was.month) {
      const delta = now.capital - was.capital;
      if (delta) this.fx.text(new THREE.Vector3(0, (this.hqTop ?? 1) + 2.8, -0.6), `${delta > 0 ? "+" : ""}${money(delta)}`, delta > 0 ? "#ffe08a" : "#ff9a8a", 1.4);
      if (now.mrr > 0) this.fx.burst(new THREE.Vector3(0, 1.4, 1.2), { color: 0xffd36b, count: Math.min(90, 12 + now.mrr / 1200), speed: 4.5 });
    }
    if (now.consults > was.consults) this.fx.text(new THREE.Vector3(-1.5, 2.8, 2.5), "+$12K consulting", "#ffe08a");
    if (now.auto > was.auto) this.fx.burst(new THREE.Vector3(2.5, 0.8, 2.5), { color: 0x6ef2e8, count: 60, speed: 4 });
    if (now.mrrHit && !was.mrrHit) {
      for (let i = 0; i < 5; i++) setTimeout(() => this.fx.burst(new THREE.Vector3(3.6 + (Math.random() - 0.5) * 6, 7 + Math.random() * 3, -2.4), { confetti: true, count: 130, speed: 7, life: 2.4 }), i * 350);
    }
  }

  highlight({ hover = null, selected = null, coach = null } = {}) {
    for (const [id, site] of Object.entries(this.sites)) {
      site.ring.visible = id === hover || id === selected || id === coach;
      site.ring.material.color.set(id === coach && id !== selected && id !== hover ? 0x6ef2e8 : 0xffd36b).multiplyScalar(1.6);
    }
  }
}
