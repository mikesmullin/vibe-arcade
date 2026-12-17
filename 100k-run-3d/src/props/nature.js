// Trees, bushes, flowers, mountains, houses, lamps.
import * as THREE from "three";
import { mat, glow, box, cyl, ball, cone, mesh, group, seeded } from "../gfx/kit.js";
import { PALETTE as P } from "../config.js";

/** kind: pine | round. `leaf` material is shared so seasons can recolour it. */
export function tree(parent, x, z, { kind = "pine", scale = 1, leaf = mat(P.leaf) } = {}) {
  const g = group(parent, [x, 0, z]);
  g.scale.setScalar(scale);
  cyl(g, 0.13, 0.2, 0.9, P.woodDark, [0, 0.45, 0], 8);
  if (kind === "pine") {
    for (let i = 0; i < 3; i++) cone(g, 0.95 - i * 0.2, 1.15, leaf, [0, 1.25 + i * 0.6, 0], 9);
  } else {
    ball(g, 0.82, leaf, [0, 1.55, 0], 12);
    ball(g, 0.56, leaf, [0.52, 1.28, 0.18], 10);
    ball(g, 0.5, leaf, [-0.48, 1.35, -0.14], 10);
    ball(g, 0.46, leaf, [0.08, 2.18, 0.05], 10);
  }
  g.rotation.y = x * 3.1 + z;
  return g;
}

export function bush(parent, x, z, leaf = mat(P.leaf), scale = 1) {
  const g = group(parent, [x, 0, z]);
  g.scale.setScalar(scale);
  ball(g, 0.36, leaf, [0, 0.22, 0], 10);
  ball(g, 0.27, leaf, [0.33, 0.16, 0.08], 8);
  ball(g, 0.23, leaf, [-0.3, 0.14, -0.05], 8);
  return g;
}

/** Instanced tufts + blossoms scattered in a ring. */
export function meadow(parent, { count = 500, inner = 13, outer = 34, seed = 3, flowers = true } = {}) {
  const rnd = seeded(seed);
  const tufts = new THREE.InstancedMesh(new THREE.ConeGeometry(0.07, 0.28, 4), mat(0x5c9a48), count);
  const blooms = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.075, 0), mat(0xffffff), flowers ? count / 4 | 0 : 0);
  const m = new THREE.Matrix4();
  const colors = [0xffd166, 0xff8fab, 0xffffff, 0xbdb2ff, 0xff9f68].map((c) => new THREE.Color(c));
  const spot = () => {
    const a = rnd() * Math.PI * 2, r = inner + Math.sqrt(rnd()) * (outer - inner);
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  for (let i = 0; i < count; i++) {
    const [x, z] = spot();
    tufts.setMatrixAt(i, m.makeScale(1, 0.6 + rnd(), 1).setPosition(x, 0.1, z));
  }
  for (let i = 0; i < blooms.count; i++) {
    const [x, z] = spot();
    blooms.setMatrixAt(i, m.makeTranslation(x, 0.17 + rnd() * 0.08, z));
    blooms.setColorAt(i, colors[(rnd() * colors.length) | 0]);
  }
  tufts.receiveShadow = true;
  parent.add(tufts, blooms);
  return { tufts, blooms };
}

/** A ring of faceted, snow-capped peaks (a nod to the Wasatch range). */
export function mountains(parent, { radius = 90, count = 26, base = 0x5f6a92, seed = 11 } = {}) {
  const rnd = seeded(seed);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 });
  const rock = new THREE.Color(base), snow = new THREE.Color(0xf4f3fb);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rnd() * 0.15;
    const h = 11 + rnd() * 17, r = 11 + rnd() * 9;
    const geo = new THREE.ConeGeometry(r, h, 7, 5).toNonIndexed();
    const pos = geo.attributes.position;
    const colors = [];
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
      const k = (y + h / 2) / h;
      if (k < 0.98 && k > 0.02) {
        const n = Math.sin(x * 1.7 + y * 2.3 + i) * Math.cos(z * 1.9 + y);
        pos.setXYZ(v, x * (1 + n * 0.22), y + n * 0.7, z * (1 + n * 0.22));
      }
      const c = k > 0.66 ? snow : rock.clone().offsetHSL(0, 0, (k - 0.3) * 0.12);
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const d = radius + rnd() * 18;
    mesh(geo, material, [Math.cos(a) * d, h / 2 - 1.5, Math.sin(a) * d], parent).castShadow = false;
  }
}

export function house(parent, x, z, { w = 2.4, h = 2, d = 2.2, wall = 0xf2dcc0, roof = P.red, lit = true, rot = 0 } = {}) {
  const g = group(parent, [x, 0, z], rot);
  box(g, [w, h, d], wall, [0, h / 2, 0], 0.08);
  const top = cone(g, Math.max(w, d) * 0.78, 1.15, roof, [0, h + 0.55, 0], 4);
  top.rotation.y = Math.PI / 4;
  box(g, [0.5, 0.85, 0.08], P.woodDark, [0, 0.43, d / 2 + 0.02], 0.03);
  const pane = lit ? glow(0xffd58a, 1.1) : mat(0x8fb8d8, { roughness: 0.2 });
  for (const s of [-1, 1]) box(g, [0.44, 0.44, 0.06], pane, [s * w * 0.29, h * 0.66, d / 2 + 0.02], 0.02);
  box(g, [0.3, 0.6, 0.3], P.stoneDark, [w * 0.24, h + 0.85, -0.2], 0.04);
  return g;
}

export function lampPost(parent, x, z, { light = false, h = 2.6 } = {}) {
  const g = group(parent, [x, 0, z]);
  cyl(g, 0.06, 0.1, h, 0x34303f, [0, h / 2, 0], 8);
  box(g, [0.28, 0.32, 0.28], glow(0xffcf7a, 1.8), [0, h + 0.12, 0], 0.06);
  cone(g, 0.28, 0.2, 0x34303f, [0, h + 0.38, 0], 4).rotation.y = Math.PI / 4;
  if (light) {
    const l = new THREE.PointLight(0xffbd6b, 9, 8, 1.8);
    l.position.set(0, h, 0);
    g.add(l);
  }
  return g;
}

/** Sagging string of warm bulbs between two points. */
export function stringLights(parent, a, b, { count = 14, sag = 0.6, colors = [0xffd27a] } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const pts = [];
  for (let i = 0; i <= count; i++) {
    const k = i / count;
    const p = A.clone().lerp(B, k);
    p.y -= Math.sin(k * Math.PI) * sag;
    pts.push(p);
    if (i > 0 && i < count) ball(parent, 0.07, glow(colors[i % colors.length], 2.2), [p.x, p.y - 0.08, p.z], 8).castShadow = false;
  }
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x3a3040 }));
  parent.add(line);
}

export function cloud(parent, x, y, z, scale = 1) {
  const g = group(parent, [x, y, z]);
  const m = mat(0xffffff, { roughness: 1, emissive: 0x8890a8, emissiveIntensity: 0.25 });
  for (const [dx, dy, r] of [[0, 0, 1.4], [1.4, -0.2, 1], [-1.4, -0.25, 0.95], [0.5, 0.6, 0.9]]) {
    ball(g, r, m, [dx, dy, 0], 12).castShadow = false;
  }
  g.scale.set(scale, scale * 0.7, scale);
  return g;
}
