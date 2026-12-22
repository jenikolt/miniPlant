// MINIPLANT — fruiting flora builders: cherry tomato, strawberry, chili pepper.
// All geometry is baked into the shared per-plant stage (one GeoBuilder per material channel).

import * as THREE from 'three';
import {
  TAU, clamp, lerp, smoothstep, rr, pick, mixc, scalec, toned, PAL, makeMat, aimMat,
  addBlade, addTube, addStarFlower, addCalyxStar, addCherry,
  strawberryGeo, strawRadius, chiliGeo, geoOcta,
} from './plant-kit.js';

const _vec = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const _eu = new THREE.Euler();
const UP = new THREE.Vector3(0, 1, 0);

// scale factor so a horizontal step (x,z)+dir*reach stays inside the local box
function boxFactor(x, z, dx, dz, reach, b) {
  let f = 1;
  if (dx > 1e-4) f = Math.min(f, (b.x1 - x) / (dx * reach));
  else if (dx < -1e-4) f = Math.min(f, (b.x0 - x) / (dx * reach));
  if (dz > 1e-4) f = Math.min(f, (b.z1 - z) / (dz * reach));
  else if (dz < -1e-4) f = Math.min(f, (b.z0 - z) / (dz * reach));
  return clamp(f, 0.28, 1);
}

function makeVine(points) {
  const ctrl = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(ctrl, false, 'catmullrom', 0.45);
  return {
    ctrl, curve,
    at(u) {
      const uu = clamp(u, 0, 1);
      return { p: curve.getPointAt(uu), t: curve.getTangentAt(uu) };
    },
  };
}

// ===========================================================================
// TOMATO — Solanum lycopersicum cv. Cherry
// Tall indeterminate vines on a trellis: main leader + 2 side branches, alternate
// odd-pinnate leaves, hanging trusses of glossy cherries and yellow star flowers.
// ===========================================================================
const TOMATO_PROFILE = (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.82)), 0.84) * (0.42 + 0.58 * smoothstep(0, 0.18, t));

function tomatoColor(youth) {
  return (t, s, a) => {
    let c = mixc(PAL.tLeafDark, PAL.tLeafMid, clamp(0.2 + 0.58 * t + 0.22 * a, 0, 1));
    c = mixc(c, PAL.tLeafLight, clamp((t - 0.3) * 0.9 + (a - 0.45) * 0.7, 0, 1) * 0.56);
    const rib = Math.exp(-(s * s) / 0.018) * (1 - 0.38 * t);
    const sv = Math.pow(Math.abs(Math.cos((t * 5.6 - a * 1.6) * Math.PI)), 8) * (1 - a * 0.5) * smoothstep(0.05, 0.22, t) * (1 - smoothstep(0.72, 0.98, t));
    c = mixc(c, PAL.tLeafRib, clamp(rib * 0.82 + sv * 0.36, 0, 1));
    c = mixc(c, PAL.tYoung, youth * 0.42);
    return c;
  };
}

function vineStemColor(u) {
  let c = mixc(PAL.tStemOld, PAL.tStem, smoothstep(0.0, 0.32, u));
  c = mixc(c, mixc(PAL.tStem, PAL.tLeafLight, 0.4), smoothstep(0.55, 1.0, u) * 0.55);
  return c;
}

export function buildTomato(S, site, k, rng) {
  const variant = site.variant ?? (k % 3);
  const H = [3.52, 3.68, 3.44][variant] ?? 3.5;
  const BOUNDS = { x0: -0.41, x1: 0.41, z0: -0.4, z1: 0.42 };
  const leaf = S.leaf; const stem = S.stem; const berry = S.berry; const petal = S.petal;

  // ---- main leader + two side branches --------------------------------
  const mainPts = [
    [0.0, -0.01, 0.0], [0.026, 0.42, 0.015], [-0.04, 0.95, -0.005], [0.046, 1.5, -0.045],
    [-0.028, 2.02, -0.085], [0.036, 2.52, -0.115], [-0.03, 2.94, -0.145],
    [-0.012 + variant * 0.012, H - 0.14, -0.17], [-0.02 + variant * 0.01, H, -0.19],
  ];
  const main = makeVine(mainPts);
  addTube(stem, mainPts, [0.026, 0.017, 0.0085], vineStemColor, { sides: 7, segs: 16 });

  const sideA = variant === 1 ? -1 : 1;
  const vines = { m: main };
  const bDefs = [
    { key: 'a', from: 0.19, side: sideA, reach: 0.2, rise: 2.66 + variant * 0.08, wob: 0.045 },
    { key: 'b', from: 0.44, side: -sideA, reach: 0.185, rise: H - 0.36, wob: -0.04 },
  ];
  for (const bd of bDefs) {
    const s0 = main.at(bd.from).p;
    const dy = bd.rise - s0.y;
    const pts = [
      [s0.x, s0.y - 0.01, s0.z],
      [s0.x + bd.side * bd.reach * 0.42, s0.y + dy * 0.24, s0.z + 0.035],
      [s0.x + bd.side * bd.reach * 0.95 + bd.wob, s0.y + dy * 0.52, s0.z - 0.01],
      [s0.x + bd.side * bd.reach * 0.8, s0.y + dy * 0.8, s0.z - 0.07],
      [s0.x + bd.side * bd.reach * 0.92, bd.rise, s0.z - 0.13],
    ];
    const vine = makeVine(pts);
    vines[bd.key] = vine;
    addTube(stem, pts, [0.013, 0.009, 0.0052], vineStemColor, { sides: 5, segs: 11 });
  }

  // ---- compound leaves ------------------------------------------------
  let leafK = 0;
  const addTomatoLeaf = (node, yaw, elevP, f, youth) => {
    const tone = rr(rng, 0.88, 1.08);
    const dx = Math.sin(yaw); const dz = Math.cos(yaw);
    const cx = Math.cos(yaw); const cz = -Math.sin(yaw);
    const PL = rr(rng, 0.085, 0.13) * f;
    const p0 = [node.x + dx * 0.004, node.y + 0.004, node.z + dz * 0.004];
    const p1 = [node.x + dx * PL * 0.5 + cx * rr(rng, -0.012, 0.012), node.y + Math.sin(elevP) * PL * 0.55 + 0.014, node.z + dz * PL * 0.5 + cz * rr(rng, -0.012, 0.012)];
    const p2 = [node.x + dx * PL * Math.cos(elevP), node.y + Math.sin(elevP) * PL + 0.02, node.z + dz * PL * Math.cos(elevP)];
    addTube(stem, [p0, p1, p2], [0.0048, 0.0036], (u) => mixc(PAL.tStem, mixc(PAL.tStem, PAL.tLeafLight, 0.45), 0.2 + 0.7 * u), { sides: 4, segs: 3 });
    const yaw2 = yaw + rr(rng, -0.28, 0.28);
    const e2 = rr(rng, 0.06, 0.32);
    const d2 = [Math.sin(yaw2) * Math.cos(e2), Math.sin(e2), Math.cos(yaw2) * Math.cos(e2)];
    const RL = rr(rng, 0.068, 0.1) * f;
    const tipR = [p2[0] + d2[0] * RL, p2[1] + d2[1] * RL, p2[2] + d2[2] * RL];
    addTube(stem, [p2, [p2[0] + d2[0] * RL * 0.5, p2[1] + d2[1] * RL * 0.5 - 0.004, p2[2] + d2[2] * RL * 0.5], tipR], [0.0034, 0.0018], (u) => mixc(PAL.tStem, PAL.tLeafMid, 0.4 + 0.4 * u), { sides: 4, segs: 2 });
    const nPairs = rng() < 0.3 ? 3 : 2;
    const fracs = nPairs === 3 ? [0.2, 0.52, 0.82] : [0.36, 0.76];
    const youthF = clamp(youth, 0, 1);
    const mkLeaflet = (ax, ay, az, lyaw, lelev, L, isTerm) => {
      const width = L * rr(rng, 0.37, 0.44);
      const serr = rr(rng, 0.06, 0.095); const sfr = rr(rng, 4.2, 6.0); const sph = rr(rng, 0, TAU);
      const profile = (t) => TOMATO_PROFILE(t) * (1 + serr * (Math.sin(t * sfr * TAU + sph) + 0.45 * Math.sin(t * sfr * 2.3 * TAU + sph * 1.6)) * smoothstep(0.08, 0.26, t));
      const m = makeMat(ax, ay, az, lyaw, lelev, rr(rng, -0.35, 0.35));
      addBlade(leaf, {
        len: L, width, segT: 4, segS: 5, matrix: m, profile,
        bend: isTerm ? [0.2, -0.46] : [0.16, -0.4], cup: rr(rng, 0.06, 0.26), crease: 0.05, rib: 0.085,
        ruffle: rr(rng, 0.02, 0.04), ruffleFreq: rr(rng, 2.2, 3.2), rufflePhase: sph, ruffleX: 0.55,
        sweep: rr(rng, -0.08, 0.08), twist: rr(rng, -0.24, 0.24), color: toned(tomatoColor(youthF), tone),
      });
    };
    for (let kk = 0; kk < nPairs; kk += 1) {
      const fr = fracs[kk];
      const ax = p2[0] + d2[0] * RL * fr; const ay = p2[1] + d2[1] * RL * fr - 0.004 * fr; const az = p2[2] + d2[2] * RL * fr;
      const latL = rr(rng, 0.072, 0.096) * f * (1 - 0.14 * kk);
      for (const sd of [-1, 1]) {
        const spread = rr(rng, 0.85, 1.18) * sd;
        mkLeaflet(ax, ay, az, yaw2 + spread, rr(rng, 0.02, 0.34), latL * rr(rng, 0.86, 1.1), false);
      }
    }
    mkLeaflet(tipR[0], tipR[1], tipR[2], yaw2 + rr(rng, -0.15, 0.15), rr(rng, 0.14, 0.42), rr(rng, 0.086, 0.112) * f, true);
  };

  const leafPlans = [
    ['m', [0.08, 0.15, 0.22, 0.29, 0.36, 0.43, 0.5, 0.57, 0.64, 0.705, 0.77, 0.83, 0.885, 0.935, 0.975]],
    ['a', [0.085, 0.22, 0.36, 0.5, 0.64, 0.78, 0.91]],
    ['b', [0.11, 0.26, 0.41, 0.56, 0.71, 0.86]],
  ];
  for (const [vk, us] of leafPlans) {
    const vine = vines[vk];
    for (const u of us) {
      const node = vine.at(u).p;
      const yaw = leafK * 2.39996 + variant * 0.9 + rr(rng, -0.22, 0.22);
      leafK += 1;
      const dx = Math.sin(yaw); const dz = Math.cos(yaw);
      const f = boxFactor(node.x, node.z, dx, dz, 0.31, BOUNDS) * rr(rng, 0.84, 1.0);
      const elevP = rr(rng, 0.08, 0.52);
      const youth = clamp((node.y / H - 0.7) * 2.6, 0, 1) + (vk !== 'm' ? 0.08 : 0);
      addTomatoLeaf(node, yaw, elevP, f, youth);
    }
  }

  // ---- fruit trusses ---------------------------------------------------
  const plans = [
    [['m', 0.16, 6, 0.86], ['m', 0.34, 7, 0.8], ['m', 0.54, 6, 0.68], ['m', 0.74, 6, 0.5], ['a', 0.4, 6, 0.68], ['b', 0.52, 6, 0.56]],
    [['m', 0.15, 6, 0.84], ['m', 0.31, 8, 0.82], ['m', 0.49, 7, 0.7], ['m', 0.68, 6, 0.54], ['a', 0.45, 6, 0.64], ['b', 0.56, 5, 0.42]],
    [['m', 0.17, 6, 0.85], ['m', 0.36, 7, 0.78], ['m', 0.55, 6, 0.62], ['m', 0.74, 5, 0.46], ['a', 0.38, 6, 0.7], ['b', 0.55, 6, 0.55]],
  ];
  let trussK = 0;
  const trussPhase = rr(rng, 0, TAU);
  for (const [vk, u, nFruit, ripeBias] of plans[variant] || plans[0]) {
    const vine = vines[vk];
    const nd = vine.at(u).p;
    const yawT = trussK * 2.39996 + trussPhase + variant * 1.3;
    trussK += 1;
    const dx = Math.sin(yawT); const dz = Math.cos(yawT);
    let ext = rr(rng, 0.11, 0.155);
    ext *= boxFactor(nd.x, nd.z, dx, dz, ext + 0.035, BOUNDS);
    const baseY = nd.y + rr(rng, -0.02, 0.02);
    const p0 = [nd.x + dx * 0.004, baseY, nd.z + dz * 0.004];
    const p1 = [nd.x + dx * ext * 0.45, baseY + 0.038, nd.z + dz * ext * 0.45];
    const p2 = [nd.x + dx * ext, baseY + 0.008, nd.z + dz * ext];
    addTube(stem, [p0, p1, p2], [0.0046, 0.0032], (uu) => mixc(PAL.tStem, PAL.tLeafMid, 0.25 + 0.5 * uu), { sides: 4, segs: 4 });
    const yawR = yawT + rr(rng, -0.45, 0.45);
    const rdx = Math.sin(yawR); const rdz = Math.cos(yawR);
    const sdx = Math.cos(yawR); const sdz = -Math.sin(yawR);
    const step = rr(rng, 0.019, 0.024) * (nFruit >= 7 ? 0.92 : 1);
    const rc = [];
    for (let j = 0; j < nFruit; j += 1) {
      rc.push([
        p2[0] + rdx * (0.006 + j * step) + sdx * 0.0035 * Math.sin(j * 2.0),
        p2[1] + 0.004 - (0.002 + j * 0.0017),
        p2[2] + rdz * (0.006 + j * step) + sdz * 0.0035 * Math.sin(j * 2.0),
      ]);
    }
    addTube(stem, [p2, ...rc], [0.0038, 0.0015], (uu) => mixc(PAL.tStem, PAL.tLeafLight, 0.35 + 0.35 * uu), { sides: 3, segs: Math.max(5, nFruit + 2) });
    for (let j = 0; j < nFruit; j += 1) {
      const baseR = rc[j];
      const sd = j % 2 ? 1 : -1;
      const lat = sd * rr(rng, 0.017, 0.027);
      const r0 = rr(rng, 0.046, 0.059) * (1 - 0.1 * (j / Math.max(1, nFruit - 1)));
      const fx = baseR[0] + sdx * lat + rdx * 0.004;
      const fz = baseR[2] + sdz * lat + rdz * 0.004;
      const topY = baseR[1] - 0.008 - rr(rng, 0, 0.014);
      const cy = topY - r0 * 0.72;
      addTube(stem, [baseR, [baseR[0] + sdx * lat * 0.45, baseR[1] - 0.006, baseR[2] + sdz * lat * 0.45], [fx, topY - 0.004, fz]], [0.0032, 0.0024], (uu) => mixc(PAL.tStem, PAL.tLeafMid, 0.35 + 0.4 * uu), { sides: 3, segs: 3 });
      // colour / ripeness
      const ripeP = clamp(ripeBias * (1.12 - 0.45 * (j / Math.max(1, nFruit - 1))) + rr(rng, -0.14, 0.14), 0.08, 0.96);
      let cDeep; let cBright; let cHi;
      if (rng() < ripeP) {
        const pk = rng();
        if (pk < 0.46) { cDeep = mixc(PAL.tRedDeep, PAL.tRed, 0.25); cBright = PAL.tRed; cHi = mixc(PAL.tRed, PAL.tOrange, 0.65); }
        else if (pk < 0.74) { cDeep = PAL.tOrangeDeep; cBright = PAL.tOrange; cHi = mixc(PAL.tOrange, [0.99, 0.72, 0.36], 0.55); }
        else if (pk < 0.9) { cDeep = scalec(PAL.tRedDeep, 0.8); cBright = mixc(PAL.tRedDeep, PAL.tRed, 0.55); cHi = mixc(PAL.tRed, PAL.tOrange, 0.3); }
        else { cDeep = mixc(PAL.tTurning, PAL.tOrangeDeep, 0.55); cBright = PAL.tTurning; cHi = mixc(PAL.tTurning, [0.99, 0.8, 0.45], 0.55); }
      } else if (rng() < 0.28) {
        cDeep = mixc(PAL.tTurning, PAL.tOrangeDeep, 0.55); cBright = PAL.tTurning; cHi = mixc(PAL.tTurning, PAL.tGreenLight, 0.5);
      } else {
        cDeep = mixc(PAL.tGreen, [0.31, 0.42, 0.17], 0.55); cBright = PAL.tGreen; cHi = PAL.tGreenLight;
      }
      _q1.setFromEuler(_eu.set(rr(rng, -0.26, 0.26), rr(rng, 0, TAU), rr(rng, -0.26, 0.26), 'YXZ'));
      addCherry(berry, fx, cy, fz, r0, _q1, cDeep, cBright, cHi);
      // green star calyx on the dimple
      const calm = new THREE.Matrix4().makeTranslation(fx, cy + r0 * 0.76, fz).multiply(new THREE.Matrix4().makeRotationY(rr(rng, 0, TAU)));
      addCalyxStar(leaf, calm, r0, 5, 0.74, PAL.tCalyx, mixc(PAL.tCalyx, PAL.tLeafLight, 0.65), rng, 0.14, 0.95, 0.22, 3);
    }
  }

  // ---- yellow star flowers ---------------------------------------------
  const flowerSpots = [
    ['m', 0.585, 0.3, 0.42], ['m', 0.89, 2.0, 0.34], ['a', 0.54, 1.3, 0.4],
    ['a', 0.86, 2.8, 0.3], ['b', 0.6, 0.7, 0.36], ['b', 0.87, 1.9, 0.32],
  ];
  for (const [vk, u, yaw, upBias] of flowerSpots) {
    const nd = vines[vk].at(u).p;
    const dx = Math.sin(yaw); const dz = Math.cos(yaw);
    const f = boxFactor(nd.x, nd.z, dx, dz, 0.09, BOUNDS);
    const Lp = rr(rng, 0.05, 0.075) * f;
    const end = [nd.x + dx * Lp, nd.y + upBias * Lp + 0.012, nd.z + dz * Lp];
    addTube(stem, [[nd.x, nd.y + 0.004, nd.z], [nd.x + dx * Lp * 0.5, nd.y + upBias * Lp * 0.55 + 0.014, nd.z + dz * Lp * 0.5], end], [0.0028, 0.0020], (uu) => mixc(PAL.tStem, PAL.tLeafLight, 0.3 + 0.5 * uu), { sides: 4, segs: 3 });
    const r = rr(rng, 0.028, 0.036);
    const dirx = dx * 0.72 + rr(rng, -0.15, 0.15); const diry = rr(rng, 0.25, 0.55); const dirz = dz * 0.72 + rr(rng, -0.15, 0.15);
    addStarFlower(petal, {
      pos: end, dir: [dirx, diry, dirz], r, petals: 5,
      petalColor: PAL.tPetal, petalTip: PAL.tPetalTip, petalShade: mixc(PAL.tPetal, PAL.tCenter, 0.45),
      centerColor: PAL.tCenter, centerDeep: mixc(PAL.tCenter, [0.55, 0.3, 0.08], 0.5), centerR: r * 0.22,
      petalW: 0.36, elev: -0.05, bend: [0.12, -0.55], cup: 0.2, twist: 0.4, phase: rr(rng, 0, TAU),
      segT: 4, segS: 3,
    });
  }

  // ---- a couple of curly tendrils reaching for the trellis -----------------
  for (const [vk, u, side] of [['m', 0.6, 1], ['m', 0.8, -1]]) {
    const p = vines[vk].at(u).p;
    const pts = [];
    for (let i = 0; i <= 6; i += 1) {
      const a = i * 0.95;
      const rad = 0.011 + i * 0.0055;
      pts.push([p.x + side * (i * 0.016 + Math.sin(a) * rad * 0.7), p.y + 0.015 + i * 0.013 - (i > 4 ? (i - 4) * 0.02 : 0), p.z - 0.01 - i * 0.021 + Math.cos(a) * rad * 0.6]);
    }
    addTube(stem, pts, [0.003, 0.0012], (uu) => mixc(PAL.tTendril, PAL.tLeafLight, 0.25 + 0.45 * uu), { sides: 4, segs: 8 });
  }

  S.cupCfg = { rTop: 0.105, rBot: 0.084, h: 0.082, pebbles: 8 };
}

// ===========================================================================
// STRAWBERRY — Fragaria x ananassa
// Low spreading rosette of trifoliate serrated leaves, white 5-petal flowers and
// pendant heart-shaped berries with seeds and green calyx.
// ===========================================================================
const STRAW_PROFILE = (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.78)), 0.84) * (0.44 + 0.56 * smoothstep(0, 0.2, t));

function strawberryLeafColor(youth) {
  return (t, s, a) => {
    let c = mixc(PAL.sLeafDark, PAL.sLeafMid, clamp(0.2 + 0.58 * t + 0.24 * a, 0, 1));
    c = mixc(c, PAL.sLeafLight, clamp((t - 0.3) * 0.9 + (a - 0.45) * 0.65, 0, 1) * 0.58);
    c = mixc(c, PAL.sLeafEdge, clamp((a - 0.7) * 2.4, 0, 1) * 0.4);
    const rib = Math.exp(-(s * s) / 0.016) * (1 - 0.36 * t);
    const sv = Math.pow(Math.abs(Math.cos((t * 6.0 - a * 1.7) * Math.PI)), 8) * (1 - a * 0.5) * smoothstep(0.05, 0.22, t) * (1 - smoothstep(0.72, 0.98, t));
    c = mixc(c, PAL.sLeafRib, clamp(rib * 0.85 + sv * 0.36, 0, 1));
    c = mixc(c, PAL.sLeafLight, youth * 0.4);
    return c;
  };
}

export function buildStrawberry(S, site, k, rng) {
  const zone = site.zone; const tower = zone === 'tower'; const gutter = zone === 'gutter'; const rack = zone === 'rack';
  const leaf = S.leafGloss; const stem = S.stem; const berry = S.berry; const petal = S.petal;
  const zs = rack ? rr(rng, 0.9, 0.96) : gutter ? rr(rng, 0.9, 1.0) : tower ? rr(rng, 0.76, 0.84) : rr(rng, 0.88, 0.96);
  const Rmax = tower ? 0.25 : gutter ? 0.31 : 0.33;
  const baseOut = tower ? S.out : rr(rng, 0, TAU);

  // crown
  addTube(stem, [[0, -0.012, 0], [0.001, 0.022, 0], [0.002, 0.058, 0]], [0.02 * zs, 0.012 * zs], (u) => mixc(PAL.sStem, mixc(PAL.sStem, PAL.sStemRed, 0.5), u * 0.8), { sides: 7, segs: 4 });

  // ---- trifoliate leaves ----------------------------------------------
  const nClusters = tower ? 4 : 5;
  const addLeaflet = (ax, ay, az, yaw, elev, L, youth, isTerm, coarse = false) => {
    const width = L * rr(rng, 0.45, 0.53);
    const serr = rr(rng, 0.075, 0.11); const sfr = rr(rng, 5.0, 6.8); const sph = rr(rng, 0, TAU);
    const profile = (t) => STRAW_PROFILE(t) * (1 + serr * Math.sin(t * sfr * TAU + sph) * smoothstep(0.08, 0.26, t));
    const m = makeMat(ax, ay, az, yaw, elev, rr(rng, -0.28, 0.28));
    addBlade(leaf, {
      len: L, width, segT: coarse ? 3 : 4, segS: coarse ? 4 : 5, matrix: m, profile,
      bend: isTerm ? [0.16, -0.42] : [0.14, -0.38], cup: rr(rng, 0.05, 0.3), crease: 0.05, rib: 0.095,
      ruffle: rr(rng, 0.02, 0.045), ruffleFreq: rr(rng, 2.2, 3.2), rufflePhase: sph, ruffleX: 0.5,
      sweep: rr(rng, -0.08, 0.08), twist: rr(rng, -0.22, 0.22),
      color: toned(strawberryLeafColor(youth), rr(rng, 0.9, 1.08)),
    });
  };
  for (let i = 0; i < nClusters; i += 1) {
    let az = baseOut + (i / nClusters) * TAU + rr(rng, -0.24, 0.24);
    if (tower) { az = S.out + ((i / Math.max(1, nClusters - 1)) - 0.5) * 3.9 + rr(rng, -0.16, 0.16); }
    const dx = Math.sin(az); const dz = Math.cos(az);
    const elevP = rr(rng, 0.62, 1.18);
    const PL = rr(rng, 0.095, 0.155) * zs * (tower ? 0.72 : 1);
    const p0 = [Math.sin(az) * 0.012, 0.035 + rr(rng, 0, 0.015), Math.cos(az) * 0.012];
    const p1 = [dx * PL * 0.45, p0[1] + Math.sin(elevP) * PL * 0.55 + 0.008, dz * PL * 0.45];
    const p2 = [dx * PL * Math.cos(elevP), p0[1] + Math.sin(elevP) * PL + 0.006, dz * PL * Math.cos(elevP)];
    addTube(stem, [p0, p1, p2], [0.0048 * zs, 0.0032 * zs], (u) => mixc(PAL.sStem, PAL.sStemRed, 0.15 + 0.35 * u * rr(rng, 0.7, 1.1)), { sides: 4, segs: 4 });
    const end = new THREE.Vector3(p2[0], p2[1], p2[2]);
    const nodeR = Math.hypot(end.x, end.z);
    const youth = clamp(i / nClusters * 0.35 + rr(rng, 0, 0.25), 0, 0.7);
    // terminal leaflet
    {
      const lyaw = az + rr(rng, -0.22, 0.22);
      let L = rr(rng, 0.108, 0.14) * zs;
      const reach = L * 0.84;
      L *= clamp((Rmax - nodeR) / Math.max(0.02, reach * Math.abs(Math.cos(lyaw - Math.atan2(end.x, end.z)))), 0.45, 1);
      addLeaflet(end.x, end.y, end.z, lyaw, rr(rng, 0.58, 1.02), L, youth, true);
    }
    // two lateral leaflets on a short rachis
    for (const sd of [-1, 1]) {
      const lyaw = az + sd * rr(rng, 0.85, 1.15);
      let L = rr(rng, 0.09, 0.115) * zs;
      const bx = end.x + dx * 0.012 + Math.cos(az) * sd * 0.008;
      const bz = end.z + dz * 0.012 - Math.sin(az) * sd * 0.008;
      const nr = Math.hypot(bx, bz);
      const outN = Math.cos(lyaw - Math.atan2(bx, bz));
      if (outN > 0) L *= clamp((Rmax - nr) / Math.max(0.02, L * 0.86 * outN), 0.45, 1);
      addLeaflet(bx, end.y + 0.002, bz, lyaw, rr(rng, 0.22, 0.62), L, youth, false);
    }
  }
  // small young centre leaves
  for (let i = 0; i < 3; i += 1) {
    const az = baseOut + i * 2.1 + rr(rng, -0.3, 0.3);
    const L = rr(rng, 0.06, 0.09) * zs;
    addLeaflet(Math.sin(az) * 0.01, 0.058 + rr(rng, 0, 0.014), Math.cos(az) * 0.01, az, rr(rng, 0.85, 1.22), L, 1, i % 2 === 0, true);
  }

  // ---- flowers -----------------------------------------------------------
  const nFlowers = tower ? 3 : 4;
  for (let i = 0; i < nFlowers; i += 1) {
    const az = baseOut + (i / nFlowers) * TAU + rr(rng, -0.35, 0.35) + 0.5;
    const droop = rr(rng, 0.62, 0.95);
    const nr = rr(rng, 0.065, 0.125) * zs * (tower ? 0.82 : 1);
    const dx = Math.sin(az); const dz = Math.cos(az);
    const p0 = [dx * 0.012, 0.045, dz * 0.012];
    const p1 = [dx * nr * 0.5, 0.055 + rr(rng, 0.05, 0.085), dz * nr * 0.5];
    const end = [dx * nr, 0.14 + rr(rng, 0.035, 0.085) * zs, dz * nr];
    addTube(stem, [p0, p1, end], [0.0028 * zs, 0.0022 * zs], (u) => mixc(PAL.sStem, PAL.sStemRed, 0.25 + 0.35 * u), { sides: 3, segs: 3 });
    const r = rr(rng, 0.027, 0.035) * zs;
    const dirx = dx * 0.32 + rr(rng, -0.12, 0.12); const diry = 0.92; const dirz = dz * 0.32 + rr(rng, -0.12, 0.12);
    addStarFlower(petal, {
      pos: end, dir: [dirx, diry, dirz], r, petals: 5,
      petalColor: PAL.sPetal, petalTip: PAL.sPetal, petalShade: PAL.sPetalShade,
      centerColor: PAL.sCenter, centerDeep: PAL.sCenterDeep, centerR: r * 0.24,
      petalW: 0.66, elev: 0.24, bend: [0.16, -0.42], cup: 0.24, twist: 0.1, phase: rr(rng, 0, TAU),
      profile: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.6)), 0.62) * (0.52 + 0.48 * smoothstep(0, 0.22, t)),
      segT: 4, segS: 3,
    });
    // ring of tiny yellow stamens around the receptacle
    const bm = new THREE.Matrix4().multiplyMatrices(new THREE.Matrix4().makeTranslation(end[0], end[1] + 0.002, end[2]), new THREE.Matrix4().makeRotationFromQuaternion(_q1.setFromUnitVectors(UP, _vec.set(dirx, diry, dirz).normalize())));
    for (let s6 = 0; s6 < 5; s6 += 1) {
      const a = (s6 / 5) * TAU + rr(rng, -0.2, 0.2);
      const rm = new THREE.Matrix4().multiplyMatrices(bm, new THREE.Matrix4().makeTranslation(Math.cos(a) * r * 0.3, r * 0.12, Math.sin(a) * r * 0.3));
      rm.multiply(new THREE.Matrix4().makeScale(r * 0.075, r * 0.11, r * 0.075));
      petal.addGeo(geoOcta(), rm, mixc(PAL.sCenter, PAL.sCenterDeep, 0.5));
    }
  }

  // ---- berries -----------------------------------------------------------
  const nBerries = tower ? 4 : gutter ? 5 + (rng() < 0.45 ? 1 : 0) : 5;
  const berryPhase = rr(rng, 0, TAU);
  const unripeIdx = nBerries > 4 ? Math.floor(rr(rng, nBerries - 2, nBerries)) : -1;
  for (let i = 0; i < nBerries; i += 1) {
    const az = baseOut + berryPhase + i * 2.39996 + rr(rng, -0.22, 0.22);
    const dx = Math.sin(az); const dz = Math.cos(az);
    const Hb = rr(rng, 0.05, 0.068) * zs; // berry length
    const Rb = Hb * rr(rng, 0.4, 0.47);   // berry radius
    const rb = (tower ? rr(rng, 0.1, 0.148) : rr(rng, 0.112, 0.178)) * zs;
    const sagLimit = tower ? 0.068 : 0.1; // maximum drop below base (channel / shelf clearance)
    const bottomTarget = -(sagLimit - 0.006) * rr(rng, 0.72, 1.0);
    let centerY = bottomTarget + Hb * 0.5 * 0.99 + rr(rng, 0, 0.03);
    centerY = Math.max(centerY, -0.072 + Hb * 0.5); // never below 0.072 local... keeps berries above cup foot
    // clamp so the lowest point stays above the limit
    centerY = Math.max(centerY, bottomTarget + Hb * 0.5);
    const tilt = rr(rng, 0.06, 0.3);
    const bx = dx * rb; const bz = dz * rb;
    _q1.setFromAxisAngle(_vec.set(Math.cos(az), 0, -Math.sin(az)), -tilt);
    const topCenter = new THREE.Vector3(bx, centerY, bz).add(_vec.set(0, Hb * 0.5 * 0.985, 0).applyQuaternion(_q1));

    // pedicel: crown -> arching -> berry top
    const p0 = [Math.sin(az) * 0.014, 0.042 + rr(rng, -0.008, 0.012), Math.cos(az) * 0.014];
    const p1 = [dx * rb * 0.6, p0[1] + rr(rng, 0.045, 0.075), dz * rb * 0.6];
    const p2 = [dx * rb * 0.98, topCenter.y + rr(rng, 0.03, 0.05), dz * rb * 0.98];
    addTube(stem, [p0, p1, p2, [topCenter.x, topCenter.y + 0.006, topCenter.z]], [0.0036 * zs, 0.0026 * zs], (u) => mixc(PAL.sStem, mixc(PAL.sStem, PAL.sStemRed, 0.55), 0.15 + 0.55 * u), { sides: 3, segs: 4 });

    // type: ripe / half-ripe / pale green
    let kind = 'ripe';
    if (i === unripeIdx) kind = 'green';
    else if (rng() < 0.18) kind = 'half';

    const bm = new THREE.Matrix4().compose(new THREE.Vector3(bx, centerY, bz), _q1, new THREE.Vector3(Rb, Hb, Rb));
    const cosT = Math.cos(tilt); const sinT = Math.sin(tilt);
    const halfSpan = Hb * 0.5 * cosT;
    const seedCol = kind === 'ripe' ? PAL.sbSeed : kind === 'half' ? PAL.sbSeed : PAL.sbSeedPale;
    berry.addGeo(strawberryGeo(), bm, (x, y, z) => {
      const v = clamp((y - (centerY - halfSpan)) / (2 * halfSpan), 0, 1);
      const ang = Math.atan2(z - bz, x - bx);
      const stripe = 0.93 + 0.07 * Math.cos(ang * 9 + v * 5.5);
      if (kind === 'green') {
        let c = mixc(PAL.sbUnripeDeep, PAL.sbUnripe, smoothstep(0.05, 0.6, v));
        c = mixc(c, mixc(PAL.sbUnripe, [0.96, 0.93, 0.72], 0.5), smoothstep(0.72, 1.0, v) * 0.7);
        c = mixc(c, PAL.sbBlush, smoothstep(0.55, 0.98, v) * 0.24 + smoothstep(0.4, 0.95, v) * 0.2 * (0.5 + 0.5 * Math.cos(ang - 0.8)));
        return scalec(c, stripe);
      }
      if (kind === 'half') {
        let c = mixc(PAL.sbBlushDeep, PAL.sbBlush, smoothstep(0.08, 0.5, v));
        c = mixc(c, PAL.sbUnripe, smoothstep(0.5, 0.95, v) * 0.75);
        c = mixc(c, PAL.sbBright, smoothstep(0.32, 0.05, v) * 0.55);
        return scalec(c, stripe);
      }
      let c = mixc(PAL.sbDeep, PAL.sbRed, smoothstep(0.04, 0.5, v));
      c = mixc(c, PAL.sbBright, smoothstep(0.38, 0.82, v) * 0.46);
      c = mixc(c, PAL.sbShoulder, smoothstep(0.82, 1.0, v) * 0.62);
      c = mixc(c, PAL.sbDeep, smoothstep(0.14, 0.0, v) * 0.35);
      c = mixc(c, PAL.sbShoulder, smoothstep(0.6, 0.96, v) * smoothstep(0.9, 0.15, v) * 0.16 * (0.5 + 0.5 * Math.cos(ang - 1.1)));
      return scalec(c, stripe);
    });
    // calyx: star of green sepals hugging the shoulder + centre bud
    const calm = new THREE.Matrix4().compose(topCenter, _q1, new THREE.Vector3(1, 1, 1));
    addCalyxStar(leaf, calm, Rb, 6, 1.38, PAL.sCalyx, mixc(PAL.sCalyx, PAL.sCalyxLight, 0.8), rng, 0.3, 0.92, 0.3, 3);

    // seeds (achenes) in a golden-angle spiral over the berry surface
    const nSeeds = Math.round(11 + rng() * 3);
    for (let s6 = 0; s6 < nSeeds; s6 += 1) {
      const v = 0.15 + 0.76 * ((s6 + 0.5) / nSeeds);
      const ang = s6 * 2.39996 + rr(rng, -0.18, 0.18);
      const rv = strawRadius(v) * 0.985;
      const lx = Math.cos(ang) * rv; const lz = Math.sin(ang) * rv;
      _vec.set(lx * Rb, (v - 0.5) * Hb, lz * Rb).applyQuaternion(_q1);
      const px = bx + _vec.x; const py = centerY + _vec.y; const pz = bz + _vec.z;
      _vec.set(Math.cos(ang), 0.22, Math.sin(ang)).normalize().applyQuaternion(_q1);
      const sm = aimMat(px + _vec.x * 0.001, py + _vec.y * 0.001, pz + _vec.z * 0.001, _vec.x, _vec.y, _vec.z, rr(rng, 0, 1), 1);
      sm.multiply(new THREE.Matrix4().makeScale(rr(rng, 0.0028, 0.0036) * zs, rr(rng, 0.0044, 0.0056) * zs, rr(rng, 0.0023, 0.0029) * zs));
      const sc = mixc(seedCol, PAL.sbSeedDark, rr(rng, 0.0, 0.35));
      petal.addGeo(geoOcta(), sm, (x, y, z) => mixc(scalec(sc, 0.72), mixc(sc, [1.0, 0.92, 0.66], 0.35), clamp((y - py + 0.004) / 0.008, 0, 1)));
    }
  }

  S.cupCfg = { rTop: tower ? 0.09 : 0.097, rBot: tower ? 0.073 : 0.08, h: 0.07, pebbles: 5 };
}

// ===========================================================================
// CHILI PEPPER — Capsicum annuum
// Compact branching bush, glossy lanceolate leaves, pendant curved pods in
// red / orange / green, and small white star flowers.
// ===========================================================================
const CHILI_PROFILE = (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.68)), 0.88) * (0.42 + 0.58 * smoothstep(0, 0.18, t));

function chiliLeafColor(youth) {
  return (t, s, a) => {
    let c = mixc(PAL.cLeafDark, PAL.cLeafMid, clamp(0.18 + 0.6 * t + 0.24 * a, 0, 1));
    c = mixc(c, PAL.cLeafLight, clamp((t - 0.3) * 0.95 + (a - 0.45) * 0.7, 0, 1) * 0.6);
    const rib = Math.exp(-(s * s) / 0.024) * (1 - 0.4 * t);
    const sv = Math.pow(Math.abs(Math.cos((t * 4.6 - a * 1.5) * Math.PI)), 8) * (1 - a * 0.5) * smoothstep(0.05, 0.22, t) * (1 - smoothstep(0.72, 0.98, t));
    c = mixc(c, PAL.cLeafRib, clamp(rib * 0.85 + sv * 0.32, 0, 1));
    c = mixc(c, PAL.cYoung, youth * 0.46);
    return c;
  };
}

export function buildChili(S, site, k, rng) {
  const leaf = S.leafGloss; const stem = S.stem; const berry = S.berry; const petal = S.petal;
  const zs = rr(rng, 0.93, 1.02);
  const baseOut = rr(rng, 0, TAU);
  const BOUNDS = { x0: -0.36, x1: 0.36, z0: -0.32, z1: 0.36 };

  // main stem to the first fork
  const forkY = rr(rng, 0.15, 0.19) * zs;
  const mainPts = [[0, -0.012, 0], [0.008 * Math.sin(baseOut), forkY * 0.5, 0.008 * Math.cos(baseOut)], [0.012 * Math.sin(baseOut + 1), forkY, 0.01 * Math.cos(baseOut + 1)]];
  addTube(stem, mainPts, [0.013 * zs, 0.0105 * zs], (u) => mixc(PAL.cStem, PAL.cLeafMid, 0.25 + 0.4 * u), { sides: 6, segs: 5 });
  const fork = [0.012 * Math.sin(baseOut + 1), forkY, 0.01 * Math.cos(baseOut + 1)];

  // branches: primary + secondary, each a smooth arching shoot
  const branches = [];
  const addBranch = (start, az, len, rise, latWig, fromS = 0) => {
    const dx = Math.sin(az); const dz = Math.cos(az);
    const sx = Math.cos(az); const sz = -Math.sin(az);
    const pts = [];
    for (const s of [0, 0.3, 0.6, 0.85, 1]) {
      const out = latWig + len * Math.pow(s, 1.12);
      const wig = Math.sin(s * 4.2 + az * 2) * 0.016 * s;
      pts.push([start[0] + dx * out + sx * wig, start[1] + rise * s + Math.sin(s * 3.1 + az) * 0.006, start[2] + dz * out + sz * wig]);
    }
    const vine = makeVine(pts);
    addTube(stem, pts, [0.0085 * zs, 0.0058 * zs, 0.0036 * zs], (u) => mixc(PAL.cStem, PAL.cLeafLight, 0.1 + 0.45 * u * (0.6 + 0.4 * fromS)), { sides: 5, segs: 7 });
    return { vine, az, pts, len, rise, start };
  };
  const nPrim = 3;
  for (let i = 0; i < nPrim; i += 1) {
    const az = baseOut + (i - 1) * 1.02 + rr(rng, -0.2, 0.2);
    const len = rr(rng, 0.13, 0.185) * zs;
    const rise = rr(rng, 0.24, 0.32) * zs;
    const br = addBranch(fork, az, len, rise, rr(rng, 0.0, 0.02));
    branches.push(br);
    // secondary shoot from ~45% up the primary
    if (i < 2 || rng() < 0.6) {
      const s0 = rr(rng, 0.4, 0.55);
      const p = br.vine.at(s0).p;
      const az2 = az + (i % 2 ? -1 : 1) * rr(rng, 0.55, 0.95);
      const sb = addBranch([p.x, p.y, p.z], az2, rr(rng, 0.07, 0.105) * zs, rr(rng, 0.11, 0.16) * zs, 0.0, 0.5);
      branches.push(sb);
    }
  }

  // ---- leaves ----------------------------------------------------------
  const addChiliLeaf = (p, yaw, elev, L, youth) => {
    const dx = Math.sin(yaw); const dz = Math.cos(yaw);
    const f = boxFactor(p.x, p.z, dx, dz, 0.13, BOUNDS);
    const LL = L * f;
    const width = LL * rr(rng, 0.28, 0.35);
    const ruf = rr(rng, 0.025, 0.05); const sph = rr(rng, 0, TAU);
    const m = makeMat(p.x + dx * 0.004, p.y + 0.003, p.z + dz * 0.004, yaw, elev, rr(rng, -0.32, 0.32));
    addBlade(leaf, {
      len: LL, width, segT: 4, segS: 5, matrix: m, profile: CHILI_PROFILE,
      bend: [0.2, -0.52, 0.05], cup: rr(rng, 0.1, 0.34), crease: 0.04, rib: 0.09,
      ruffle: ruf, ruffleFreq: rr(rng, 2.0, 2.8), rufflePhase: sph, ruffleX: 0.5,
      sweep: rr(rng, -0.1, 0.1), twist: rr(rng, -0.34, 0.34),
      color: toned(chiliLeafColor(youth), rr(rng, 0.9, 1.08)),
    });
  };
  let leafK = 0;
  // along the main stem
  for (let i = 0; i < 3; i += 1) {
    const y = lerp(0.04, forkY - 0.035, i / 2);
    const yaw = baseOut + 1.2 + i * 2.4 + rr(rng, -0.25, 0.25);
    addChiliLeaf({ x: 0.004, y, z: 0.002 }, yaw, rr(rng, 0.15, 0.45), rr(rng, 0.075, 0.1) * zs, 0.25);
  }
  for (const br of branches) {
    const us = br.len > 0.12 ? [0.3, 0.58, 0.85] : [0.42, 0.76];
    for (const u of us) {
      const nd = br.vine.at(u).p;
      const yaw = br.az + leafK * 2.39996 + rr(rng, -0.3, 0.3);
      leafK += 1;
      addChiliLeaf(nd, yaw, lerp(0.08, 0.5, u) + rr(rng, -0.1, 0.14), lerp(0.115, 0.07, u) * rr(rng, 0.85, 1.08) * zs, clamp((u - 0.55) * 2.2, 0, 1) * 0.7);
    }
    // tip rosette
    const tip = br.vine.at(0.985).p;
    for (let j = 0; j < 3; j += 1) {
      const yaw = br.az + j * 2.1 + rr(rng, -0.3, 0.3);
      addChiliLeaf({ x: tip.x, y: tip.y - 0.008, z: tip.z }, yaw, rr(rng, 0.7, 1.15), rr(rng, 0.038, 0.058) * zs, 1);
    }
  }

  // ---- fruit -------------------------------------------------------------
  const nFruits = 5 + (rng() < 0.55 ? 1 : 0) + (rng() < 0.25 ? 1 : 0);
  const styles = ['red', 'red', 'orange', 'green', 'red', 'green', 'orange', 'turning'];
  // shuffle-ish assignment deterministically
  for (let i = 0; i < nFruits; i += 1) {
    // pick a host branch and node
    const br = branches[i % branches.length];
    const u = rr(rng, 0.3, 0.8);
    const nd = br.vine.at(u).p;
    const yaw = br.az + 1.35 + i * 2.1 + rr(rng, -0.3, 0.3);
    const dx = Math.sin(yaw); const dz = Math.cos(yaw);
    const lenF = rr(rng, 0.068, 0.098) * zs;
    const R0 = rr(rng, 0.019, 0.024) * zs;
    const ys = lenF / 1.07;
    // hanging direction: mostly down, leaning outward 0.1..0.5 rad
    const outT = rr(rng, 0.1, 0.46);
    const hx = Math.sin(yaw) * Math.sin(outT); const hz = Math.cos(yaw) * Math.sin(outT); const hy = -Math.cos(outT);
    const upDir = _vec.set(-hx, -hy, -hz).normalize().clone();
    const qf = new THREE.Quaternion().setFromUnitVectors(UP, upDir);
    const rollQ = new THREE.Quaternion().setFromAxisAngle(UP, rr(rng, 0, TAU));
    qf.multiply(rollQ);
    // shoulder point hangs outward/below the node
    const reach = rr(rng, 0.045, 0.075);
    const sx0 = nd.x + Math.sin(yaw) * reach; const sz0 = nd.z + Math.cos(yaw) * reach;
    let sy0 = nd.y - rr(rng, 0.02, 0.055);
    const tipLocal = new THREE.Vector3(0.16 * R0, -1.0 * ys, 0).applyQuaternion(qf);
    const lowest = sy0 + tipLocal.y;
    if (lowest < -0.105) sy0 += (-0.105 - lowest);
    // pedicel: node -> curve outward -> shoulder cap
    const capTop = new THREE.Vector3(sx0, sy0, sz0).add(_vec.set(0, 0.13 * ys, 0).applyQuaternion(qf));
    const p0 = [nd.x + dx * 0.003, nd.y + 0.002, nd.z + dz * 0.003];
    const p1 = [nd.x + dx * reach * 0.55, nd.y + 0.012, nd.z + dz * reach * 0.55];
    const pc = [sx0 + dx * 0.006, sy0 + 0.022, sz0 + dz * 0.006];
    addTube(stem, [p0, p1, pc, [capTop.x, capTop.y + 0.004, capTop.z]], [0.0036 * zs, 0.0028 * zs], (u) => mixc(PAL.cStem, PAL.cLeafMid, 0.2 + 0.4 * u), { sides: 4, segs: 4 });

    // style colours
    const style = styles[(i + variantOffset(site)) % styles.length];
    let cTop; let cMid; let cTip;
    if (style === 'red') { cTop = PAL.cRedHi; cMid = PAL.cRed; cTip = PAL.cRedDeep; }
    else if (style === 'orange') { cTop = mixc(PAL.cOrangeBright, [1.0, 0.82, 0.42], 0.35); cMid = PAL.cOrange; cTip = mixc(PAL.cOrange, PAL.cRedDeep, 0.55); }
    else if (style === 'green') { cTop = PAL.cGreenLight; cMid = PAL.cGreen; cTip = PAL.cGreenDeep; }
    else { cTop = mixc(PAL.cOrangeBright, PAL.cGreenLight, 0.45); cMid = mixc(PAL.cOrange, PAL.cGreen, 0.45); cTip = mixc(PAL.cGreenDeep, PAL.cRedDeep, 0.35); }
    const fm = new THREE.Matrix4().compose(new THREE.Vector3(sx0, sy0, sz0), qf, new THREE.Vector3(R0, ys, R0));
    const fq = qf.clone();
    const sTop = sy0 + 0.07 * ys; const sTip = sy0 + tipLocal.y;
    berry.addGeo(chiliGeo(), fm, (x, y, z, idx) => {
      void idx;
      const u = clamp((sTop - y) / Math.max(0.02, sTop - sTip), 0, 1);
      let c = mixc(cTop, cMid, smoothstep(0.0, 0.4, u));
      c = mixc(c, cTip, smoothstep(0.42, 1.0, u));
      return c;
    });
    // calyx collar at the shoulder
    const calm = new THREE.Matrix4().compose(new THREE.Vector3(sx0, sy0, sz0), fq, new THREE.Vector3(1, 1, 1));
    addCalyxStar(leaf, calm, R0 * 0.9, 5, 1.38, PAL.cCalyx, mixc(PAL.cCalyx, PAL.cLeafLight, 0.6), rng, 0.1, 0.7, 0.28);
  }

  // ---- white star flowers -------------------------------------------------
  const nFlowers = 3;
  for (let i = 0; i < nFlowers; i += 1) {
    const br = branches[(i + 1) % branches.length];
    const u = rr(rng, 0.58, 0.86);
    const nd = br.vine.at(u).p;
    const yaw = br.az + 0.9 + i * 2.0 + rr(rng, -0.3, 0.3);
    const dx = Math.sin(yaw); const dz = Math.cos(yaw);
    const Lp = rr(rng, 0.05, 0.075) * zs;
    const end = [nd.x + dx * Lp, nd.y + rr(rng, 0.02, 0.045), nd.z + dz * Lp];
    addTube(stem, [[nd.x, nd.y + 0.003, nd.z], [nd.x + dx * Lp * 0.5, nd.y + 0.02, nd.z + dz * Lp * 0.5], end], [0.0027 * zs, 0.0021 * zs], (u2) => mixc(PAL.cStem, PAL.cLeafLight, 0.25 + 0.45 * u2), { sides: 3, segs: 3 });
    const r = rr(rng, 0.027, 0.035) * zs;
    addStarFlower(petal, {
      pos: end, dir: [dx * 0.62 + rr(rng, -0.2, 0.2), rr(rng, -0.1, 0.32), dz * 0.62 + rr(rng, -0.2, 0.2)], r, petals: 5 + (i === 1 ? 1 : 0),
      petalColor: PAL.cPetal, petalTip: PAL.cPetal, petalShade: PAL.cPetalShade,
      centerColor: PAL.cCenter, centerDeep: PAL.cCenterGreen, centerR: r * 0.26,
      petalW: 0.44, elev: 0.12, bend: [0.14, -0.52], cup: 0.22, twist: 0.3, phase: rr(rng, 0, TAU),
      segT: 4, segS: 3,
    });
  }

  S.cupCfg = { rTop: 0.098, rBot: 0.079, h: 0.076, pebbles: 5 };
}

function variantOffset(site) {
  const s = String(site.id);
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % 5;
}
