// MINIPLANT — flora construction kit.
// Vertex-coloured geometry builders for leaves, stems, petals, fruit and net cups.
// Everything is baked into a handful of BufferGeometries per plant (one per material channel).

import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// Deterministic PRNG (mulberry32) so every reload grows the same greenhouse.
export function rngFrom(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export const rr = (rng, a, b) => a + (b - a) * rng();
export const pick = (rng, arr) => arr[Math.min(arr.length - 1, Math.floor(rng() * arr.length))];

// sRGB hex -> linear working-space triplet (vertex colours are linear in three.js).
export const c3 = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
export const mixc = (a, b, t) => {
  const k = clamp(t, 0, 1);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
export const scalec = (a, f) => [a[0] * f, a[1] * f, a[2] * f];
export const toned = (fn, tone) => (t, s, a) => { const c = fn(t, s, a); return [c[0] * tone, c[1] * tone, c[2] * tone]; };

// ---------------------------------------------------------------------------
// Pigment palette (sRGB authored, converted once to linear)
// ---------------------------------------------------------------------------
export const PAL = {
  // lettuce — green
  lgBase: c3('#23682c'), lgDark: c3('#194f27'), lgMid: c3('#3b9938'), lgLight: c3('#79c84b'),
  lgEdge: c3('#b0df68'), lgRib: c3('#dceba8'), lgVein: c3('#a6db6c'),
  // lettuce — red (green core, anthocyanin margins)
  lrGreenDark: c3('#225f2d'), lrGreen: c3('#3d8f37'), lrGreenLight: c3('#6bb544'),
  lrRedDeep: c3('#4a0e29'), lrRed: c3('#8a1c3b'), lrRedBright: c3('#c83c54'), lrRib: c3('#d2e2a8'), lrVein: c3('#d47084'),
  // tomato
  tLeafDark: c3('#154620'), tLeafMid: c3('#29742d'), tLeafLight: c3('#4d9a3b'), tLeafRib: c3('#8fbb60'),
  tYoung: c3('#84b848'), tStem: c3('#4b8f3c'), tStemOld: c3('#6b8344'), tTendril: c3('#7fae4e'),
  tRed: c3('#e2331f'), tRedDeep: c3('#a81a14'), tOrange: c3('#ff7a2c'), tOrangeDeep: c3('#e2501c'),
  tGreen: c3('#b9cb68'), tGreenLight: c3('#e4da84'), tTurning: c3('#f2a13a'),
  tCalyx: c3('#4f9a3d'), tPetal: c3('#ffe04a'), tPetalTip: c3('#fff1a0'), tCenter: c3('#e8a52a'),
  // strawberry
  sLeafDark: c3('#134420'), sLeafMid: c3('#276c2e'), sLeafLight: c3('#4a923b'), sLeafRib: c3('#93bd68'), sLeafEdge: c3('#6ea94a'),
  sStem: c3('#5a8a42'), sStemRed: c3('#8a5a50'), sCalyx: c3('#3f8a3a'), sCalyxLight: c3('#67a84a'),
  sbDeep: c3('#961026'), sbRed: c3('#d61f3c'), sbBright: c3('#f04658'), sbShoulder: c3('#f28c7c'), sbTop: c3('#f4b9a0'),
  sbUnripe: c3('#dfe2b2'), sbUnripeDeep: c3('#b8cb88'), sbBlush: c3('#eaa9a0'), sbBlushDeep: c3('#d9707a'),
  sbSeed: c3('#f2d37e'), sbSeedDark: c3('#d2a04a'), sbSeedPale: c3('#d9d693'),
  sPetal: c3('#fff8ec'), sPetalShade: c3('#f2e6d6'), sCenter: c3('#ffd24a'), sCenterDeep: c3('#e0a02a'),
  // basil — green
  bGreenDark: c3('#1f7a2d'), bGreenMid: c3('#3ea73b'), bGreenLight: c3('#7fd058'), bGreenEdge: c3('#a8e076'),
  bGreenRib: c3('#c5eb9f'), bYoung: c3('#a8de6c'), bStem: c3('#4c9a45'), bStemPale: c3('#82bf64'),
  // basil — purple
  bPurpDark: c3('#2a102d'), bPurpMid: c3('#491c45'), bPurpLight: c3('#723574'), bPurpEdge: c3('#96478a'),
  bPurpRib: c3('#d0709c'), bPurpVein: c3('#b8588f'), bPurpStem: c3('#5a2a56'), bPurpYoung: c3('#8e4488'), bPurpHint: c3('#3d5a34'),
  bFlorWhite: c3('#f6e8f2'), bFlorLilac: c3('#d3b6ea'), bFlorCenter: c3('#c59fe0'),
  // mint
  mDark: c3('#1d804f'), mMid: c3('#39ae6a'), mLight: c3('#6cdb8b'), mEdge: c3('#94eba8'), mRib: c3('#d2f3d0'),
  mVeinPurple: c3('#9a4f95'), mStem: c3('#6e3566'), mStemDark: c3('#4a2249'), mStemNode: c3('#8a4a84'), mYoung: c3('#8fe09a'),
  mFlor: c3('#e6d4f6'), mFlorDeep: c3('#b993dc'),
  // wheat
  wStem: c3('#96a64c'), wStemGold: c3('#c6b25a'), wStemDry: c3('#d8c478'), wBlade: c3('#5a923a'),
  wBladeMid: c3('#86ad48'), wBladeLight: c3('#b4c65c'), wBladeDry: c3('#d4c066'), wSpike: c3('#e3bf62'),
  wSpikeDeep: c3('#b98a36'), wSpikeLight: c3('#f4dc92'), wAwn: c3('#f0d68c'), wAwnTip: c3('#e6ba64'), wGlume: c3('#d2a64c'),
  // chili
  cLeafDark: c3('#11461c'), cLeafMid: c3('#256b26'), cLeafLight: c3('#4c9634'), cLeafRib: c3('#8abb5c'), cYoung: c3('#7cb449'),
  cStem: c3('#4a8a3a'), cStemNode: c3('#6a9244'), cCalyx: c3('#4a8c38'),
  cRed: c3('#d3240f'), cRedDeep: c3('#931107'), cRedHi: c3('#ff5f26'), cOrange: c3('#f2741c'), cOrangeBright: c3('#ffa43e'),
  cGreen: c3('#6aa032'), cGreenLight: c3('#b6cb5a'), cGreenDeep: c3('#3f7020'),
  cPetal: c3('#fff8ec'), cPetalShade: c3('#f0e6d2'), cCenter: c3('#ffd45c'), cCenterGreen: c3('#c9d46a'),
  // net cups, tags, clay pebbles
  cupInner: c3('#0b0f0e'), cupRib: c3('#1a211f'), cupRibHi: c3('#2b3532'), cupRim: c3('#303b37'), cupRimHi: c3('#4a5852'),
  tagPaper: c3('#efe8d8'), tagInk: c3('#2a2a26'), tagPaperShade: c3('#cfc7b4'),
  peb1: c3('#a9573a'), peb2: c3('#7d3f2b'), peb3: c3('#5f3a2e'), peb4: c3('#c07a55'), peb5: c3('#8a6448'),
  zRack: c3('#7fe6b8'), zRaft: c3('#74dcff'), zGutter: c3('#ffb45e'), zTower: c3('#ff8a5c'), zTomato: c3('#ffd27a'),
};

export const ZONE_COLOR = { rack: PAL.zRack, raft: PAL.zRaft, gutter: PAL.zGutter, tower: PAL.zTower, tomato: PAL.zTomato };

// ---------------------------------------------------------------------------
// Scratch objects
// ---------------------------------------------------------------------------
const _v = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _e = new THREE.Euler();
const _one = new THREE.Vector3(1, 1, 1);
const UP = new THREE.Vector3(0, 1, 0);

// Translation + intrinsic yaw(Y) -> elevation(X) -> roll(Z). +Z is the leaf's length axis.
export function makeMat(px, py, pz, yaw = 0, elev = 0, roll = 0, sx = 1, sy = sx, sz = sx) {
  _e.set(-elev, yaw, roll, 'YXZ');
  _q.setFromEuler(_e);
  return new THREE.Matrix4().compose(new THREE.Vector3(px, py, pz), _q, new THREE.Vector3(sx, sy, sz));
}

// Matrix whose local +Y axis points along dir, positioned at p.
export function aimMat(px, py, pz, dx, dy, dz, twist = 0, scale = 1) {
  _v.set(dx, dy, dz).normalize();
  _q.setFromUnitVectors(UP, _v);
  if (twist) {
    _q2.setFromAxisAngle(UP, twist);
    _q2.premultiply(_q);
    _q.copy(_q2);
  }
  return new THREE.Matrix4().compose(new THREE.Vector3(px, py, pz), _q, new THREE.Vector3(scale, scale, scale));
}

// ---------------------------------------------------------------------------
// GeoBuilder — accumulates indexed, vertex-coloured geometry
// ---------------------------------------------------------------------------
export class GeoBuilder {
  constructor(name = 'geo') {
    this.name = name;
    this.pos = [];
    this.uv = [];
    this.col = [];
    this.idx = [];
    this.n = 0;
  }

  get empty() { return this.n === 0; }

  addGeo(geo, matrix, color) {
    const P = geo.attributes.position;
    const U = geo.attributes.uv;
    const I = geo.index;
    const base = this.n;
    const fn = typeof color === 'function';
    for (let i = 0; i < P.count; i += 1) {
      let x = P.getX(i); let y = P.getY(i); let z = P.getZ(i);
      if (matrix) { _v.set(x, y, z).applyMatrix4(matrix); x = _v.x; y = _v.y; z = _v.z; }
      this.pos.push(x, y, z);
      if (U) this.uv.push(U.getX(i), U.getY(i)); else this.uv.push(0, 0);
      const c = fn ? color(x, y, z, i) : color;
      this.col.push(c[0], c[1], c[2]);
    }
    if (I) { for (let i = 0; i < I.count; i += 1) this.idx.push(base + I.getX(i)); }
    else { for (let i = 0; i < P.count; i += 1) this.idx.push(base + i); }
    this.n += P.count;
    return base;
  }

  // Raw triangles for custom parametric surfaces (arrays already in plant-local space).
  addRaw(positions, uvs, colors, indices) {
    const base = this.n;
    for (let i = 0; i < positions.length; i += 1) this.pos.push(positions[i]);
    for (let i = 0; i < uvs.length; i += 1) this.uv.push(uvs[i]);
    for (let i = 0; i < colors.length; i += 1) this.col.push(colors[i]);
    for (let i = 0; i < indices.length; i += 1) this.idx.push(base + indices[i]);
    this.n += positions.length / 3;
    return base;
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    g.name = this.name;
    return g;
  }
}

// ---------------------------------------------------------------------------
// Blade — parametric leaf / petal / sepal surface with rib, cup, ruffle and serration
// +Z runs base -> tip, +X across the blade, +Y is the upper side.
// opts: len, width(half), segT, segS, matrix, profile(t), bend:[a,b,c] (centreline Y in units of len),
//       cup, crease, rib, ruffle, ruffleFreq, rufflePhase, ruffleX, sweep, twist, color(t,s,a)
// ---------------------------------------------------------------------------
export function addBlade(b, o) {
  const len = o.len; const width = o.width;
  const segT = o.segT ?? 7; const segS = o.segS ?? 8;
  const profile = o.profile; const bend = o.bend || [0, 0, 0];
  const cup = o.cup ?? 0.28; const crease = o.crease ?? 0; const rib = o.rib ?? 0.04;
  const ruffle = o.ruffle ?? 0; const rf = o.ruffleFreq ?? 2.4; const rp = o.rufflePhase ?? 0;
  const rufX = o.ruffleX ?? 0.6; const sweep = o.sweep ?? 0; const twist = o.twist ?? 0;
  const m = o.matrix; const color = o.color;
  const cols = segS + 1; const rows = segT + 1;
  const base = b.n;
  for (let j = 0; j < rows; j += 1) {
    const t = o.tipEase ? 1 - Math.pow(1 - j / segT, o.tipEase) : j / segT;
    const w = width * profile(t);
    const yc = len * (bend[0] * t + bend[1] * t * t + (bend[2] || 0) * t * t * t);
    const tw = twist * t;
    for (let i = 0; i < cols; i += 1) {
      const s = -1 + (2 * i) / segS;
      const a = Math.abs(s);
      let x = s * w + sweep * t * w;
      let y = yc + w * (cup * (s * s - 0.32) + crease * Math.exp(-(s * s) / 0.03) + rib * Math.exp(-(s * s) / 0.012));
      let z = len * t;
      if (ruffle) {
        const edge = Math.pow(a, 2.1) * smoothstep(0.04, 0.34, t);
        const w1 = Math.sin(t * rf * TAU + rp + (s > 0 ? 0.85 : 0));
        const w2 = Math.sin(t * (rf * 1.73 + 0.4) * TAU + rp * 1.9 + 0.5 + (s > 0 ? 0.3 : 0));
        x += ruffle * width * rufX * edge * w1;
        y += ruffle * width * edge * (w2 * 0.62 + 0.34 * w1);
      }
      if (tw) {
        const cy = Math.cos(tw); const sy = Math.sin(tw);
        const dy = y - yc; const xr = x * cy - dy * sy;
        y = yc + x * sy + dy * cy; x = xr;
      }
      if (m) { _v.set(x, y, z).applyMatrix4(m); x = _v.x; y = _v.y; z = _v.z; }
      b.pos.push(x, y, z);
      b.uv.push((s + 1) * 0.5, t);
      const c = color(t, s, a);
      b.col.push(c[0], c[1], c[2]);
    }
  }
  for (let j = 0; j < segT; j += 1) {
    for (let i = 0; i < segS; i += 1) {
      const a = base + j * cols + i; const c = a + cols;
      b.idx.push(a, c, a + 1, a + 1, c, c + 1);
    }
  }
  b.n += rows * cols;
}

// ---------------------------------------------------------------------------
// Tapered tube along a Catmull-Rom spline (stems, vines, petioles, pedicels, tendrils)
// pts: [[x,y,z],...]  radii: number | [rBase, rTip] | arbitrary-length radius knots
// color: [r,g,b] | (u, side01, x, y, z) => [r,g,b]
// ---------------------------------------------------------------------------
export function addTube(b, pts, radii, color, o = {}) {
  const segs = o.segs ?? Math.max(5, (pts.length - 1) * 4);
  const sides = o.sides ?? 6;
  const ptsV = pts.map((p) => (p.isVector3 ? p.clone() : new THREE.Vector3(p[0], p[1], p[2])));
  const curve = new THREE.CatmullRomCurve3(ptsV, false, 'catmullrom', o.tension ?? 0.4);
  const frames = curve.computeFrenetFrames(segs, false);
  const base = b.n;
  const rmx = Array.isArray(radii) ? radii.length - 1 : 0;
  for (let i = 0; i <= segs; i += 1) {
    const u = i / segs;
    curve.getPointAt(u, _v);
    let r;
    if (Array.isArray(radii)) {
      if (rmx === 1) r = lerp(radii[0], radii[1], u);
      else {
        const f = u * rmx; const k = Math.min(rmx - 1, Math.floor(f)); const fr = f - k;
        r = lerp(radii[k], radii[k + 1], fr);
      }
      r *= o.taper ?? 1;
    } else r = radii;
    const N = frames.normals[i]; const B = frames.binormals[i];
    for (let k = 0; k < sides; k += 1) {
      const ang = (k / sides) * TAU;
      const ca = Math.cos(ang) * r; const sa = Math.sin(ang) * r;
      const x = _v.x + N.x * ca + B.x * sa;
      const y = _v.y + N.y * ca + B.y * sa;
      const z = _v.z + N.z * ca + B.z * sa;
      b.pos.push(x, y, z);
      b.uv.push(k / sides, u);
      const c = typeof color === 'function' ? color(u, k / sides, x, y, z) : color;
      b.col.push(c[0], c[1], c[2]);
    }
  }
  for (let i = 0; i < segs; i += 1) {
    for (let k = 0; k < sides; k += 1) {
      const a = base + i * sides + k; const a2 = base + i * sides + ((k + 1) % sides);
      const c = a + sides; const d = a2 + sides;
      b.idx.push(a, a2, c, a2, d, c);
    }
  }
  b.n += (segs + 1) * sides;
}

// ---------------------------------------------------------------------------
// Shared unit geometries (scaled through matrices)
// ---------------------------------------------------------------------------
const G = {};
function primitive(key, make) {
  if (!G[key]) G[key] = make();
  return G[key];
}
export const geoSphere = () => primitive('sphere', () => new THREE.SphereGeometry(1, 8, 5));
export const geoBlob = () => primitive('blob', () => new THREE.SphereGeometry(1, 6, 4));
export const geoOcta = () => primitive('octa', () => new THREE.OctahedronGeometry(1, 0));

// ---------------------------------------------------------------------------
// Star flower: petals radiate around the local +Y axis (dir), centre is a small dome.
// o: pos, dir, r, petals, petalColor, petalTip, petalShade, centerColor, centerR, petalW,
//    elev, cup, bend, profile, twist, phase, segT, segS, centerDeep, petalLenVar
// ---------------------------------------------------------------------------
export function addStarFlower(b, o) {
  const pos = o.pos; const dir = o.dir || [0, 1, 0];
  _v.set(dir[0], dir[1], dir[2]).normalize();
  _q.setFromUnitVectors(UP, _v);
  const baseM = new THREE.Matrix4().compose(new THREE.Vector3(pos[0], pos[1], pos[2]), _q, _one);
  const n = o.petals ?? 5; const r = o.r;
  const petalW = o.petalW ?? 0.42; const elev = o.elev ?? 0.22;
  const profile = o.profile || ((t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.74)), 0.85) * (0.28 + 0.72 * smoothstep(0, 0.18, t)));
  const bend = o.bend || [0.18, -0.3];
  const cA = o.petalColor; const cT = o.petalTip || cA; const cS = o.petalShade || cA;
  const twist0 = o.twist ?? 0.25;
  for (let k = 0; k < n; k += 1) {
    const ang = (k / n) * TAU + (o.phase ?? 0);
    const m = new THREE.Matrix4().multiplyMatrices(baseM, makeMat(0, 0, 0, ang, elev, 0, 1, 1, 1));
    m.multiply(_m.makeTranslation(0, 0, (o.centerR ?? 0.004) * 0.55));
    addBlade(b, {
      len: r * (o.petalLenVar ? 1 + (k % 2 ? o.petalLenVar : -o.petalLenVar * 0.5) : 1),
      width: r * petalW, segT: o.segT ?? 4, segS: o.segS ?? 4, matrix: m, profile, bend,
      cup: o.cup ?? 0.16, rib: 0.05, ruffle: o.ruffle ?? 0, ruffleFreq: 1.6, rufflePhase: k * 1.3 + (o.phase ?? 0),
      twist: twist0,
      color: (t, s, a) => {
        let c = mixc(cS, cA, smoothstep(0.0, 0.35, t));
        c = mixc(c, cT, smoothstep(0.55, 1.0, t) * 0.8);
        c = mixc(c, cT, Math.exp(-(s * s) / 0.05) * 0.25 * (1 - t));
        return c;
      },
    });
  }
  if (o.centerR) {
    const cm = new THREE.Matrix4().multiplyMatrices(baseM, _m.makeTranslation(0, o.centerR * 0.32, 0));
    cm.multiply(_m.makeScale(o.centerR, o.centerR * 0.72, o.centerR));
    const cc = o.centerColor || PAL.tCenter; const cd = o.centerDeep || cc;
    b.addGeo(geoBlob(), cm, (x, y) => mixc(cd, cc, 0.35 + 0.5 * smoothstep(-1, 1, (y - pos[1]) / (o.centerR * 0.72))));
  }
}

// ---------------------------------------------------------------------------
// Calyx star (tomato / strawberry / chili sepals) hugging a fruit shoulder.
// baseM places the local frame: +Y = fruit axis (up), origin on the fruit top.
// ---------------------------------------------------------------------------
export function addCalyxStar(b, baseM, r, n, lenK, colA, colB, rng, elev = 0.12, droop = 0.85, cup = 0.25, segS = 4) {
  for (let k = 0; k < n; k += 1) {
    const yaw = (k / n) * TAU + rr(rng, -0.16, 0.16);
    const L = r * lenK * rr(rng, 0.82, 1.16);
    const width = r * rr(rng, 0.21, 0.3);
    const m = new THREE.Matrix4().multiplyMatrices(baseM, makeMat(Math.sin(yaw) * r * 0.1, 0, Math.cos(yaw) * r * 0.1, yaw, elev, rr(rng, -0.28, 0.28)));
    addBlade(b, {
      len: L, width, segT: 2, segS, matrix: m,
      profile: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.86) * (0.4 + 0.6 * smoothstep(0, 0.2, t)),
      bend: [0.1, -droop], cup, rib: 0.09, twist: rr(rng, -0.35, 0.35),
      color: (t, s, a) => mixc(colA, colB, clamp(0.2 + 0.55 * t + 0.25 * a, 0, 1)),
    });
  }
  // centre button
  const cm = new THREE.Matrix4().multiplyMatrices(baseM, makeMat(0, -r * 0.05, 0, 0, 0, 0, r * 0.36, r * 0.3, r * 0.36));
  b.addGeo(geoOcta(), cm, (x, y) => mixc(mixc(colA, colB, 0.3), colB, clamp(0.5 + (y * 0.2), 0, 1)));
}

// ---------------------------------------------------------------------------
// Net cup + zone tag + clay pebbles — one dark vertex-coloured basket per plant.
// Open lattice looks like a real hydroponic net pot seated in the raft / channel hole.
// o: rTop, rBot, h, tagAng, zoneColor, pebbles(count|false), rng
// ---------------------------------------------------------------------------
export function addCup(b, o = {}) {
  const rTop = o.rTop ?? 0.098; const rBot = o.rBot ?? 0.078; const h = o.h ?? 0.075;
  const tagAng = o.tagAng ?? 0; const zone = o.zoneColor || PAL.zRack; const rng = o.rng || Math.random;
  const yBot = -h; const yTop = 0.006; const yBed = yTop - 0.021;

  // bottom plate + dark substrate bed inside the basket
  let m = new THREE.Matrix4().makeTranslation(0, yBot + 0.003, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
  b.addGeo(new THREE.CircleGeometry(rBot * 0.93, 12), m, PAL.cupInner);
  m = new THREE.Matrix4().makeTranslation(0, yBed, 0).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
  b.addGeo(new THREE.CircleGeometry(rTop * 0.94, 12), m, mixc(PAL.cupInner, PAL.peb3, 0.24));

  // flared vertical lattice slats
  const nRibs = 10;
  const slope = Math.atan2(rTop - rBot, h);
  const ribLen = Math.hypot(h, rTop - rBot) * 0.95;
  const ribGeo = new THREE.BoxGeometry(0.0078, ribLen, 0.0076);
  for (let k = 0; k < nRibs; k += 1) {
    const a = (k / nRibs) * TAU + 0.11;
    const rad = (rBot + rTop) * 0.5 + 0.004;
    const mm = makeMat(Math.sin(a) * rad, yBot + h * 0.5 + 0.004, Math.cos(a) * rad, a, -slope, 0);
    b.addGeo(ribGeo, mm, (x, y) => mixc(PAL.cupRib, PAL.cupRibHi, clamp((y - yBot) / h, 0, 1) * (0.45 + 0.4 * Math.cos(a * 2))));
  }
  // horizontal hoops
  for (const f of [0.3, 0.68]) {
    const rad = lerp(rBot, rTop, f) + 0.0045;
    const tor = new THREE.TorusGeometry(rad, 0.0031, 4, 8);
    const mm = new THREE.Matrix4().makeTranslation(0, yBot + h * f, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
    b.addGeo(tor, mm, mixc(PAL.cupRib, PAL.cupRibHi, f * 0.8));
  }
  // top rim + foot ring
  {
    const tor = new THREE.TorusGeometry(rTop + 0.0025, 0.0064, 4, 12);
    const mm = new THREE.Matrix4().makeTranslation(0, yTop, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
    b.addGeo(tor, mm, (x, y, z) => mixc(PAL.cupRim, PAL.cupRimHi, 0.35 + 0.38 * Math.sin(Math.atan2(x, z) * 3 + 0.6)));
  }
  // zone tag clipped to the rim (faces outward along tagAng)
  {
    const rad = rTop + 0.017;
    const cx = Math.sin(tagAng) * rad; const cz = Math.cos(tagAng) * rad;
    const cy = yTop + 0.016;
    const base = new THREE.Matrix4().multiplyMatrices(makeMat(cx, cy, cz, tagAng, 0, 0), new THREE.Matrix4().makeRotationX(0.2));
    const part = (geo, tx, ty, tz, col) => {
      const mm = new THREE.Matrix4().multiplyMatrices(base, new THREE.Matrix4().makeTranslation(tx, ty, tz));
      b.addGeo(geo, mm, col);
    };
    part(new THREE.BoxGeometry(0.062, 0.032, 0.005), 0, 0, 0, (x, y) => mixc(zone, scalec(zone, 0.66), clamp((cy + 0.016 - y) / 0.032, 0, 1) * 0.7));
    part(new THREE.BoxGeometry(0.045, 0.0165, 0.0018), 0.005, 0.0015, 0.0032, PAL.tagPaper);
    part(new THREE.BoxGeometry(0.006, 0.025, 0.002), -0.0255, 0, 0.0028, scalec(zone, 1.12));
    part(new THREE.BoxGeometry(0.024, 0.0026, 0.0012), 0.009, 0.0046, 0.0046, PAL.tagInk);
    part(new THREE.BoxGeometry(0.015, 0.0022, 0.0012), 0.0045, -0.0008, 0.0046, mixc(PAL.tagInk, PAL.tagPaper, 0.35));
    part(new THREE.BoxGeometry(0.024, 0.0018, 0.0012), 0.009, -0.0042, 0.0046, PAL.tagPaperShade);
    part(new THREE.BoxGeometry(0.04, 0.009, 0.02), 0, -0.017, -0.008, PAL.cupRib);
    // little status LED cap on the tag corner
    const led = new THREE.Matrix4().multiplyMatrices(base, new THREE.Matrix4().makeTranslation(-0.0255, 0.0125, 0.0042));
    led.multiply(new THREE.Matrix4().makeScale(0.0036, 0.0032, 0.0024));
    b.addGeo(geoOcta(), led, scalec(zone, 1.25));
  }

  // clay pebbles (hydroton) resting on the substrate around the crown
  if (o.pebbles !== false) {
    const count = o.pebbles || 6;
    for (let k = 0; k < count; k += 1) {
      const a = (k / count) * TAU + rr(rng, -0.35, 0.35) + 0.3;
      const rad = rr(rng, 0.026, Math.max(0.032, rTop - 0.036));
      const r = rr(rng, 0.0125, 0.019);
      const mm = makeMat(Math.sin(a) * rad, yBed + r * 0.62 + rr(rng, -0.002, 0.004), Math.cos(a) * rad, rr(rng, 0, 6.28), rr(rng, -0.6, 0.6), 0, r, r * rr(rng, 0.72, 0.9), r * rr(rng, 0.85, 1.05));
      const col = mixc(pick(rng, [PAL.peb1, PAL.peb2, PAL.peb3, PAL.peb4, PAL.peb5]), PAL.peb2, rr(rng, 0, 0.35));
      b.addGeo(geoBlob(), mm, (x, y) => mixc(scalec(col, 0.58), col, clamp((y - (yBed + r * 0.2)) / (r * 0.9), 0, 1)));
    }
  }
}

// ---------------------------------------------------------------------------
// Fruit helpers
// ---------------------------------------------------------------------------
let _cherryGeo = null;
export function cherryGeo() {
  if (_cherryGeo) return _cherryGeo;
  const g = new THREE.SphereGeometry(1, 8, 6);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i += 1) {
    let x = P.getX(i); let y = P.getY(i); let z = P.getZ(i);
    const ang = Math.atan2(z, x);
    const lobe = 1 + 0.03 * Math.cos(5 * ang + 0.5) * (1 - y * 0.55);
    x *= lobe; z *= lobe;
    y *= 0.93;
    if (y > 0.4) y -= 0.19 * Math.pow((y - 0.4) / 0.6, 1.6); // stem dimple
    P.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  _cherryGeo = g;
  return g;
}
export function addCherry(b, cx, cy, cz, r, q, cDeep, cBright, cHi) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(cx, cy, cz), q, new THREE.Vector3(r, r, r));
  b.addGeo(cherryGeo(), m, (x, y, z) => {
    const ny = (y - cy) / r;
    const nx = (x - cx) / r; const nz = (z - cz) / r;
    let c = mixc(cDeep, cBright, 0.35 + 0.65 * smoothstep(-0.9, 0.7, -ny * 0.75 + 0.25 * Math.sin(Math.atan2(nz, nx) * 2 + 1)));
    c = mixc(c, cHi, clamp(0.55 - ny * 0.6, 0, 1) * 0.22);
    c = mixc(c, cDeep, smoothstep(0.25, 0.95, ny) * 0.5);
    return c;
  });
}

// Lathe profile: tip at v=0, calyx shoulder at v=1 (heart / blunt cone silhouette)
export const STRAW_PROF = [
  [0.0, 0.0], [0.17, 0.016], [0.38, 0.065], [0.60, 0.15], [0.80, 0.275], [0.93, 0.425],
  [1.0, 0.585], [0.99, 0.72], [0.92, 0.835], [0.78, 0.925], [0.58, 0.982], [0.32, 1.0], [0.0, 1.0],
];
export function strawRadius(v) {
  const t = clamp(v, 0, 1);
  for (let i = 1; i < STRAW_PROF.length; i += 1) {
    if (t <= STRAW_PROF[i][1]) {
      const a = STRAW_PROF[i - 1]; const b = STRAW_PROF[i];
      const k = (t - a[1]) / Math.max(1e-6, b[1] - a[1]);
      return a[0] + (b[0] - a[0]) * k;
    }
  }
  return 0;
}

let _strawGeo = null;
export function strawberryGeo() {
  if (_strawGeo) return _strawGeo;
  const pts = STRAW_PROF.map(([r, y]) => new THREE.Vector2(r, y - 0.5));
  const g = new THREE.LatheGeometry(pts, 9);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i += 1) {
    const x = P.getX(i); const y = P.getY(i); const z = P.getZ(i);
    const ang = Math.atan2(z, x);
    const v = y + 0.5;
    const lobe = 1 + 0.032 * Math.cos(4 * ang + v * 2.2) + 0.014 * Math.sin(v * 26 + ang * 5);
    P.setXYZ(i, x * lobe, y, z * lobe);
  }
  g.computeVertexNormals();
  _strawGeo = g;
  return g;
}

let _chiliGeo = null;
export function chiliGeo() {
  if (_chiliGeo) return _chiliGeo;
  // unit pod: shoulder at y≈+0.07, tip at y=-1.0 (gentle curl baked in +X)
  const sides = 8; const segs = 8;
  const pos = []; const idx = []; const uv = [];
  for (let j = 0; j <= segs; j += 1) {
    const u = j / segs;
    const y = 0.07 - u * 1.07;
    let r = 0.86 + 0.2 * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.06));
    r *= Math.pow(1 - u, 0.62) * 0.92 + 0.03;
    if (j === 0) r = 0.56;
    if (j === segs) r = 0.0;
    for (let k = 0; k < sides; k += 1) {
      const a = (k / sides) * TAU;
      const squash = 1 + 0.08 * Math.cos(2 * a + 0.4);
      const bend = 0.15 * Math.pow(clamp((0.07 - y) / 1.07, 0, 1), 1.8);
      pos.push(Math.cos(a) * r * squash + bend, y, Math.sin(a) * r * squash * 0.92);
      uv.push(k / sides, u);
    }
  }
  for (let j = 0; j < segs; j += 1) {
    for (let k = 0; k < sides; k += 1) {
      const a = j * sides + k; const a2 = j * sides + ((k + 1) % sides); const c = a + sides; const d = a2 + sides;
      idx.push(a, c, a2, a2, c, d);
    }
  }
  const capC = pos.length / 3;
  pos.push(0, 0.13, 0); uv.push(0.5, 0);
  for (let k = 0; k < sides; k += 1) idx.push(capC, k, (k + 1) % sides);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  _chiliGeo = g;
  return g;
}

// Small clustered bud / micro-flower for basil & mint whorls (merged into petal builder).
// 4 tiny petals + centre = 40 tris.
export function addMicroBloom(b, cx, cy, cz, r, colorA, colorB, rng, dir = [0, 1, 0]) {
  const n = 4;
  for (let k = 0; k < n; k += 1) {
    const a = (k / n) * TAU + rr(rng, -0.25, 0.25);
    const tilt = rr(rng, 0.3, 0.85);
    _v.set(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)).normalize();
    _q.setFromUnitVectors(UP, _v);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(cx + _v.x * r * 0.35, cy + _v.y * r * 0.35, cz + _v.z * r * 0.35), _q, new THREE.Vector3(r * 0.52, r * 0.82, r * 0.52));
    b.addGeo(geoOcta(), m, (x, y, z) => mixc(colorB, colorA, clamp((y - cy) / (r * 0.8) + 0.5, 0, 1)));
  }
  _m.makeScale(r * 0.44, r * 0.5, r * 0.44).setPosition(cx + dir[0] * r * 0.2, cy + dir[1] * r * 0.2, cz + dir[2] * r * 0.2);
  b.addGeo(geoOcta(), _m, colorB);
}
