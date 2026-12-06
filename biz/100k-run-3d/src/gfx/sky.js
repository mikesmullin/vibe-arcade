// Gradient sky dome with sun glow and stars, plus a matching light rig.
import * as THREE from "three";
import { QUALITY } from "../config.js";

export const SKIES = {
  dusk:    { top: 0x2b3470, mid: 0xc9718f, low: 0xffb877, sun: 0xffa25e, sunI: 2.5, hemi: 0xaab4ff, ground: 0x6b4a3a, hemiI: 1.0, stars: 0.5, dir: [-14, 14, 12] },
  morning: { top: 0x4c8fe0, mid: 0x9ed0f5, low: 0xffe8c4, sun: 0xfff0d2, sunI: 2.6, hemi: 0xcfe6ff, ground: 0x7a8a5a, hemiI: 1.1, stars: 0, dir: [-12, 22, 14] },
  noon:    { top: 0x2f78d8, mid: 0x7fc4f5, low: 0xd8f0ff, sun: 0xffffff, sunI: 2.7, hemi: 0xd6ecff, ground: 0x6f8a4f, hemiI: 1.05, stars: 0, dir: [6, 26, 12] },
  autumn:  { top: 0x4a66b0, mid: 0xe0a58a, low: 0xffd59a, sun: 0xffc07a, sunI: 2.6, hemi: 0xd8ccff, ground: 0x8a6a3a, hemiI: 1.0, stars: 0, dir: [14, 15, 12] },
  winter:  { top: 0x5a76a8, mid: 0xaec3e0, low: 0xe9eef7, sun: 0xdfe9ff, sunI: 1.8, hemi: 0xdce8ff, ground: 0x9aa4b8, hemiI: 1.2, stars: 0, dir: [10, 18, 14] },
  indoor:  { top: 0x1c1626, mid: 0x4a3350, low: 0x8a5a52, sun: 0xffd2a0, sunI: 1.9, hemi: 0xffe2c4, ground: 0x4a3426, hemiI: 0.9, stars: 0.3, dir: [10, 18, 14] },
  night:   { top: 0x060a22, mid: 0x1b2456, low: 0x4b3f7a, sun: 0x9db4ff, sunI: 1.4, hemi: 0x7f8fe0, ground: 0x2a2240, hemiI: 1.0, stars: 1, dir: [-10, 20, 10] },
  storm:   { top: 0x1a2030, mid: 0x3a4456, low: 0x5a6272, sun: 0x9fb0c8, sunI: 0.9, hemi: 0x93a4c0, ground: 0x2a2a30, hemiI: 0.9, stars: 0, dir: [-8, 20, 8] },
  sunset:  { top: 0x3a2f78, mid: 0xf0707a, low: 0xffc15e, sun: 0xff8a48, sunI: 2.4, hemi: 0xffc2d0, ground: 0x7a4a4a, hemiI: 1.0, stars: 0.25, dir: [2, 8, -20] },
};

export function createSky(scene, name, envMap) {
  const uniforms = {
    top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() },
    sunColor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, stars: { value: 0 }, time: { value: 0 },
  };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(400, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
      vertexShader: `varying vec3 dir; void main(){ dir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform vec3 top, mid, low, sunColor, sunDir; uniform float stars, time; varying vec3 dir;
        float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
        void main(){
          float h = dir.y;
          vec3 c = mix(low, mid, smoothstep(-0.02, 0.18, h));
          c = mix(c, top, smoothstep(0.12, 0.6, h));
          float s = max(dot(dir, normalize(vec3(sunDir.x, sunDir.y * 0.45, -abs(sunDir.z)))), 0.0);
          c += sunColor * (pow(s, 600.0) * 1.2 + pow(s, 14.0) * 0.18);
          vec3 cell = floor(dir * 190.0);
          float r = hash(cell);
          c += stars * step(0.9975, r) * smoothstep(0.08, 0.35, h) * (0.5 + 0.5 * sin(time * 2.0 + r * 900.0));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  dome.frustumCulled = false;
  scene.add(dome);

  const hemi = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(QUALITY.shadowSize, QUALITY.shadowSize);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 3;
  scene.add(hemi, sun);

  scene.fog = new THREE.Fog(0xffffff, 45, 190);
  scene.environment = envMap;
  scene.environmentIntensity = 0.22;

  const apply = (key) => {
    const p = SKIES[key];
    uniforms.top.value.set(p.top); uniforms.mid.value.set(p.mid); uniforms.low.value.set(p.low);
    uniforms.sunColor.value.set(p.sun); uniforms.stars.value = p.stars;
    uniforms.sunDir.value.set(...p.dir).normalize();
    hemi.color.set(p.hemi); hemi.groundColor.set(p.ground); hemi.intensity = p.hemiI;
    sun.color.set(p.sun); sun.intensity = p.sunI; sun.position.set(...p.dir);
    scene.fog.color.set(p.low).lerp(new THREE.Color(p.mid), 0.5);
  };
  apply(name);
  return { apply, update: (t) => { uniforms.time.value = t; }, sun, hemi };
}
