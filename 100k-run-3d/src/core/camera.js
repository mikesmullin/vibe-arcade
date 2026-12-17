// Orbit-style camera rig: drag to look around, wheel to zoom, fly-to views.
import * as THREE from "three";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class CameraRig {
  constructor(camera, dom) {
    this.camera = camera;
    this.goal = { target: new THREE.Vector3(), dist: 20, yaw: 0, pitch: 0.35 };
    this.cur = { target: new THREE.Vector3(), dist: 20, yaw: 0, pitch: 0.35 };
    this.offset = { yaw: 0, pitch: 0, zoom: 1 };
    this.sway = 0.015;
    this.autoOrbit = 0;
    this.shift = 0;       // screen pixels covered by UI (+ right panel, − left)
    this.curShift = 0;
    this.lift = 0;        // screen pixels covered at the bottom
    this.curLift = 0;
    this.dragged = false;

    let down = null;
    dom.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; this.dragged = false; });
    window.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!this.dragged && Math.hypot(dx, dy) < 5) return;
      this.dragged = true;
      this.offset.yaw = clamp(this.offset.yaw - dx * 0.005, -0.9, 0.9);
      this.offset.pitch = clamp(this.offset.pitch + dy * 0.003, -0.2, 0.55);
      down = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener("pointerup", () => { down = null; });
    dom.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.offset.zoom = clamp(this.offset.zoom * (1 + Math.sign(e.deltaY) * 0.08), 0.55, 1.5);
    }, { passive: false });
  }

  /** view = { target:[x,y,z], dist, yaw, pitch } */
  flyTo(view, instant = false) {
    this.goal.target.fromArray(view.target);
    this.goal.dist = view.dist;
    this.goal.yaw = view.yaw ?? 0;
    this.goal.pitch = view.pitch ?? 0.35;
    this.offset.yaw = 0; this.offset.pitch = 0; this.offset.zoom = 1;
    if (instant) {
      this.cur.target.copy(this.goal.target);
      Object.assign(this.cur, { dist: this.goal.dist, yaw: this.goal.yaw, pitch: this.goal.pitch });
    }
  }

  update(dt, t) {
    const k = 1 - Math.exp(-dt * 3.6);
    const c = this.cur, g = this.goal, o = this.offset;
    c.target.lerp(g.target, k);
    const w = window.innerWidth, h = window.innerHeight;
    // narrow viewports need to back away to keep the whole set in frame
    const fit = Math.max(1, 1.55 / ((w - Math.abs(this.shift)) / h));
    c.dist += (g.dist * o.zoom * Math.min(fit, 2.4) - c.dist) * k;
    c.yaw += (g.yaw + o.yaw - c.yaw) * k;
    c.pitch += (g.pitch + o.pitch - c.pitch) * k;
    if (this.autoOrbit) g.yaw = Math.sin(t * 0.09) * this.autoOrbit;

    const yaw = c.yaw + Math.sin(t * 0.31) * this.sway;
    const pitch = clamp(c.pitch + Math.sin(t * 0.23) * this.sway * 0.4, 0.04, 1.4);
    this.camera.position.set(
      c.target.x + Math.sin(yaw) * Math.cos(pitch) * c.dist,
      c.target.y + Math.sin(pitch) * c.dist,
      c.target.z + Math.cos(yaw) * Math.cos(pitch) * c.dist,
    );
    this.camera.lookAt(c.target);

    this.curShift += (this.shift - this.curShift) * k;
    this.curLift += (this.lift - this.curLift) * k;
    if (Math.abs(this.curShift) > 1 || this.curLift > 1) this.camera.setViewOffset(w, h, this.curShift / 2, this.curLift / 2, w, h);
    else this.camera.clearViewOffset();
  }
}
