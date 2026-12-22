// MINIPLANT — Martian backdrop & terrain.
// Owns: shader sky dome, procedural regolith mesh, horizon mesas / volcano, regolith
// rocks, painted service-pad markings and rover tracks. Everything is deterministic,
// geometry-only and uses no external assets.
//
// Exports: GROUND_Y, SITE, SUN_POS, terrainHeightAt, buildTerrain, buildSky,
//          buildHorizon, buildRocks, buildPadMarkings, buildTracks.

import * as THREE from 'three';
import { group, lerp, clamp, smoothstep, TAU } from '../core/geometry.js';
import { makeTexture, mulberry32 } from '../core/textures.js';

export const GROUND_Y = -0.86;
export const SUN_POS = [-24, 26, -18];

// Shared site plan: mars.js places hardware on these exact anchors and the pad
// markings are painted from the same numbers, so nothing floats or drifts.
export const SITE = {
  rover: { x: -4.8, z: -11.4, yaw: 0.42 },
  mast: { x: 6.7, z: -9.2 },
  flag: { x: 5.3, z: -11.8 },
  sign: { x: -1.9, z: -9.9, yaw: 0.14 },
  lz: { x: 11.4, z: -10.6 },
  solar: { xs: [11.35, 13.4, 15.45], zs: [-6.9, -5.2, -3.5, -1.8], tilt: 0.52, pw: 1.85, pl: 1.5, py: 1.16 },
  cabinet: { x: 9.95, z: -0.95 },
  lights: [
    [-0.45, -9.35], [1.25, -10.95], [2.75, -9.95], [4.15, -11.65], [5.55, -10.2],
    [6.95, -11.5], [8.35, -10.2], [9.75, -11.6], [-3.2, -9.95], [2.95, -12.45],
  ],
  cargoNear: [
    [-2.25, -12.3, 0.26, 0.62, 0.5, 0.56],
    [-1.42, -12.98, -0.32, 0.5, 0.4, 0.46],
  ],
  path: [[0.4, -9.55], [2.2, -10.4], [4.6, -11.0], [7.0, -10.8], [9.4, -10.9], [11.4, -11.15]],
  branch: [[2.2, -10.4], [-0.2, -11.0], [-2.5, -11.35]],
};

// ---------------------------------------------------------------------------
// Deterministic value noise
// ---------------------------------------------------------------------------
function hash2(ix, iz) {
  let h = Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hash2(ix, iz), hash2(ix + 1, iz), ux), lerp(hash2(ix, iz + 1), hash2(ix + 1, iz + 1), ux), uz);
}
function fbm(x, z, oct = 4) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i += 1) {
    s += a * vnoise(x, z); n += a;
    x = x * 2.03 + 17.1; z = z * 2.03 - 9.4; a *= 0.5;
  }
  return s / n;
}

// ---------------------------------------------------------------------------
// Site grading: flat service apron + local pads, then dunes, craters & basin rise
// ---------------------------------------------------------------------------
const FLATS = [
  { cx: 0, cz: 0.7, hx: 13, hz: 14.3, soft: 5.5 },        // main apron: x[-13,13], z[-13.6,15]
  { cx: 13.55, cz: -4.3, hx: 3.25, hz: 3.9, soft: 3.0 },  // solar pad
  { cx: -4.8, cz: -11.4, r: 3.25, soft: 3.4 },            // rover bay
  { cx: 11.4, cz: -10.6, r: 3.15, soft: 3.2 },            // cargo LZ
];
function flatAt(x, z) {
  let m = 0;
  for (const f of FLATS) {
    let d;
    if (f.r !== undefined) d = Math.hypot(x - f.cx, z - f.cz) - f.r;
    else d = Math.hypot(Math.max(Math.abs(x - f.cx) - f.hx, 0), Math.max(Math.abs(z - f.cz) - f.hz, 0));
    m = Math.max(m, 1 - smoothstep(0, f.soft, Math.max(0, d)));
  }
  return m;
}

const CRATERS = [
  { x: -14, z: -31, r: 8.5, depth: 1.9, rim: 1.05 },
  { x: 12.5, z: -35.5, r: 6.2, depth: 1.35, rim: 0.8 },
  { x: -33, z: -46, r: 11, depth: 2.4, rim: 1.4 },
  { x: 27, z: -79, r: 13, depth: 2.8, rim: 1.5 },
  { x: -46, z: -14, r: 11, depth: 2.0, rim: 1.2 },
  { x: 54, z: -28, r: 15, depth: 2.6, rim: 1.5 },
  { x: -66, z: -84, r: 16, depth: 3.2, rim: 1.8 },
  { x: 6, z: -66, r: 7, depth: 1.3, rim: 0.8 },
];
function craterAt(c, x, z) {
  const d = Math.hypot(x - c.x, z - c.z) / c.r;
  if (d > 1.75) return 0;
  const bowl = -c.depth * Math.pow(Math.max(0, 1 - d * d), 1.6);
  const rim = c.rim * Math.exp(-Math.pow((d - 1.02) / 0.17, 2));
  return (bowl + rim) * smoothstep(1.75, 1.3, d);
}
function duneAt(x, z) {
  const dist = Math.hypot(x, z + 22);
  const amp = 0.85 + 3.3 * smoothstep(22, 115, dist);
  const n1 = fbm(x * 0.034 + 11.3, z * 0.044 - 7.1, 4);
  const n2 = fbm(x * 0.092 - 3.7, z * 0.105 + 9.2, 3);
  let h = (n1 - 0.5) * 3.0 * amp + (n2 - 0.5) * 1.0 * amp;
  const ridge = Math.pow(Math.abs(Math.sin(x * 0.06 + z * 0.03 + n1 * 4.2 + 0.7)), 2.0);
  h += (ridge - 0.38) * 1.4 * amp * smoothstep(14, 48, dist);
  h += (fbm(x * 0.37 + 2.1, z * 0.37 - 5.3, 2) - 0.5) * 0.5 * smoothstep(9, 26, dist);
  h += smoothstep(85, 205, dist) * 5.2;
  for (const c of CRATERS) h += craterAt(c, x, z);
  return h;
}
// World-space ground height. Flat pads sit at GROUND_Y with a faint wind ripple.
export function terrainHeightAt(x, z) {
  const f = flatAt(x, z);
  const micro = 0.011 * Math.sin(x * 2.1 + z * 1.3) + 0.007 * Math.sin(x * 4.7 - z * 3.3 + 1.2);
  return GROUND_Y + duneAt(x, z) * (1 - f) + micro * f;
}

// ---------------------------------------------------------------------------
// Regolith mesh — 300 x 340 m, vertex-coloured, grain-textured
// ---------------------------------------------------------------------------
function makeGrainTexture() {
  return makeTexture(256, 256, (c, w, h) => {
    const rng = mulberry32(404);
    c.fillStyle = '#f0ebe3'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5400; i += 1) {
      const x = rng() * w, y = rng() * h, r = 0.5 + rng() * 1.7;
      c.fillStyle = rng() > 0.45
        ? 'rgba(52,32,24,' + (0.04 + rng() * 0.18) + ')'
        : 'rgba(255,244,228,' + (0.05 + rng() * 0.2) + ')';
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
    for (let i = 0; i < 44; i += 1) {
      const y = rng() * h, x = rng() * w, len = 30 + rng() * 90;
      c.strokeStyle = rng() > 0.5 ? 'rgba(70,42,30,0.10)' : 'rgba(255,236,212,0.14)';
      c.lineWidth = 1 + rng() * 2.4;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + len * 0.5, y + 6, x + len, y + (rng() - 0.5) * 9); c.stroke();
    }
  }, { repeat: [46, 52] });
}

export function buildTerrain() {
  const root = group(null, 'mars-terrain');
  const NX = 221, NZ = 241, X0 = -150, X1 = 150, Z0 = -218, Z1 = 122;
  const stepX = (X1 - X0) / (NX - 1), stepZ = (Z1 - Z0) / (NZ - 1);
  const pos = new Float32Array(NX * NZ * 3);
  const col = new Float32Array(NX * NZ * 3);
  const uv = new Float32Array(NX * NZ * 2);
  const hs = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j += 1) {
    const z = Z0 + j * stepZ;
    for (let i = 0; i < NX; i += 1) {
      const x = X0 + i * stepX, k = j * NX + i;
      hs[k] = terrainHeightAt(x, z);
      pos[k * 3] = x; pos[k * 3 + 1] = hs[k]; pos[k * 3 + 2] = z;
      uv[k * 2] = i / (NX - 1); uv[k * 2 + 1] = j / (NZ - 1);
    }
  }
  const index = new Uint32Array((NX - 1) * (NZ - 1) * 6);
  let q = 0;
  for (let j = 0; j < NZ - 1; j += 1) {
    for (let i = 0; i < NX - 1; i += 1) {
      const a = j * NX + i, b = a + 1, c = a + NX, d = c + 1;
      index[q++] = a; index[q++] = c; index[q++] = b;
      index[q++] = b; index[q++] = c; index[q++] = d;
    }
  }
  const cRust = new THREE.Color('#a04f30'), cOchre = new THREE.Color('#cd8a54'), cDust = new THREE.Color('#dfa878');
  const cDark = new THREE.Color('#4c2920'), cBasalt = new THREE.Color('#3d2622'), cPad = new THREE.Color('#b87a51');
  const tmp = new THREE.Color();
  for (let j = 0; j < NZ; j += 1) {
    const z = Z0 + j * stepZ;
    for (let i = 0; i < NX; i += 1) {
      const x = X0 + i * stepX, k = j * NX + i;
      const xl = Math.max(0, i - 1), xr = Math.min(NX - 1, i + 1), zu = Math.max(0, j - 1), zd = Math.min(NZ - 1, j + 1);
      const gx = (hs[j * NX + xr] - hs[j * NX + xl]) / ((xr - xl) * stepX);
      const gz = (hs[zd * NX + i] - hs[zu * NX + i]) / ((zd - zu) * stepZ);
      const slope = Math.hypot(gx, gz);
      const n = fbm(x * 0.12 + 3.7, z * 0.12 - 2.2, 3);
      const nf = fbm(x * 0.55 - 8.0, z * 0.55 + 1.0, 2);
      const patch = vnoise(x * 0.03 + 51.0, z * 0.03 - 20.0);
      tmp.copy(cRust).lerp(cOchre, smoothstep(0.28, 0.72, n));
      tmp.lerp(cDark, smoothstep(0.16, 0.62, slope) * (0.5 + 0.5 * n) * 0.85);
      tmp.lerp(cDust, (1 - smoothstep(0.05, 0.34, slope)) * smoothstep(0.35, 0.8, nf) * 0.55);
      tmp.lerp(cBasalt, smoothstep(0.6, 0.86, patch) * 0.4);
      tmp.lerp(cPad, flatAt(x, z) * (0.42 + 0.2 * nf));
      tmp.multiplyScalar(0.86 + hash2(i * 7 + 3, j * 5 + 11) * 0.3);
      col[k * 3] = tmp.r; col[k * 3 + 1] = tmp.g; col[k * 3 + 2] = tmp.b;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: makeGrainTexture(), roughness: 0.96, metalness: 0.0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'regolith';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  root.add(mesh);
  return root;
}

// ---------------------------------------------------------------------------
// Sky dome — dusty peach horizon, honey-rose mid sky, deep brown zenith.
// Sun disc, corona, dust bands, stars, Earth as a pale dot and Phobos.
// ---------------------------------------------------------------------------
const SKY_VERT = [
  'varying vec3 vDir;',
  'void main() {',
  '  vec4 wp = modelMatrix * vec4(position, 1.0);',
  '  vDir = wp.xyz - cameraPosition;',
  '  gl_Position = projectionMatrix * viewMatrix * wp;',
  '}',
].join('\n');

const SKY_FRAG = [
  'uniform vec3 uSunDir; uniform vec3 uEarthDir; uniform vec3 uPhobosDir;',
  'uniform vec3 uC0; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3; uniform vec3 uC4;',
  'uniform vec3 uGlow; uniform vec3 uFog; uniform vec3 uSunCol;',
  'uniform float uDusk; uniform float uStorm; uniform float uNight; uniform float uTime; uniform float uSunPow;',
  'varying vec3 vDir;',
  'float h21(vec2 p) { p = fract(p * vec2(127.31, 311.7)); p += dot(p, p + 34.53); return fract(p.x * p.y); }',
  'float n2(vec2 p) {',
  '  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);',
  '  float a = h21(i), b = h21(i + vec2(1.0, 0.0)), c = h21(i + vec2(0.0, 1.0)), d = h21(i + vec2(1.0, 1.0));',
  '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
  '}',
  'float fbm(vec2 p) { float s = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { s += a * n2(p); p = p * 2.03 + vec2(13.1, 7.7); a *= 0.5; } return s; }',
  'void main() {',
  '  vec3 d = normalize(vDir);',
  '  float h = d.y; float hh = clamp(h, 0.0, 1.0);',
  '  float sa = acos(clamp(dot(d, uSunDir), -1.0, 1.0));',
  '  float az = atan(d.x, -d.z);',
  '  float saz = atan(uSunDir.x, -uSunDir.z);',
  '  float daz = abs(atan(sin(az - saz), cos(az - saz)));',
  '  float sunSide = exp(-daz * daz * 0.5);',
  '  vec3 col = mix(uC0, uC1, smoothstep(0.0, 0.05, hh));',
  '  col = mix(col, uC2, smoothstep(0.05, 0.13, hh));',
  '  col = mix(col, uC3, smoothstep(0.13, 0.34, hh));',
  '  col = mix(col, uC4, smoothstep(0.34, 0.72, hh));',
  '  col = mix(col, uGlow, 0.32 * sunSide * exp(-hh * 3.2));',
  '  float band = exp(-hh * 20.0) * (0.5 + 0.5 * sunSide);',
  '  col = mix(col, uGlow, band * 0.5);',
  '  float w1 = fbm(vec2(az * 3.2 + uTime * 0.005, hh * 22.0 - 1.3 - uTime * 0.003));',
  '  float w2 = fbm(vec2(az * 7.2 - 2.0 - uTime * 0.007, hh * 48.0 + 4.0));',
  '  float haze = smoothstep(0.004, 0.035, hh) * (1.0 - smoothstep(0.055, 0.17, hh));',
  '  col = mix(col, uGlow, haze * (0.12 + 0.5 * smoothstep(0.38, 0.8, w1)) * (0.65 + 0.45 * sunSide));',
  '  float cirrus = smoothstep(0.52, 0.84, w1 * 0.62 + w2 * 0.38) * smoothstep(0.05, 0.115, hh) * (1.0 - smoothstep(0.2, 0.45, hh));',
  '  col = mix(col, uGlow, cirrus * 0.2);',
  '  col = mix(uFog, col, smoothstep(-0.012, 0.05, hh));',
  // fine dust scatters blue light forward: the Martian sunset is blue around the sun
  '  col = mix(col, vec3(0.30, 0.50, 0.78), uDusk * clamp(exp(-sa * 3.6) * 1.35, 0.0, 0.92));',
  '  col = mix(col, uFog, uStorm * 0.82);',
  '  float disc = 1.0 - smoothstep(0.0095, 0.0125, sa);',
  '  float halo = exp(-sa * 9.0) * 0.55 + exp(-sa * 2.6) * 0.2;',
  '  col += uSunCol * (disc * 6.0 + halo) * uSunPow;',
  '  vec2 suv = vec2(atan(d.z, d.x), asin(clamp(d.y, -1.0, 1.0))) * vec2(58.0, 42.0);',
  '  vec2 cell = floor(suv); vec2 fc = fract(suv);',
  '  float rnd = h21(cell + 17.0);',
  '  vec2 sp = vec2(0.25 + 0.5 * h21(cell + 3.0), 0.25 + 0.5 * h21(cell + 9.0));',
  '  float star = step(0.82, rnd) * (1.0 - smoothstep(0.0, 0.07, length(fc - sp)));',
  '  star *= 0.45 + 0.55 * h21(cell + 29.0);',
  '  star *= 0.7 + 0.3 * sin(uTime * (1.4 + rnd * 5.0) + rnd * 41.0);',
  '  col += vec3(0.82, 0.86, 1.0) * star * smoothstep(0.03, 0.22, hh) * 1.15 * uNight * uNight * (1.0 - uStorm);',
  '  float eA = length(cross(d, uEarthDir));',
  '  float eD = 1.0 - smoothstep(0.0012, 0.0019, eA);',
  '  float eG = exp(-eA * 95.0) * 0.5;',
  '  col += vec3(0.42, 0.72, 1.0) * (eD * 1.5 + eG) * uNight * (1.0 - uStorm);',
  '  float pA = length(cross(d, uPhobosDir));',
  '  vec3 pt1 = normalize(cross(uPhobosDir, vec3(0.0, 1.0, 0.0)));',
  '  float pa = atan(dot(d, cross(uPhobosDir, pt1)), dot(d, pt1));',
  '  float pr = 0.0052 * (0.72 + 0.2 * sin(pa * 2.0 + 0.8) + 0.08 * sin(pa * 5.0));',
  '  float pD = 1.0 - smoothstep(pr - 0.0005, pr + 0.0006, pA);',
  '  vec3 pcol = mix(vec3(0.42, 0.31, 0.26), vec3(0.68, 0.56, 0.48), 0.5 + 0.5 * sin(pa * 3.0 + 1.0));',
  '  col = mix(col, pcol * mix(1.0, 0.62, uNight), pD * mix(0.35, 0.95, uNight) * (1.0 - uStorm));',
  '  gl_FragColor = vec4(col, 1.0);',
  '  #include <tonemapping_fragment>',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const SKY_DAY = {
  c0: new THREE.Color('#f4b688'), c1: new THREE.Color('#e59a6d'), c2: new THREE.Color('#b56c58'),
  c3: new THREE.Color('#73414a'), c4: new THREE.Color('#2a1a23'),
  glow: new THREE.Color('#ffd2a0'), sun: new THREE.Color('#ffe2bd'),
};
const SKY_NIGHT = {
  c0: new THREE.Color('#75618a'), c1: new THREE.Color('#514570'), c2: new THREE.Color('#322b58'),
  c3: new THREE.Color('#1a1a3c'), c4: new THREE.Color('#070914'),
  glow: new THREE.Color('#8f8fd4'), sun: new THREE.Color('#c3ceff'),
};

export function buildSky(ctx) {
  const cam = ctx && ctx.camera ? ctx.camera : null;
  const R = Math.max(80, Math.min(190, (cam && cam.far ? cam.far : 600) * 0.55));
  const sunDir = new THREE.Vector3(SUN_POS[0], SUN_POS[1], SUN_POS[2]).normalize();
  const U = {
    uSunDir: { value: sunDir },
    uEarthDir: { value: new THREE.Vector3(0.0781, 0.0993, -0.992).normalize() },
    uPhobosDir: { value: new THREE.Vector3(-0.2572, 0.1132, -0.9597).normalize() },
    uC0: { value: new THREE.Color() }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() },
    uC3: { value: new THREE.Color() }, uC4: { value: new THREE.Color() },
    uGlow: { value: new THREE.Color() }, uFog: { value: new THREE.Color('#b87458') }, uSunCol: { value: new THREE.Color() },
    uDusk: { value: 0 }, uStorm: { value: 0 }, uNight: { value: 0 }, uTime: { value: 0 }, uSunPow: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({
    name: 'MarsSkyShader', uniforms: U, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG,
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 24), material);
  mesh.name = 'sky-dome';
  mesh.renderOrder = -1000;
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  const root = group(null, 'mars-sky');
  root.add(mesh);
  const warmGlow = new THREE.Color('#ffc784');
  return {
    group: root,
    mesh,
    material,
    update(night, time, warmth, fogColor, sun, dusk = 0, storm = 0) {
      if (sun) sunDir.set(sun[0], sun[1], sun[2]).normalize();
      U.uDusk.value = dusk * (1 - storm); U.uStorm.value = storm;
      const t = clamp(night, 0, 1);
      U.uNight.value = t;
      U.uTime.value = time;
      U.uC0.value.copy(SKY_DAY.c0).lerp(SKY_NIGHT.c0, t);
      U.uC1.value.copy(SKY_DAY.c1).lerp(SKY_NIGHT.c1, t);
      U.uC2.value.copy(SKY_DAY.c2).lerp(SKY_NIGHT.c2, t);
      U.uC3.value.copy(SKY_DAY.c3).lerp(SKY_NIGHT.c3, t);
      U.uC4.value.copy(SKY_DAY.c4).lerp(SKY_NIGHT.c4, t);
      U.uGlow.value.copy(SKY_DAY.glow).lerp(SKY_NIGHT.glow, t).lerp(warmGlow, (1 - t) * clamp(warmth, 0, 1) * 0.4);
      U.uSunCol.value.copy(SKY_DAY.sun).lerp(SKY_NIGHT.sun, t);
      U.uSunPow.value = (sun && sun[1] < -0.03 ? 0 : 1) * (1 - storm * 0.93);
      if (fogColor) U.uFog.value.copy(fogColor);
    },
  };
}

// ---------------------------------------------------------------------------
// Horizon: layered mesas, a right-hand ridge and hazy shield volcanoes
// ---------------------------------------------------------------------------
const MESA_PALETTE = ['#8d4a31', '#b2724a', '#7a4230', '#bd8759', '#965539', '#c49165', '#8a4932', '#a76543', '#cfa074'].map((h) => new THREE.Color(h));
const VOLCANO_PALETTE = ['#5b3a33', '#6e473b', '#543630', '#7d5444', '#66423a', '#8a604c', '#735043', '#9a745c', '#b08a6e'].map((h) => new THREE.Color(h));

const MESA_RINGS = [
  [-0.3, 1.72], [-0.1, 1.34], [0.04, 1.12], [0.12, 1.0], [0.32, 0.97], [0.37, 0.88],
  [0.57, 0.84], [0.62, 0.75], [0.82, 0.71], [0.88, 0.64], [1.0, 0.6],
];
const VOLCANO_RINGS = [
  [-0.3, 1.7], [-0.12, 1.3], [0.0, 1.0], [0.08, 0.9], [0.2, 0.76], [0.34, 0.61],
  [0.5, 0.47], [0.66, 0.35], [0.8, 0.26], [0.9, 0.2], [0.97, 0.16], [1.0, 0.115],
];

function buildForm(ringDefs, R, H, seed, seg, palette, opts = {}) {
  const { gully = 0.05, capDrop = 0.98 } = opts;
  const rng = mulberry32(seed * 977 + 13);
  const phase = rng() * TAU, lobes = 2 + Math.floor(rng() * 2);
  const jit = [];
  for (let a = 0; a < seg; a += 1) jit.push(0.82 + rng() * 0.36);
  const rings = ringDefs.map(([t, rs]) => {
    const row = [];
    for (let a = 0; a < seg; a += 1) {
      const ang = (a / seg) * TAU + phase;
      const lob = 1 + 0.12 * Math.sin(ang * lobes + phase + t * 2.2) + 0.06 * Math.sin(ang * (lobes + 2) - phase * 1.7 + t)
        + gully * (Math.sin(ang * 11 + t * 4.5 + phase) * 0.6 + Math.sin(ang * 19 - t * 7.0) * 0.4);
      const rad = R * rs * jit[a] * lob * (0.96 + rng() * 0.08);
      row.push([Math.cos(ang) * rad, Math.max(t, -0.4) * H, Math.sin(ang) * rad, t]);
    }
    return row;
  });
  const pos = [], col = [];
  const c = new THREE.Color();
  const tri = (A, B, C_) => {
    const t = (A[3] + B[3] + C_[3]) / 3;
    const r = rng();
    const band = Math.floor(clamp(0.08 + t * 0.82 + (r - 0.5) * 0.32, 0, 0.999) * palette.length);
    c.copy(palette[band]).multiplyScalar(0.7 + 0.42 * rng() + 0.14 * t);
    if (rng() < 0.11) c.multiplyScalar(0.74);
    pos.push(A[0], A[1], A[2], B[0], B[1], B[2], C_[0], C_[1], C_[2]);
    for (let k = 0; k < 3; k += 1) col.push(c.r, c.g, c.b);
  };
  for (let ri = 0; ri < rings.length - 1; ri += 1) {
    for (let a = 0; a < seg; a += 1) {
      const a1 = (a + 1) % seg;
      const A = rings[ri][a], B = rings[ri][a1], C_ = rings[ri + 1][a], D = rings[ri + 1][a1];
      tri(A, C_, B); tri(B, C_, D);
    }
  }
  const top = rings[rings.length - 1];
  const cap = [0, H * capDrop, 0, 1.0];
  for (let a = 0; a < seg; a += 1) tri(top[a], cap, top[(a + 1) % seg]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

const FORMATIONS = [
  // lone mesa on the left + companion spire + mid-ground knob
  { kind: 'mesa', x: -34, z: -64, R: 11, H: 15, seed: 3, seg: 20 },
  { kind: 'mesa', x: -46.5, z: -71, R: 6.4, H: 9.5, seed: 7, seg: 16 },
  { kind: 'mesa', x: -22.5, z: -47, R: 4.6, H: 4.4, seed: 12, seg: 14 },
  // stepped ridge on the right
  { kind: 'mesa', x: 17, z: -56, R: 8.2, H: 8.5, seed: 21, seg: 16 },
  { kind: 'mesa', x: 24, z: -61, R: 10.5, H: 12.5, seed: 22, seg: 18 },
  { kind: 'mesa', x: 31.5, z: -67, R: 11.5, H: 15, seed: 23, seg: 18 },
  { kind: 'mesa', x: 40, z: -75, R: 12, H: 13.5, seed: 24, seg: 18 },
  { kind: 'mesa', x: 49, z: -84, R: 10, H: 11, seed: 25, seg: 16 },
  // far rim
  { kind: 'mesa', x: 5, z: -104, R: 15, H: 6.2, seed: 31, seg: 18 },
  { kind: 'mesa', x: -62, z: -112, R: 20, H: 17, seed: 32, seg: 20 },
  { kind: 'mesa', x: 68, z: -122, R: 23, H: 19, seed: 33, seg: 20 },
  { kind: 'mesa', x: -82, z: -84, R: 14, H: 13, seed: 34, seg: 18 },
  { kind: 'mesa', x: -8, z: -128, R: 12, H: 8.5, seed: 35, seg: 16 },
  // small rocky knobs in the mid-ground
  { kind: 'mesa', x: -9.5, z: -37, R: 2.8, H: 2.3, seed: 41, seg: 12 },
  { kind: 'mesa', x: 9.2, z: -42, R: 3.2, H: 2.8, seed: 42, seg: 12 },
  // hazy shield volcanoes
  { kind: 'volcano', x: -18, z: -150, R: 40, H: 23, seed: 51, seg: 40 },
  { kind: 'volcano', x: 66, z: -165, R: 33, H: 15, seed: 52, seg: 32 },
];

export function buildHorizon() {
  const root = group(null, 'mars-horizon');
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1.0, metalness: 0.0, flatShading: true });
  for (const f of FORMATIONS) {
    const geo = f.kind === 'volcano'
      ? buildForm(VOLCANO_RINGS, f.R, f.H, f.seed, f.seg, VOLCANO_PALETTE, { gully: 0.09, capDrop: 0.955 })
      : buildForm(MESA_RINGS, f.R, f.H, f.seed, f.seg, MESA_PALETTE, { gully: 0.05, capDrop: 1.015 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = f.kind + '-' + f.seed;
    mesh.position.set(f.x, terrainHeightAt(f.x, f.z) - 0.55, f.z);
    mesh.castShadow = false; mesh.receiveShadow = false;
    root.add(mesh);
  }
  return root;
}

// ---------------------------------------------------------------------------
// Regolith rocks: instanced scree, pebbles and a few hero boulders
// ---------------------------------------------------------------------------
const ROCK_COLS = ['#8e4d34', '#a4603d', '#703b2b', '#b67c54', '#5f3428', '#9a5a3c'].map((h) => new THREE.Color(h));

function rockGeometry(seed, detail = 1) {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 0.74 + 0.3 * vnoise(x * 1.7 + z * 0.9 + seed * 4.1, y * 1.7 - z * 1.3 + seed * 2.3)
      + 0.14 * vnoise(y * 3.1 + x * 1.4 - seed, z * 3.1 - x * 0.7 + seed * 0.7);
    const k = n * (0.86 + 0.28 * hash2(Math.round(x * 90) + seed * 131, Math.round(y * 90) - Math.round(z * 77)));
    p.setXYZ(i, x * k, y * k * 0.82, z * k);
  }
  geo.computeVertexNormals();
  return geo;
}

function fillRockInstances(parent, geo, mat, list, name) {
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  const d = new THREE.Object3D();
  const c = new THREE.Color();
  list.forEach((it, i) => {
    d.position.set(it.x, it.y, it.z);
    d.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
    d.scale.set(it.sx, it.sy, it.sz);
    d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
    c.copy(ROCK_COLS[it.c % ROCK_COLS.length]).multiplyScalar(0.8 + (it.j ?? 0.5) * 0.4);
    mesh.setColorAt(i, c);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = name;
  parent.add(mesh);
  return mesh;
}

export function buildRocks() {
  const root = group(null, 'mars-rocks');
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, metalness: 0.02 });
  const rng = mulberry32(7719);
  const blocked = (x, z, pad = 0.4) => {
    if (x > -9.7 - pad && x < 9.7 + pad && z > -6.5 - pad && z < 7.7 + pad) return true;
    if (x > 10.0 - pad && x < 17.1 + pad && z > -8.2 - pad && z < -0.6 + pad) return true;
    const circles = [[-4.8, -11.4, 2.9], [SITE.mast.x, SITE.mast.z, 1.9], [11.4, -10.6, 3.15], [-1.8, -12.6, 1.6], [-1.9, -9.9, 0.7], [5.3, -11.8, 0.8]];
    for (const c of circles) if (Math.hypot(x - c[0], z - c[1]) < c[2] + pad) return true;
    return false;
  };
  // 1. medium scree outside the apron
  const mid = [];
  let guard = 0;
  while (mid.length < 128 && guard < 6000) {
    guard += 1;
    const a = rng() * TAU, rr = 14 + Math.pow(rng(), 0.7) * 46;
    const x = Math.cos(a) * rr * 1.15 + (rng() - 0.5) * 8, z = -16 + Math.sin(a) * rr * 0.95;
    if (flatAt(x, z) > 0.16 || blocked(x, z, 0.5)) continue;
    const s = 0.2 + Math.pow(rng(), 1.8) * 0.75;
    mid.push({
      x, z, y: terrainHeightAt(x, z) + s * 0.28, sx: s * (0.8 + rng() * 0.5), sy: s * (0.65 + rng() * 0.5), sz: s * (0.8 + rng() * 0.5),
      rx: (rng() - 0.5) * 0.5, ry: rng() * TAU, rz: (rng() - 0.5) * 0.5, c: Math.floor(rng() * 6), j: rng(),
    });
  }
  const midA = mid.filter((_, i) => i % 2 === 0), midB = mid.filter((_, i) => i % 2 === 1);
  fillRockInstances(root, rockGeometry(3, 1), mat, midA, 'rocks-mid-a');
  fillRockInstances(root, rockGeometry(8, 1), mat, midB, 'rocks-mid-b');
  // 2. pebbles scattered on and around the apron
  const peb = [];
  guard = 0;
  while (peb.length < 300 && guard < 8000) {
    guard += 1;
    const x = -14.5 + rng() * 33.5, z = -15.5 + rng() * 28.5;
    if (blocked(x, z, 0.2)) continue;
    if (blocked(x, z, 0.2) || Math.hypot(x - 2.2, z + 10.6) < 0.8) continue;
    const s = 0.045 + Math.pow(rng(), 2.2) * 0.2;
    peb.push({
      x, z, y: terrainHeightAt(x, z) + s * 0.3, sx: s * (0.8 + rng() * 0.7), sy: s * (0.55 + rng() * 0.5), sz: s * (0.8 + rng() * 0.7),
      rx: (rng() - 0.5) * 0.8, ry: rng() * TAU, rz: (rng() - 0.5) * 0.8, c: Math.floor(rng() * 6), j: rng(),
    });
  }
  fillRockInstances(root, rockGeometry(5, 0), mat, peb, 'rocks-pebbles');
  // 3. hero boulders (hand placed so they frame the window view and the apron)
  const bigs = [
    [-11.6, -8.4, 1.35, 0], [-11.4, 3.4, 1.1, 2], [14.4, 8.9, 1.55, 1], [5.6, -15.7, 1.2, 4],
    [-9.8, -15.6, 1.45, 2], [9.8, -14.9, 1.0, 3], [-1.8, -19.2, 1.55, 0], [3.0, -23.0, 1.25, 5],
    [-17.5, -26.0, 1.95, 1], [13.6, -15.5, 0.85, 4], [-12.4, 11.4, 1.3, 2], [1.2, 12.9, 1.05, 0],
  ];
  bigs.forEach(([x, z, s, c], i) => {
    const geo = rockGeometry(20 + i * 7, 2);
    const m = new THREE.Mesh(geo, mat.clone());
    m.material.color.copy(ROCK_COLS[c]).multiplyScalar(0.92);
    m.position.set(x, terrainHeightAt(x, z) + s * 0.24, z);
    m.rotation.set((rng() - 0.5) * 0.3, rng() * TAU, (rng() - 0.5) * 0.3);
    m.scale.set(s * 1.12, s * 0.84, s * 1.02);
    m.castShadow = true; m.receiveShadow = true;
    m.name = 'boulder-' + i;
    root.add(m);
  });
  return root;
}

// ---------------------------------------------------------------------------
// Painted service-apron markings (one worn, top-down decal sheet)
// ---------------------------------------------------------------------------
function offsetPolyline(pts, d) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    return [p[0] - (dz / l) * d, p[1] + (dx / l) * d];
  });
}

function makePadTexture() {
  const S = 48, X0 = -15.5, Z0 = -15.5, W = 36 * S, H = 31 * S;
  const px = (x) => (x - X0) * S, pz = (z) => (z - Z0) * S;
  return makeTexture(W, H, (c) => {
    c.clearRect(0, 0, W, H);
    c.lineCap = 'round'; c.lineJoin = 'round';
    const CREAM = '240,228,206', AMBER = '255,176,90', MINT = '169,242,200';
    const stroke = (pts, color, alpha, width, dash) => {
      c.save(); c.strokeStyle = 'rgba(' + color + ',' + alpha + ')'; c.lineWidth = width; c.setLineDash(dash || []);
      c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(px(p[0]), pz(p[1])) : c.moveTo(px(p[0]), pz(p[1])))); c.stroke(); c.restore();
    };
    const lane = (pts, half) => {
      for (const sgn of [-1, 1]) stroke(offsetPolyline(pts, sgn * half), AMBER, 0.68, 6, [26, 17]);
    };
    const text = (str, x, z, size, o = {}) => {
      const { col = CREAM, alpha = 0.64, rot = 0, weight = 700, font = "'Unbounded', 'Manrope', sans-serif", spacing = 0, align = 'center' } = o;
      c.save(); c.translate(px(x), pz(z)); c.rotate(rot);
      c.font = weight + ' ' + Math.round(size * S) + 'px ' + font;
      c.textAlign = align; c.textBaseline = 'middle';
      if ('letterSpacing' in c) c.letterSpacing = spacing + 'px';
      c.fillStyle = 'rgba(' + col + ',' + alpha + ')'; c.fillText(str, 0, 0);
      c.restore();
    };
    const bracket = (x, z, hw, hd, leg, color, alpha, width) => {
      c.save(); c.strokeStyle = 'rgba(' + color + ',' + alpha + ')'; c.lineWidth = width;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        c.beginPath(); c.moveTo(px(x + sx * (hw - leg)), pz(z + sz * hd)); c.lineTo(px(x + sx * hw), pz(z + sz * hd)); c.lineTo(px(x + sx * hw), pz(z + sz * (hd - leg))); c.stroke();
      }
      c.restore();
    };

    // 1. long stencilled apron title in front of the cutaway
    text('ARES-04', 6.4, 8.5, 2.0, { alpha: 0.5, weight: 800, spacing: 24 });
    stroke([[1.3, 9.62], [11.5, 9.62]], CREAM, 0.42, 5);
    text('ОРАНЖЕРЕЯ · РАВНИНА УТОПИЯ · СЕКТОР 04', 6.4, 10.12, 0.33, { alpha: 0.55, weight: 600, spacing: 9, font: "'JetBrains Mono', monospace" });

    // 2. solar array bay
    c.save(); c.strokeStyle = 'rgba(' + MINT + ',0.4)'; c.lineWidth = 5; c.setLineDash([22, 15]);
    c.strokeRect(px(10.15), pz(-7.95), (16.9 - 10.15) * S, (7.95 - 0.9) * S); c.restore();
    bracket(10.15, -7.95, 0.55, 0.55, 0.3, MINT, 0.62, 8);
    bracket(16.9, -0.9, 0.55, 0.55, 0.3, MINT, 0.62, 8);
    text('PV ARRAY 04  ·  4.8 кВт', 9.86, -4.5, 0.3, { rot: -Math.PI / 2, col: MINT, alpha: 0.62, font: "'JetBrains Mono', monospace", weight: 600, spacing: 3 });
    text('ВЫСОКОЕ НАПРЯЖЕНИЕ', 10.6, -8.42, 0.26, { col: AMBER, alpha: 0.6, weight: 700, spacing: 5, font: "'JetBrains Mono', monospace" });

    // 3. rover bay — rotated to the parked rover
    c.save(); c.translate(px(SITE.rover.x), pz(SITE.rover.z)); c.rotate(-SITE.rover.yaw);
    c.strokeStyle = 'rgba(' + CREAM + ',0.55)'; c.lineWidth = 8;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * 2.05 * S, z = sz * 2.55 * S, leg = 0.55 * S;
      c.beginPath(); c.moveTo(x - sx * leg, z); c.lineTo(x, z); c.lineTo(x, z - sz * leg); c.stroke();
    }
    c.setLineDash([20, 16]); c.lineWidth = 5; c.strokeStyle = 'rgba(' + AMBER + ',0.5)';
    for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 2.05 * S, -1.75 * S); c.lineTo(sx * 2.05 * S, 1.75 * S); c.stroke(); }
    c.restore();
    c.save(); c.translate(px(SITE.rover.x + 1.2), pz(SITE.rover.z + 3.15)); c.rotate(-SITE.rover.yaw);
    c.font = "700 30px 'JetBrains Mono', monospace"; c.textAlign = 'center'; c.fillStyle = 'rgba(' + CREAM + ',0.62)';
    if ('letterSpacing' in c) c.letterSpacing = '5px';
    c.fillText('BAY-02 · РОВЕР «ТОПОЛЬ»', 0, 0); c.restore();

    // 4. cargo landing zone
    const lz = SITE.lz;
    c.save(); c.strokeStyle = 'rgba(' + AMBER + ',0.72)'; c.lineWidth = 11;
    c.beginPath(); c.arc(px(lz.x), pz(lz.z), 2.82 * S, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(' + CREAM + ',0.58)'; c.lineWidth = 5; c.setLineDash([24, 18]);
    c.beginPath(); c.arc(px(lz.x), pz(lz.z), 2.4 * S, 0, TAU); c.stroke(); c.setLineDash([]);
    c.lineWidth = 7; c.strokeStyle = 'rgba(' + CREAM + ',0.6)';
    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * TAU, r0 = 2.48 * S, r1 = (i % 6 === 0 ? 2.72 : 2.62) * S;
      c.beginPath(); c.moveTo(px(lz.x) + Math.cos(a) * r0, pz(lz.z) + Math.sin(a) * r0); c.lineTo(px(lz.x) + Math.cos(a) * r1, pz(lz.z) + Math.sin(a) * r1); c.stroke();
    }
    c.restore();
    text('LZ-04', lz.x, lz.z - 2.02, 0.62, { alpha: 0.66, weight: 800, spacing: 8 });
    text('ГРУЗОВОЙ СТОЛ · 2.6 т', lz.x, lz.z + 2.08, 0.3, { alpha: 0.6, weight: 600, spacing: 5, font: "'JetBrains Mono', monospace" });

    // 5. walkways + footprints
    lane(SITE.path, 0.52); lane(SITE.branch, 0.46);
    const walk = (pts, step, size) => {
      const P = [];
      for (let i = 0; i < pts.length - 1; i += 1) {
        const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
        const n = Math.max(1, Math.round(len / step));
        for (let k = 0; k < n; k += 1) { const t = (k + 0.5) / n; P.push([a[0] + dx * t, a[1] + dz * t, Math.atan2(dz, dx)]); }
      }
      P.forEach((p, i) => {
        const side = i % 2 ? 1 : -1;
        c.save();
        c.translate(px(p[0] - Math.sin(p[2]) * side * size * 0.5), pz(p[1] + Math.cos(p[2]) * side * size * 0.5));
        c.rotate(p[2] + side * 0.14);
        c.fillStyle = 'rgba(' + CREAM + ',0.3)';
        c.beginPath(); c.ellipse(0, 0, size * 0.5, size * 0.19, 0, 0, TAU); c.fill();
        c.beginPath(); c.ellipse(size * 0.62, 0, size * 0.19, size * 0.16, 0, 0, TAU); c.fill();
        c.restore();
      });
    };
    walk(SITE.path, 0.66, 0.27); walk(SITE.branch, 0.66, 0.27);

    // 6. antenna keep-clear ring
    c.save(); c.strokeStyle = 'rgba(' + AMBER + ',0.55)'; c.lineWidth = 5; c.setLineDash([16, 13]);
    c.beginPath(); c.arc(px(SITE.mast.x), pz(SITE.mast.z), 1.62 * S, 0, TAU); c.stroke(); c.restore();

    // 7. compass rose
    const cx = px(-10.6), cz = pz(-7.4), cr = 0.72 * S;
    c.save(); c.strokeStyle = 'rgba(' + CREAM + ',0.5)'; c.lineWidth = 5;
    c.beginPath(); c.arc(cx, cz, cr, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(cx - 0.56 * S, cz); c.lineTo(cx + 0.62 * S, cz);
    c.moveTo(cx + 0.3 * S, cz - 0.2 * S); c.lineTo(cx + 0.64 * S, cz); c.lineTo(cx + 0.3 * S, cz + 0.2 * S); c.stroke(); c.restore();
    text('N', -9.62, -7.4, 0.32, { alpha: 0.62, weight: 800 });

    // 8. service-road chevrons toward the cargo bay
    for (let i = 0; i < 4; i += 1) {
      const x = 9.1 + i * 0.0, z = -8.4 - i * 0.5;
      c.save(); c.strokeStyle = 'rgba(' + AMBER + ',0.48)'; c.lineWidth = 7; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(px(x - 0.3), pz(z - 0.18)); c.lineTo(px(x + 0.06), pz(z + 0.1)); c.lineTo(px(x - 0.3), pz(z + 0.38)); c.stroke(); c.restore();
    }

    // 9. wear: punch speckles and scuffs so the paint reads as sun-bleached
    const rng = mulberry32(606);
    c.save(); c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 9500; i += 1) {
      const r = 0.6 + rng() * rng() * 5.5;
      c.fillStyle = 'rgba(0,0,0,' + (0.1 + rng() * 0.42) + ')';
      c.beginPath(); c.arc(rng() * W, rng() * H, r, 0, TAU); c.fill();
    }
    for (let i = 0; i < 46; i += 1) {
      const x = rng() * W, y = rng() * H, len = 40 + rng() * 160, a = (rng() - 0.5) * 0.7;
      c.strokeStyle = 'rgba(0,0,0,' + (0.15 + rng() * 0.25) + ')'; c.lineWidth = 2 + rng() * 8;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); c.stroke();
    }
    c.restore();
  }, { anisotropy: 8 });
}

export function buildPadMarkings() {
  const mat = new THREE.MeshStandardMaterial({
    map: makePadTexture(), transparent: true, roughness: 0.93, metalness: 0.0, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(36, 31), mat);
  mesh.name = 'pad-markings';
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(2.5, GROUND_Y + 0.034, 0);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.renderOrder = 1;
  return mesh;
}

// ---------------------------------------------------------------------------
// Rover tyre tracks leaving the bay and wandering off toward the dunes
// ---------------------------------------------------------------------------
function makeTrackTexture() {
  return makeTexture(64, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = 'rgba(34,21,16,0.26)'; c.fillRect(7, 0, w - 14, h);
    for (let i = 0; i < 4; i += 1) {
      const y = 16 + i * 64;
      c.fillStyle = 'rgba(30,18,13,0.72)';
      c.beginPath(); c.moveTo(6, y + 14); c.lineTo(14, y); c.lineTo(w - 14, y); c.lineTo(w - 6, y + 14); c.lineTo(w - 6, y + 34); c.lineTo(w - 14, y + 20); c.lineTo(14, y + 20); c.lineTo(6, y + 34); c.closePath(); c.fill();
    }
  }, { repeat: [1, 1] });
}

const TRACK_POINTS = [
    [-5.05, -11.6], [-5.26, -12.45], [-5.9, -13.9], [-7.2, -15.9], [-9.3, -18.5], [-12.1, -22.0],
    [-15.0, -26.4], [-17.4, -31.6], [-18.8, -37.6], [-18.6, -44.5], [-17.2, -51.5],
  ];
export const roverRoute = () => new THREE.CatmullRomCurve3(TRACK_POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.4);

export function buildTracks() {
  const root = group(null, 'rover-tracks');
  const curve = roverRoute();
  const N = 72;
  const pts = curve.getPoints(N);
  const tex = makeTrackTexture();
  tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, depthWrite: false, roughness: 1.0, metalness: 0.0, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, color: 0xffffff,
  });
  for (const side of [-0.85, 0.85]) {
    const P = [], UV = [], IDX = [];
    for (let i = 0; i <= N; i += 1) {
      const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)];
      const tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1;
      const nx = -tz / l, nz = tx / l;
      for (const w of [-0.2, 0.2]) {
        const x = p.x + nx * (side + w), z = p.z + nz * (side + w);
        P.push(x, terrainHeightAt(x, z) + 0.045, z);
        UV.push(w < 0 ? 0 : 1, (i / N) * 26);
      }
      if (i < N) { const k = i * 2; IDX.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    geo.setIndex(IDX);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'rut';
    mesh.receiveShadow = true;
    mesh.renderOrder = 2;
    root.add(mesh);
  }
  return root;
}