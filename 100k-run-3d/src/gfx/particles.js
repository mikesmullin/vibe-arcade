// Lightweight particle effects: bursts, weather, fireworks, floating text.
import * as THREE from "three";
import { canvasTexture } from "./textures.js";

let dotTex;
function dot() {
  dotTex ??= canvasTexture(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.45, "rgba(255,255,255,0.8)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  }).tex;
  return dotTex;
}

export class Particles {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
  }

  /** Burst of glowing sparks (additive) or confetti flakes. */
  burst(pos, { color = 0xffd36b, count = 40, speed = 4, gravity = 7, life = 1.1, size = 0.22, confetti = false } = {}) {
    count = Math.round(count);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const vel = [];
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      positions.set([pos.x, pos.y, pos.z], i * 3);
      if (confetti) c.setHSL(Math.random(), 0.8, 0.6); else c.set(color).offsetHSL(0, 0, Math.random() * 0.2 - 0.05);
      colors.set([c.r, c.g, c.b], i * 3);
      const v = new THREE.Vector3().randomDirection().multiplyScalar(speed * (0.35 + Math.random() * 0.65));
      v.y = Math.abs(v.y) * (confetti ? 1.5 : 1);
      vel.push(v);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({
      size, map: dot(), vertexColors: true, transparent: true, depthWrite: false,
      blending: confetti ? THREE.NormalBlending : THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, material);
    points.frustumCulled = false;
    this.scene.add(points);
    this.items.push({
      obj: points, age: 0, life,
      step: (dt, age) => {
        for (let i = 0; i < count; i++) {
          vel[i].y -= gravity * dt;
          if (confetti) vel[i].multiplyScalar(1 - dt * 1.4);
          positions[i * 3] += vel[i].x * dt;
          positions[i * 3 + 1] += vel[i].y * dt;
          positions[i * 3 + 2] += vel[i].z * dt;
        }
        geo.attributes.position.needsUpdate = true;
        material.opacity = 1 - Math.pow(age / life, 3);
      },
    });
  }

  /** Text that floats up and fades, e.g. "+$12K". */
  text(pos, str, color = "#ffe08a", scale = 1) {
    const t = canvasTexture(512, 128, (ctx) => {
      ctx.font = "700 66px Fredoka, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 12; ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(20,16,34,.85)";
      ctx.strokeText(str, 256, 64);
      ctx.fillStyle = color; ctx.fillText(str, 256, 64);
    });
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: t.tex, transparent: true, depthTest: false }));
    sprite.position.copy(pos);
    sprite.scale.set(3.2 * scale, 0.8 * scale, 1);
    sprite.renderOrder = 10;
    this.scene.add(sprite);
    this.items.push({
      obj: sprite, age: 0, life: 1.8,
      step: (dt, age) => {
        sprite.position.y += dt * 0.9;
        sprite.material.opacity = age < 1.2 ? 1 : 1 - (age - 1.2) / 0.6;
      },
    });
  }

  update(dt) {
    this.items = this.items.filter((p) => {
      p.age += dt;
      p.step(dt, p.age);
      if (p.age < p.life) return true;
      this.scene.remove(p.obj);
      p.obj.material.map !== dotTex && p.obj.material.map?.dispose();
      p.obj.material.dispose();
      if (p.obj.isPoints) p.obj.geometry.dispose();
      return false;
    });
  }
}

/** Rain reads as streaks, so it is drawn as short line segments. */
function rain(scene, count = 1400, span = 36, height = 18) {
  const pos = new Float32Array(count * 6);
  const drop = (i, y) => {
    const x = (Math.random() - 0.5) * span, z = (Math.random() - 0.5) * span;
    pos.set([x, y, z, x + 0.04, y + 0.55, z], i * 6);
  };
  for (let i = 0; i < count; i++) drop(i, Math.random() * height);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x9fc4ff, transparent: true, opacity: 0.45, depthWrite: false }));
  lines.frustumCulled = false;
  scene.add(lines);
  return {
    kind: "rain",
    update(dt) {
      for (let i = 0; i < count; i++) {
        pos[i * 6 + 1] -= 17 * dt;
        pos[i * 6 + 4] -= 17 * dt;
        if (pos[i * 6 + 1] < 0) drop(i, height);
      }
      geo.attributes.position.needsUpdate = true;
    },
    dispose() { scene.remove(lines); geo.dispose(); lines.material.dispose(); },
  };
}

/** Continuous falling / drifting field: snow, rain, leaves, fireflies. */
export function weather(scene, kind) {
  if (kind === "rain") return rain(scene);
  const spec = {
    snow:      { count: 900, color: 0xffffff, size: 0.14, fall: 1.1, drift: 0.5, height: 18 },
    leaves:    { count: 140, color: 0xf0933c, size: 0.22, fall: 0.9, drift: 1.2, height: 11 },
    petals:    { count: 130, color: 0xffb4cc, size: 0.17, fall: 0.6, drift: 0.9, height: 10 },
    fireflies: { count: 90, color: 0xffe27a, size: 0.17, fall: 0, drift: 0.45, height: 5, add: true },
    motes:     { count: 160, color: 0xffd9a0, size: 0.06, fall: 0.06, drift: 0.12, height: 6, add: true, span: 16 },
  }[kind];
  const span = spec.span ?? 40;
  const pos = new Float32Array(spec.count * 3);
  const phase = new Float32Array(spec.count);
  for (let i = 0; i < spec.count; i++) {
    pos.set([(Math.random() - 0.5) * span, Math.random() * spec.height, (Math.random() - 0.5) * span], i * 3);
    phase[i] = Math.random() * 6.28;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color: spec.color, size: spec.size, map: dot(), transparent: true, depthWrite: false,
    blending: spec.add ? THREE.AdditiveBlending : THREE.NormalBlending,
  }));
  points.frustumCulled = false;
  scene.add(points);
  return {
    kind,
    update(dt, t) {
      for (let i = 0; i < spec.count; i++) {
        const j = i * 3;
        pos[j] += Math.sin(t * 0.8 + phase[i]) * spec.drift * dt;
        pos[j + 1] -= spec.fall * dt;
        pos[j + 2] += Math.cos(t * 0.6 + phase[i]) * spec.drift * dt;
        if (!spec.fall) pos[j + 1] += Math.sin(t * 1.3 + phase[i]) * spec.drift * dt;
        if (pos[j + 1] < 0) pos[j + 1] += spec.height;
      }
      geo.attributes.position.needsUpdate = true;
    },
    dispose() { scene.remove(points); geo.dispose(); points.material.dispose(); },
  };
}
