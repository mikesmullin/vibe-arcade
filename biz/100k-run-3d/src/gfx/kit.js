// Low-poly building kit: cached materials + one-line mesh helpers.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.02, ...opts });
    matCache.set(key, m);
  }
  return m;
}
export const glow = (color, power = 1.6) => mat(color, { emissive: color, emissiveIntensity: power, roughness: 0.4 });
export const metal = (color) => mat(color, { metalness: 0.65, roughness: 0.32 });
export const glass = (color = 0xbfe6ff, opacity = 0.32) =>
  mat(color, { transparent: true, opacity, roughness: 0.08, metalness: 0.2, depthWrite: false });

const geoCache = new Map();
function geo(key, make) {
  let g = geoCache.get(key);
  if (!g) { g = make(); geoCache.set(key, g); }
  return g;
}

/** Wrap a geometry in a shadowed mesh, optionally placed at [x,y,z] under parent. */
export function mesh(geometry, material, pos, parent) {
  const m = new THREE.Mesh(geometry, typeof material === "number" ? mat(material) : material);
  m.castShadow = !m.material.transparent;
  m.receiveShadow = true;
  if (pos) m.position.set(...pos);
  parent?.add(m);
  return m;
}

export function box(parent, [w, h, d], material, pos, radius) {
  const r = radius ?? Math.min(w, h, d) * 0.18;
  const g = geo(`b${w},${h},${d},${r}`, () => (r > 0.004 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d)));
  return mesh(g, material, pos, parent);
}
export function cyl(parent, rTop, rBottom, h, material, pos, seg = 16) {
  return mesh(geo(`c${rTop},${rBottom},${h},${seg}`, () => new THREE.CylinderGeometry(rTop, rBottom, h, seg)), material, pos, parent);
}
export function ball(parent, r, material, pos, seg = 16) {
  return mesh(geo(`s${r},${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.75 | 0))), material, pos, parent);
}
export function cone(parent, r, h, material, pos, seg = 16) {
  return mesh(geo(`k${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg)), material, pos, parent);
}
export function capsule(parent, r, len, material, pos) {
  return mesh(geo(`p${r},${len}`, () => new THREE.CapsuleGeometry(r, len, 5, 14)), material, pos, parent);
}
export function torus(parent, r, tube, material, pos, arc = Math.PI * 2) {
  return mesh(geo(`t${r},${tube},${arc}`, () => new THREE.TorusGeometry(r, tube, 10, 32, arc)), material, pos, parent);
}
export function group(parent, pos, rotY = 0) {
  const g = new THREE.Group();
  if (pos) g.position.set(...pos);
  g.rotation.y = rotY;
  parent?.add(g);
  return g;
}

/** Small deterministic RNG so scenery is identical every load. */
export function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
