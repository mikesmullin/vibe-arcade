// ENDINGS: summit at night (win), beach at sunset (flip), rainy office (loss).
import * as THREE from "three";
import { World } from "./World.js";
import { mat, glow, metal, glass, box, cyl, ball, cone, torus, mesh, group } from "../gfx/kit.js";
import { groundTexture, signBoard } from "../gfx/textures.js";
import { tree, mountains, lampPost, stringLights, cloud } from "../props/nature.js";
import { desk, monitor, crate, chair, plant, moneyBag, rover, coin } from "../props/furniture.js";
import { createCharacter, createFounder } from "../actors/character.js";
import { createCoachDrone } from "../actors/coachDrone.js";
import { PALETTE as P } from "../config.js";

class Finale extends World {
  constructor(opts) {
    super(opts);
    this.founder = createFounder();
    this.drone = createCoachDrone();
    this.scene.add(this.founder.object, this.drone.object);
    this.every((dt) => { this.founder.update(dt); this.drone.update(dt); });
  }
}

export class SummitWorld extends Finale {
  constructor(opts) {
    super({ ...opts, sky: "night" });
    this.view = { target: [0, 2.8, 0], dist: 17, yaw: 0, pitch: 0.12 };
    this.music = "win";
    this.ambience = "evening";
    const s = this.scene;
    const snow = mat(0xdfe6fa, { roughness: 0.9, flatShading: true });
    cyl(s, 5.5, 9, 3, snow, [0, -1.5, 0], 11);
    cyl(s, 9, 20, 11, mat(0x4a4a78, { flatShading: true }), [0, -8.5, 0], 11);
    mountains(s, { radius: 115, count: 34, base: 0x33376a, seed: 5 });
    // a sea of clouds below the peak
    for (let i = 0; i < 34; i++) {
      const a = i * 2.4, r = 17 + (i % 5) * 8;
      cloud(s, Math.cos(a) * r, -6 - (i % 3), Math.sin(a) * r - 6, 2.2 + (i % 3) * 0.7);
    }
    cyl(s, 0.08, 0.1, 4.4, metal(P.metal), [1.5, 2.2, -0.8], 10);
    const flag = signBoard(2.2, 1.1, "$100K / mo", { bg: "#ffc75a", fg: "#2b2233", size: 90 });
    flag.position.set(2.7, 3.7, -0.8);
    s.add(flag);
    this.founder.object.position.set(0, 0, 0.6);
    this.founder.setAnim("cheer");
    this.drone.object.position.set(-1.5, 2.4, 0.5);
    this.team = [[-2.6, -0.4], [-1.5, -1.6], [3.1, 0.6]].map(([x, z], i) => {
      const c = createCharacter();
      c.object.position.set(x, 0, z);
      c.object.rotation.y = -x * 0.15;
      c.setAnim(i % 2 ? "wave" : "cheer");
      s.add(c.object);
      return c;
    });
    for (let i = 0; i < 9; i++) coin(s, -3.5 + (i % 5) * 0.28, 0.16 + (i % 3) * 0.1, 1.8 + (i % 2) * 0.3, 0.2);
    moneyBag(s, 2.4, 1.8, 1.2);
    stringLights(s, [-5, 2.6, -2], [1.5, 4.4, -0.8], { count: 22, sag: 0.9, colors: [0xff8fab, 0xffd27a, 0x8fe8ff] });
    cyl(s, 0.06, 0.06, 2.6, P.woodDark, [-5, 1.3, -2], 8);
    let next = 0.2;
    this.every((dt) => {
      for (const c of this.team) c.update(dt);
      next -= dt;
      if (next > 0) return;
      next = 0.35 + Math.random() * 0.5;
      const pos = new THREE.Vector3((Math.random() - 0.5) * 20, 6 + Math.random() * 6, -9 - Math.random() * 6);
      const color = new THREE.Color().setHSL(Math.random(), 0.85, 0.62).getHex();
      this.fx.burst(pos, { color, count: 150, speed: 6.5, gravity: 3, life: 1.8, size: 0.34 });
      this.onFirework?.();
    });
    this.setWeather("snow");
  }
}

export class BeachWorld extends Finale {
  constructor(opts) {
    super({ ...opts, sky: "sunset" });
    this.view = { target: [0, 1.6, 0], dist: 15, yaw: 0, pitch: 0.17 };
    this.music = "calm";
    this.ambience = "beach";
    const s = this.scene;
    const sand = mesh(new THREE.PlaneGeometry(200, 60), mat(0xffffff, { map: groundTexture("#e8c890", "#fff0c8", 30) }), [0, 0, 22], s);
    sand.rotation.x = -Math.PI / 2;
    const geo = new THREE.PlaneGeometry(220, 120, 110, 60);
    const sea = mesh(geo, mat(0x3a8fb0, { roughness: 0.15, metalness: 0.55, flatShading: true }), [0, -0.1, -66], s);
    sea.rotation.x = -Math.PI / 2;
    const pos = geo.attributes.position;
    this.every((dt, t) => {
      for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 0.5 + t * 1.3) * 0.14 + Math.cos(pos.getY(i) * 0.7 + t) * 0.12);
      pos.needsUpdate = true;
    });
    for (const [x, z, lean] of [[-6.5, -2, 0.18], [7, -3.5, -0.22]]) {
      const palm = group(s, [x, 0, z]);
      palm.rotation.z = lean;
      for (let i = 0; i < 8; i++) cyl(palm, 0.17 - i * 0.008, 0.2 - i * 0.008, 0.62, P.wood, [0, 0.3 + i * 0.6, 0], 8);
      for (let i = 0; i < 7; i++) {
        const frond = group(palm, [0, 5, 0], (i / 7) * 6.283);
        const blade = ball(frond, 1.2, 0x3f9455, [1.1, -0.15, 0], 10);
        blade.scale.set(1.2, 0.07, 0.3);
        blade.rotation.z = -0.35;
      }
    }
    chair(s, -1.2, 0.3, 0.8, 0xf2f0ea);
    this.founder.object.position.set(-1.2, 0, 0.35);
    this.founder.object.rotation.y = 0.8;
    this.founder.object.userData.baseY = 0.12;
    this.founder.setAnim("sit");
    this.drone.object.position.set(0.9, 1.9, 0.6);
    cyl(s, 0.05, 0.05, 2.8, P.stone, [-2.5, 1.4, -0.3], 8);
    cone(s, 1.8, 0.7, P.red, [-2.5, 2.9, -0.3], 12);
    for (const [x, z, k] of [[1.4, 1.2, 1], [2.1, 0.6, 1.4], [1.9, 1.8, 0.8]]) moneyBag(s, x, z, k);
    cloud(s, -22, 12, -60, 1.6);
    cloud(s, 18, 17, -70, 2.2);
  }
}

export class RainWorld extends Finale {
  constructor(opts) {
    super({ ...opts, sky: "storm" });
    this.view = { target: [0, 1.5, 0], dist: 13, yaw: 0.15, pitch: 0.26 };
    this.music = "lose";
    this.ambience = "rain";
    const s = this.scene;
    const ground = mesh(new THREE.CircleGeometry(100, 48), mat(0x2f3440, { roughness: 0.25, metalness: 0.4 }), [0, 0, 0], s);
    ground.rotation.x = -Math.PI / 2;
    mountains(s, { radius: 115, count: 34, base: 0x2a3042, seed: 21 });
    for (let i = 0; i < 18; i++) tree(s, -26 + i * 3.1, -11 - (i % 3) * 3, { scale: 1.1, leaf: mat(0x2f4a44) });
    // the shuttered office
    box(s, [5, 3, 1], 0x565a6a, [0, 1.5, -2.6], 0.08);
    box(s, [5.4, 0.25, 1.4], 0x3a3d4c, [0, 3.1, -2.6], 0.05);
    for (let i = 0; i < 7; i++) box(s, [2.2, 0.16, 0.06], 0x7a7e8c, [-1.1, 0.5 + i * 0.22, -2.07], 0.01);
    const sign = signBoard(1.8, 0.7, "CLOSED", { bg: "#a33c2e", fg: "#ffffff", size: 80 });
    sign.position.set(1.2, 1.9, -2.02);
    sign.rotation.z = -0.07;
    s.add(sign);
    lampPost(s, -3.6, -0.8, { light: true, h: 3.2 });
    for (const [x, y, z, k] of [[2.4, 0, 0.2, 0.8], [3.1, 0, -0.5, 0.65], [2.6, 0.8, 0.1, 0.55], [-2.2, 0, 0.9, 0.5]]) crate(s, x, y, z, k, 0xa8855c);
    plant(s, -1.9, -1.3, 1.1);
    box(s, [2.6, 0.35, 0.8], P.stoneDark, [0, 0.17, -1.4], 0.04);
    this.founder.object.position.set(0, 0, -1.15);
    this.founder.object.userData.baseY = 0.1;
    this.founder.setAnim("slump");
    this.drone.object.position.set(1.15, 1.35, -0.9);
    this.setWeather("rain");
  }
}
