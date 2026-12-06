// Base class for an environment. A world owns a scene, its pickable objects,
// floating labels, camera views and per-frame animation.
import * as THREE from "three";
import { createSky } from "../gfx/sky.js";
import { Particles, weather } from "../gfx/particles.js";

export class World {
  constructor({ envMap, sky }) {
    this.scene = new THREE.Scene();
    this.sky = createSky(this.scene, sky, envMap);
    this.fx = new Particles(this.scene);
    this.pickables = [];
    this.anchors = [];        // floating HTML labels: { id, pos: Vector3 }
    this.updaters = [];       // fn(dt, t)
    this.weather = null;
    this.view = { target: [0, 1, 0], dist: 20, yaw: 0, pitch: 0.35 };
    this.ambience = "none";
    this.music = "market";
  }

  /** Register `object` as clickable. */
  pickable(object, type, id) {
    object.userData.pick = { type, id };
    this.pickables.push(object);
    return object;
  }

  every(fn) { this.updaters.push(fn); }

  setWeather(kind) {
    if ((this.weather?.kind ?? null) === kind) return;
    this.weather?.dispose();
    this.weather = kind ? weather(this.scene, kind) : null;
  }

  /** Refresh visuals from the session state. */
  sync() {}
  /** React to a state diff with one-shot effects. */
  react() {}
  /** Hover / coach highlighting. */
  highlight() {}

  update(dt, t) {
    for (const fn of this.updaters) fn(dt, t);
    this.sky.update(t);
    this.fx.update(dt);
    this.weather?.update(dt, t);
  }
}

/** A glowing floor ring used to mark hover / selection / coach suggestion. */
export function marker(parent, radius, color = 0xffd36b) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.86, radius, 48),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.6), transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  parent.add(ring);
  return ring;
}
