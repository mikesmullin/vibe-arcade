// SCOUT: a dusk market square. Five stalls, one per card in your hand.
import * as THREE from "three";
import { World, marker } from "./World.js";
import { mat, glow, metal, glass, box, cyl, ball, torus, mesh, group } from "../gfx/kit.js";
import { signBoard, stripes, groundTexture } from "../gfx/textures.js";
import { tree, bush, meadow, mountains, house, lampPost, stringLights } from "../props/nature.js";
import { crate, plant } from "../props/furniture.js";
import { cardModel } from "../props/cards/index.js";
import { createCharacter, createFounder } from "../actors/character.js";
import { createCoachDrone } from "../actors/coachDrone.js";
import { Crowd } from "../actors/crowd.js";
import { popIn } from "../core/tween.js";
import { PALETTE as P, QUAD_COLOR, hex } from "../config.js";
import { CARD_BY_ID } from "../../../100k-run/src/data.js";

// stall layout: a gentle arc facing the camera
const SPOTS = [-2, -1, 0, 1, 2].map((i) => ({ x: i * 4.1, z: -2.4 + Math.abs(i) * Math.abs(i) * 0.5, rot: -i * 0.17 }));

export class MarketWorld extends World {
  constructor(opts) {
    super({ ...opts, sky: "dusk" });
    this.view = { target: [0, 1.7, -0.5], dist: 23, yaw: 0, pitch: 0.27 };
    this.titleView = { target: [0, 2.6, -1], dist: 27, yaw: 0, pitch: 0.2 };
    this.ambience = "evening";
    this.music = "market";
    this.stalls = [];
    this.handKey = "";
    this.build();
    this.showHand(["dental-voice", "cpg-soda", "robot-cleaning", "vet-teletriage", "vending"]);
    this.setWeather("fireflies");
  }

  build() {
    const s = this.scene;
    const grass = mesh(new THREE.CircleGeometry(120, 64), mat(0xffffff, { map: groundTexture("#4f7f4c", "#7aa85a", 40), roughness: 1 }), [0, 0, 0], s);
    grass.rotation.x = -Math.PI / 2;
    const plaza = mesh(new THREE.CircleGeometry(13, 64), mat(0xffffff, { map: groundTexture("#a8917c", "#d9c4a8", 7, true), roughness: 0.95 }), [0, 0.012, 0], s);
    plaza.rotation.x = -Math.PI / 2;
    torus(s, 13.1, 0.16, P.stoneDark, [0, 0.03, 0]).rotation.x = Math.PI / 2;

    mountains(s, { radius: 135, count: 38, base: 0x55508a });
    meadow(s, { count: 900, inner: 13.8, outer: 30 });
    const leafA = mat(0x3f7d55), leafB = mat(0x5a9a52), leafC = mat(0xd98a4a);
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2;
      if (Math.sin(a) > 0.55) continue;                       // keep the camera side open
      const r = 18 + ((i * 37) % 11);
      tree(s, Math.cos(a) * r, Math.sin(a) * r, { kind: i % 3 ? "pine" : "round", scale: 0.9 + (i % 5) * 0.16, leaf: [leafA, leafB, leafC][i % 7 === 0 ? 2 : i % 2] });
    }
    const roofs = [P.red, 0x4f6fb0, P.purple, 0x3f8f7a, P.orange];
    for (let i = 0; i < 9; i++) {
      const x = -20 + i * 5 + (i % 2), z = -13.5 - ((i * 3) % 4);
      house(s, x, z, { w: 2.6 + (i % 3) * 0.5, h: 2 + (i % 4) * 0.55, wall: i % 2 ? 0xf2dcc0 : 0xe8c9b4, roof: roofs[i % 5], rot: -x * 0.012 });
    }
    for (const x of [-11, -6.1, -2, 2, 6.1, 11]) bush(s, x, -7.6 + Math.abs(x) * 0.1, leafB, 1.2);

    // fountain
    const f = group(s, [0, 0, -7.4]);
    cyl(f, 2.1, 2.3, 0.55, P.stone, [0, 0.27, 0], 40);
    cyl(f, 1.88, 1.88, 0.06, mat(P.water, { roughness: 0.06, metalness: 0.5, emissive: 0x0a3a55 }), [0, 0.56, 0], 40);
    cyl(f, 0.22, 0.34, 1.5, P.stone, [0, 1.1, 0], 16);
    cyl(f, 0.8, 0.35, 0.28, P.stone, [0, 1.9, 0], 32);
    ball(f, 0.24, glow(P.amber, 1.1), [0, 2.35, 0]);
    const drops = [];
    const water = glow(0xaee6ff, 0.8);
    for (let i = 0; i < 42; i++) drops.push(ball(f, 0.045, water, [0, 0, 0], 6));
    this.every((dt, t) => drops.forEach((d, i) => {
      const k = (t * 0.7 + i / 42 * 7) % 1, a = (i % 7) / 7 * 6.283;
      d.position.set(Math.cos(a) * (0.25 + k * 1.25), 2.1 + k * 1.1 - k * k * 2.6, Math.sin(a) * (0.25 + k * 1.25));
    }));

    // entrance arch + lights
    for (const x of [-10.8, 10.8]) {
      cyl(s, 0.17, 0.22, 6.2, P.woodDark, [x, 3.1, -4.2], 10);
      lampPost(s, x * 0.82, 4.6, { light: true });
      plant(s, x * 0.9, 1.9, 1.5);
    }
    const title = signBoard(6.4, 1.15, "IDEA MARKET", { bg: "#2b2440", fg: "#ffd98a", size: 120 });
    title.position.set(0, 6.0, -6.8);
    s.add(title);
    stringLights(s, [-10.8, 6.1, -4.2], [-3.3, 6.5, -6.8], { count: 18, sag: 0.8 });
    stringLights(s, [3.3, 6.5, -6.8], [10.8, 6.1, -4.2], { count: 18, sag: 0.8 });
    stringLights(s, [-10.8, 5.2, -4.2], [10.8, 5.2, -4.2], { count: 36, sag: 1.0, colors: [0xff8fab, 0xffd27a, 0x8fe8ff] });
    for (const [x, z] of [[-10, 3], [-9.3, 3.6], [10, 3.2], [9.2, -5.2], [-8.8, -5.6]]) crate(s, x, 0, z, 0.7);

    SPOTS.forEach((spot, i) => this.buildStall(spot, i));

    // shoppers stroll the front of the square
    this.crowd = new Crowd(s);
    const stroll = () => [(Math.random() - 0.5) * 21, 2.4 + Math.random() * 2.8];
    for (let i = 0; i < 9; i++) { const [x, z] = stroll(); this.crowd.add({ x, z, wander: stroll, scale: 0.92 }); }
    this.founder = createFounder();
    this.founder.object.position.set(0, 0, 3.4);
    this.founder.object.rotation.y = Math.PI;
    s.add(this.founder.object);
    this.drone = createCoachDrone();
    s.add(this.drone.object);
    this.every((dt, t) => {
      this.crowd.update(dt);
      this.founder.update(dt);
      this.drone.update(dt);
      const p = this.founder.object.position;
      this.drone.object.position.lerp(new THREE.Vector3(p.x + 0.9, 2.05, p.z - 0.2), 1 - Math.exp(-dt * 3));
      for (const st of this.stalls) {
        if (st.model) {
          st.model.rotation.y = Math.sin(t * 0.8 + st.index) * 0.6;
          st.model.position.y = 1.42 + Math.sin(t * 1.9 + st.index * 1.3) * 0.06;
        }
        st.vendor.update(dt);
        st.ring.scale.setScalar(1 + Math.sin(t * 4) * 0.03);
      }
    });
  }

  buildStall(spot, index) {
    const g = group(this.scene, [spot.x, 0, spot.z], spot.rot);
    box(g, [3.1, 0.16, 2.5], P.woodDark, [0, 0.08, 0], 0.05);
    box(g, [2.7, 0.86, 0.75], P.wood, [0, 0.59, 0.72], 0.07);
    box(g, [2.9, 0.11, 0.92], 0xf2d3a2, [0, 1.07, 0.72], 0.04);
    for (let k = -2; k <= 2; k++) box(g, [0.05, 0.66, 0.03], P.woodDark, [k * 0.52, 0.56, 1.105], 0.008);
    for (const [x, z, h] of [[-1.38, -0.95, 3.05], [1.38, -0.95, 3.05], [-1.38, 1.05, 2.62], [1.38, 1.05, 2.62]]) cyl(g, 0.065, 0.065, h, P.woodDark, [x, h / 2, z], 8);

    const awningMat = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide });
    const awning = mesh(new THREE.BoxGeometry(3.25, 0.09, 2.45), awningMat, [0, 2.88, 0.05], g);
    awning.rotation.x = 0.21;
    const scallops = [];
    for (let k = 0; k < 8; k++) {
      const sc = cyl(g, 0.2, 0.2, 0.06, 0xffffff, [-1.4 + k * 0.4, 2.62, 1.27], 16);
      sc.rotation.x = Math.PI / 2;
      scallops.push(sc);
    }
    const sign = signBoard(2.95, 0.82, "…", { size: 52 });
    sign.position.set(0, 3.55, -0.1);
    sign.rotation.x = -0.06;
    g.add(sign);
    box(g, [2.9, 1.7, 0.08], 0x5a4668, [0, 1.85, -1.02], 0.02);

    // pedestal for the product model
    cyl(g, 0.4, 0.46, 0.2, mat(0x3a3150, { roughness: 0.4 }), [0, 1.22, 0.74], 28);
    const halo = torus(g, 0.43, 0.025, glow(P.amber, 1.4), [0, 1.33, 0.74]);
    halo.rotation.x = Math.PI / 2;

    const vendor = createCharacter({ apron: 0xf2ead8 });
    vendor.object.position.set(-1.0, 0, -0.35);
    vendor.object.userData.baseY = 0.16;
    vendor.object.scale.setScalar(1.08);
    g.add(vendor.object);
    ball(g, 0.1, glow(0xffd58a, 2.4), [1.05, 2.4, 0.4], 10);

    const ring = marker(g, 2.1);
    ring.position.set(0, 0.2, 0.1);
    this.pickable(g, "card", index);
    this.anchors.push({ id: `card-${index}`, pos: new THREE.Vector3(spot.x, 0.35, spot.z).add(new THREE.Vector3(0, 0, 1.55).applyAxisAngle(new THREE.Vector3(0, 1, 0), spot.rot)) });
    this.stalls.push({ g, index, spot, sign, awningMat, scallops, vendor, ring, halo, model: null, cardId: null });
  }

  showHand(hand) {
    if (hand.join() === this.handKey) return;
    const first = !this.handKey;
    this.handKey = hand.join();
    this.stalls.forEach((st, i) => {
      const card = CARD_BY_ID[hand[i]];
      st.g.visible = !!card;
      if (!card || st.cardId === card.id) return;
      st.cardId = card.id;
      st.sign.setText(card.name);
      const accent = QUAD_COLOR[card.quadrant];
      st.awningMat.map?.dispose();
      st.awningMat.map = stripes(hex(accent), "#fff4e0", 10);
      st.awningMat.needsUpdate = true;
      st.scallops.forEach((sc, k) => { sc.material = mat(k % 2 ? 0xfff4e0 : accent); });
      st.halo.material = glow(accent, 1.4);
      if (st.model) st.g.remove(st.model);
      st.model = cardModel(card.id);
      st.model.position.set(0, 1.42, 0.82);
      st.g.add(st.model);
      popIn(st.model, first ? 0 : i * 0.1, 1.3);
      if (!first) this.fx.burst(new THREE.Vector3(st.spot.x, 2, st.spot.z + 0.7), { color: accent, count: 36, speed: 3 });
    });
  }

  sync(session) {
    const g = session.game;
    if (g) this.showHand(g.state.hand);
  }

  /** Camera framing for one stall; the founder walks over too. */
  focus(index) {
    const st = this.stalls[index];
    if (!st) return this.view;
    this.founder.walkTo(st.spot.x + 2.05, st.spot.z + 1.8, { then: "talk" });
    st.vendor.setAnim("wave");
    this.showShoppers(false);   // keep passers-by out of the close-up
    return { target: [st.spot.x, 1.9, st.spot.z], dist: 10.5, yaw: st.spot.rot * 0.8, pitch: 0.2 };
  }

  showShoppers(on) {
    for (const p of this.crowd.people) p.char.object.visible = on;
  }

  unfocus() {
    this.showShoppers(true);
    for (const st of this.stalls) st.vendor.setAnim("idle");
    this.founder.walkTo(0, 3.4);
  }

  highlight({ hover = null, selected = null, coach = null } = {}) {
    this.stalls.forEach((st, i) => {
      st.ring.visible = i === hover || i === selected || i === coach;
      st.ring.material.color.set(i === coach && i !== selected ? 0x6ef2e8 : 0xffd36b).multiplyScalar(1.6);
    });
  }

  react({ was, now }) {
    if (now.probes > was.probes) {
      const st = this.stalls[this.selected ?? 0];
      this.fx.burst(new THREE.Vector3(st.spot.x, 2.2, st.spot.z + 0.8), { color: 0x6ef2e8, count: 70, speed: 3.5 });
      this.drone.excite();
    }
  }
}
