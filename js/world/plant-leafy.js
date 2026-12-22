// MINIPLANT — leafy & grassy flora builders: lettuce, basil, mint, wheat.
// Each builder fills the shared per-plant stage (one GeoBuilder per material channel).

import * as THREE from 'three';
import {
  TAU, clamp, lerp, smoothstep, rr, pick, mixc, scalec, PAL, makeMat, aimMat,
  addBlade, addTube, addMicroBloom, geoOcta,
} from './plant-kit.js';

const _v = { x: 0, y: 0, z: 0 };

function hdir(az, r = 1) { return [Math.sin(az) * r, Math.cos(az) * r]; }

function toned(fn, tone) {
  return (t, s, a) => {
    const c = fn(t, s, a);
    return [c[0] * tone, c[1] * tone, c[2] * tone];
  };
}

// ===========================================================================
// LETTUCE — Lactuca sativa (lettuce-green / lettuce-red)
// Dense rosette: broad ruffled outer leaves arching over, upright cupped heart.
// ===========================================================================
// Obovate blade: narrow midrib base, widest at 68 %, blunt rounded tip.
const LETTUCE_PROFILE = (t) => (t < 0.68
  ? 0.24 + 0.76 * smoothstep(0, 0.68, t)
  : Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.68) / 0.322, 2))));

function lettuceColor(red, age) {
  return (t, s, a) => {
    let c = mixc(PAL.lgDark, PAL.lgMid, clamp(0.16 + 0.62 * t + 0.22 * a, 0, 1));
    c = mixc(c, PAL.lgLight, clamp((t - 0.4) * 1.15 + (a - 0.5) * 0.5, 0, 1) * 0.58);
    const rib = Math.exp(-(s * s) / 0.02) * (1 - 0.42 * t);
    const ph = t * 6.2 - a * 1.65;
    const sv = Math.pow(Math.abs(Math.cos(ph * Math.PI)), 9) * (1 - a * 0.55) * smoothstep(0.04, 0.2, t) * (1 - smoothstep(0.72, 0.98, t));
    c = mixc(c, PAL.lgEdge, clamp(sv * 0.5 * (1 - rib), 0, 1));
    c = mixc(c, PAL.lgRib, clamp(rib * 0.95, 0, 1));
    if (red) {
      const redAmt = smoothstep(0.34, 0.95, 0.38 + 0.36 * (1 - age) + 0.62 * a + 0.24 * t - 0.16);
      let rc = mixc(PAL.lrRedDeep, PAL.lrRed, clamp(0.22 + 0.55 * t + 0.25 * a, 0, 1));
      rc = mixc(rc, PAL.lrRedBright, clamp((a - 0.5) * 1.7 + (t - 0.55) * 1.3, 0, 1) * 0.9);
      rc = mixc(rc, PAL.lrRedDeep, Math.pow(1 - a, 2) * 0.35 * (0.6 - 0.4 * t));
      c = mixc(c, rc, redAmt);
      const ribCol = mixc(PAL.lrRib, PAL.lrVein, clamp(0.2 + 0.3 * (1 - age) + 0.4 * a + 0.25 * t, 0, 1));
      c = mixc(c, ribCol, clamp(rib * 0.86, 0, 1));
      c = mixc(c, PAL.lrVein, clamp(sv * 0.3 * redAmt, 0, 1));
    } else {
      c = mixc(c, PAL.lgVein, clamp(sv * 0.24, 0, 1));
    }
    return c;
  };
}

export function buildLettuce(S, site, k, rng) {
  const red = site.species === 'lettuce-red';
  const raft = site.zone === 'raft';
  const zs = raft ? rr(rng, 0.96, 1.03) : rr(rng, 0.80, 0.85);
  const leaf = S.leaf;

  // rings: outer drooping -> mid arching -> inner upright -> heart
  const rings = [
    { n: red ? 7 : 6, elev: [0.24, 0.44], len: [0.226, 0.256], wr: 0.52, cup: [0.06, 0.3], ruf: red ? [0.16, 0.25] : [0.075, 0.14], rf: [2.2, 3.3], rad: [0.034, 0.052], y: [0.034, 0.06], bend: [0.26, -0.74, 0.08], twist: [-0.3, 0.3], sweep: [-0.13, 0.13], age: 0.0, cupRib: 0.06 },
    { n: 6, elev: [0.56, 0.8], len: [0.255, 0.3], wr: 0.5, cup: [0.34, 0.62], ruf: red ? [0.11, 0.19] : [0.055, 0.105], rf: [2.5, 3.5], rad: [0.028, 0.044], y: [0.052, 0.076], bend: [0.24, -0.52, 0.04], twist: [-0.25, 0.25], sweep: [-0.1, 0.1], age: 0.35, cupRib: 0.07 },
    { n: 5, elev: [0.92, 1.1], len: [0.35, 0.415], wr: 0.42, cup: [0.55, 0.88], ruf: red ? [0.06, 0.115] : [0.03, 0.065], rf: [2.6, 3.2], rad: [0.02, 0.034], y: [0.068, 0.088], bend: [0.27, -0.36, 0.03], twist: [-0.2, 0.2], sweep: [-0.08, 0.08], age: 0.68, cupRib: 0.08 },
    { n: 4, elev: [1.16, 1.34], len: [0.265, 0.335], wr: 0.39, cup: [0.72, 1.0], ruf: [0.0, 0.045], rf: [2.0, 2.6], rad: [0.01, 0.022], y: [0.076, 0.096], bend: [0.2, -0.2, 0.0], twist: [-0.15, 0.15], sweep: [-0.05, 0.05], age: 1.0, cupRib: 0.08 },
  ];

  for (const ring of rings) {
    const off = rr(rng, 0, TAU);
    for (let i = 0; i < ring.n; i += 1) {
      const yaw = off + (i / ring.n) * TAU + rr(rng, -0.17, 0.17);
      const elev = rr(rng, ring.elev[0], ring.elev[1]) + (red ? 0.03 : 0);
      const len = rr(rng, ring.len[0], ring.len[1]) * zs;
      const width = len * rr(rng, ring.wr, ring.wr + 0.08);
      const cup = rr(rng, ring.cup[0], ring.cup[1]) * (red ? 1.08 : 1);
      const ruffle = rr(rng, ring.ruf[0], ring.ruf[1]);
      const rad = rr(rng, ring.rad[0], ring.rad[1]);
      const y0 = rr(rng, ring.y[0], ring.y[1]);
      const m = makeMat(Math.sin(yaw) * rad, y0, Math.cos(yaw) * rad, yaw, elev, rr(rng, -0.22, 0.22));
      const age = clamp(ring.age + rr(rng, -0.08, 0.08), 0, 1);
      const tone = rr(rng, 0.9, 1.08);
      addBlade(leaf, {
        len, width, segT: 9, segS: 8, tipEase: 1.5, matrix: m,
        profile: LETTUCE_PROFILE, bend: ring.bend, cup, crease: 0.1, rib: ring.cupRib,
        ruffle: ruffle * 1.25 + 0.03, ruffleFreq: rr(rng, ring.rf[0], ring.rf[1]) * 1.25, rufflePhase: rr(rng, 0, TAU),
        ruffleX: 0.52 + ruffle * 1.7, sweep: rr(rng, ring.sweep[0], ring.sweep[1]),
        twist: rr(rng, ring.twist[0], ring.twist[1]),
        color: toned(lettuceColor(red, age), tone),
      });
    }
  }

  // pale crown stalk holding the rosette together
  const ribA = red ? PAL.lrRib : PAL.lgRib;
  const grnA = red ? PAL.lrGreen : PAL.lgMid;
  addTube(S.stem, [[0, -0.006, 0], [0.002, 0.028, 0.001], [-0.001, 0.062, 0], [0, 0.086, 0]], [0.038 * zs, 0.016 * zs], (u) => mixc(mixc(ribA, grnA, 0.25 + 0.35 * u), PAL.lgMid, 0.2), { sides: 8, segs: 4 });

  S.cupCfg = { rTop: raft ? 0.104 : 0.095, rBot: raft ? 0.082 : 0.076, h: 0.074, pebbles: 6 };
}

// ===========================================================================
// BASIL — Ocimum basilicum (basil-green / basil-purple)
// Bushy clump of upright stems with opposite, slightly domed, gently serrated ovate leaves.
// ===========================================================================
const BASIL_PROFILE = (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.95) * (0.34 + 0.66 * smoothstep(0, 0.2, t));

function basilColor(purple, youth) {
  return (t, s, a) => {
    const rib = Math.exp(-(s * s) / 0.02) * (1 - 0.38 * t);
    const ph = t * 5.0 - a * 1.5;
    const sv = Math.pow(Math.abs(Math.cos(ph * Math.PI)), 8) * (1 - a * 0.5) * smoothstep(0.05, 0.22, t) * (1 - smoothstep(0.72, 0.98, t));
    let c;
    if (purple) {
      c = mixc(PAL.bPurpDark, PAL.bPurpMid, clamp(0.15 + 0.6 * t + 0.3 * a, 0, 1));
      c = mixc(c, PAL.bPurpLight, clamp((t - 0.35) * 0.9 + (a - 0.45) * 0.7, 0, 1) * 0.68);
      c = mixc(c, PAL.bPurpEdge, clamp((a - 0.62) * 2.2, 0, 1) * 0.55);
      c = mixc(c, PAL.bPurpHint, (1 - t) * (1 - a) * 0.22);
      c = mixc(c, PAL.bPurpRib, clamp(rib * 0.9 + sv * 0.44, 0, 1));
      c = mixc(c, PAL.bPurpYoung, youth * 0.38);
    } else {
      c = mixc(PAL.bGreenDark, PAL.bGreenMid, clamp(0.2 + 0.6 * t + 0.22 * a, 0, 1));
      c = mixc(c, PAL.bGreenLight, clamp((t - 0.3) * 0.9 + (a - 0.45) * 0.6, 0, 1) * 0.62);
      c = mixc(c, PAL.bGreenEdge, clamp((a - 0.68) * 2.4, 0, 1) * 0.5);
      c = mixc(c, PAL.bGreenRib, clamp(rib * 0.85 + sv * 0.36, 0, 1));
      c = mixc(c, PAL.bYoung, youth * 0.46);
    }
    return c;
  };
}

export function buildBasil(S, site, k, rng) {
  const purple = site.species === 'basil-purple';
  const tower = site.zone === 'tower';
  const rack = site.zone === 'rack';
  const leaf = S.leafGloss;
  const nStems = rack ? 5 : (rng() < 0.45 ? 5 : 4);
  const zs = rack ? 1.0 : tower ? rr(rng, 0.82, 0.9) : rr(rng, 0.92, 0.98);
  const baseOut = tower ? S.out : rr(rng, 0, TAU);
  const bloomA = purple ? PAL.bFlorLilac : PAL.bFlorWhite;
  const bloomB = purple ? PAL.bFlorCenter : PAL.bFlorLilac;
  const stems = [];
  for (let i = 0; i < nStems; i += 1) {
    const central = i === 0;
    const az = baseOut + (central ? rr(rng, -0.5, 0.5) : ((i - 1) / Math.max(1, nStems - 1)) * TAU + rr(rng, -0.32, 0.32));
    const r0 = central ? rr(rng, 0.004, 0.012) : rr(rng, 0.017, 0.032) * zs;
    const lean = central ? rr(rng, 0.02, 0.06) : rr(rng, 0.08, 0.2);
    const H = (central ? rr(rng, 0.41, 0.475) : rr(rng, 0.33, 0.44)) * zs;
    stems.push({ az, r0, lean, H, central, phase: rr(rng, 0, TAU), wob: rr(rng, -0.014, 0.014), pairBase: (tower ? S.out + Math.PI * 0.5 : rr(rng, 0, TAU)) + (central ? 0 : 0.45) });
  }
  for (const st of stems) {
    const dx = Math.sin(st.az); const dz = Math.cos(st.az);
    const topR = st.r0 + st.H * Math.tan(st.lean);
    const posAt = (s) => {
      const rr_ = st.r0 + (topR - st.r0) * s;
      const w = st.wob * Math.sin(s * 3.6 + st.phase) * s;
      return [dx * rr_ + Math.cos(st.az) * w, st.H * s, dz * rr_ - Math.sin(st.az) * w * 0.6];
    };
    const pts = [0, 0.28, 0.56, 0.8, 1].map(posAt);
    addTube(S.stem, pts, [0.0088 * zs, 0.0042 * zs], (u) => {
      if (purple) return mixc(PAL.bPurpStem, mixc(PAL.bPurpLight, PAL.bPurpRib, 0.22), u * 0.72 + 0.1 * Math.sin(u * 21));
      return mixc(PAL.bStem, PAL.bStemPale, u * 0.78 + 0.08 * Math.sin(u * 19));
    }, { sides: 5, segs: 7 });

    const nNodes = st.central ? 4 : 3;
    const nodeS = st.central ? [0.22, 0.42, 0.62, 0.8] : [0.26, 0.5, 0.74];
    for (let j = 0; j < nNodes; j += 1) {
      const s = nodeS[j] + rr(rng, -0.025, 0.02);
      const base = posAt(s);
      const pairDir = st.pairBase + j * (Math.PI * 0.5) + rr(rng, -0.15, 0.15);
      for (let side = 0; side < 2; side += 1) {
        let yaw = pairDir + side * Math.PI + rr(rng, -0.24, 0.24);
        let f = lerp(1.04, 0.68, s) * rr(rng, 0.86, 1.1) * (st.central ? 1.0 : 0.93);
        if (tower) {
          const inward = Math.cos(yaw - S.out);
          if (inward < 0) f *= lerp(0.62, 1, 1 + inward);
          yaw += rr(rng, -0.1, 0.1);
        }
        const L = 0.142 * f * zs;
        const width = L * rr(rng, 0.44, 0.5);
        const elev = lerp(0.3, 0.84, s) + rr(rng, -0.12, 0.14);
        const ax = base[0] + Math.sin(yaw) * 0.007; const az = base[2] + Math.cos(yaw) * 0.007;
        // nodes alternate slightly around the stem so opposite pairs are not perfectly planar
        const off = side ? 0.004 : -0.004;
        const m = makeMat(ax + Math.cos(yaw) * off, base[1] + 0.004, az - Math.sin(yaw) * off, yaw, elev, rr(rng, -0.3, 0.3));
        const serr = rr(rng, 0.035, 0.065); const sfr = rr(rng, 4.6, 6.2); const sph = rr(rng, 0, TAU);
        const profile = (t) => BASIL_PROFILE(t) * (1 + serr * Math.sin(t * sfr * TAU + sph) * smoothstep(0.06, 0.24, t));
        const youth = clamp((s - 0.6) * 2.4, 0, 1);
        addBlade(leaf, {
          len: L, width, segT: 5, segS: 6, matrix: m, profile,
          bend: [lerp(0.17, 0.08, s), lerp(-0.46, -0.2, s)], cup: rr(rng, -0.36, -0.1), crease: 0.04, rib: 0.075,
          ruffle: rr(rng, 0.02, 0.05), ruffleFreq: rr(rng, 2.6, 3.8), rufflePhase: rr(rng, 0, TAU), ruffleX: 0.5,
          sweep: rr(rng, -0.07, 0.07), twist: rr(rng, -0.22, 0.22),
          color: toned(basilColor(purple, youth), rr(rng, 0.9, 1.08)),
        });
      }
    }

    // young top cluster
    const top = posAt(1);
    const nTop = 3;
    for (let j = 0; j < nTop; j += 1) {
      let yaw = st.pairBase + 0.7 + j * 1.55 + rr(rng, -0.25, 0.25);
      let f = rr(rng, 0.34, 0.56);
      if (tower) { const inward = Math.cos(yaw - S.out); if (inward < 0) f *= lerp(0.6, 1, 1 + inward); }
      const L = 0.142 * f * zs; const width = L * rr(rng, 0.42, 0.48);
      const m = makeMat(top[0] + Math.sin(yaw) * 0.006, top[1] - 0.012 + rr(rng, -0.006, 0.006), top[2] + Math.cos(yaw) * 0.006, yaw, rr(rng, 0.95, 1.3), rr(rng, -0.25, 0.25));
      const sph = rr(rng, 0, TAU);
      addBlade(leaf, {
        len: L, width, segT: 3, segS: 5, matrix: m,
        profile: (t) => BASIL_PROFILE(t) * (1 + 0.04 * Math.sin(t * 5 * TAU + sph)),
        bend: [0.1, -0.18], cup: rr(rng, 0.1, 0.5), rib: 0.07, ruffle: 0.02, ruffleFreq: 2.5, rufflePhase: sph,
        color: toned(basilColor(purple, 1), rr(rng, 0.95, 1.1)),
      });
    }

    // tiny labiate flower whorls near the tip
    const nWhorls = 2;
    for (let w = 0; w < nWhorls; w += 1) {
      const s = 1 - (w * 0.06) / st.H;
      const p = posAt(clamp(s, 0.75, 1));
      const nB = 3;
      for (let b = 0; b < nB; b += 1) {
        const ang = (b / nB) * TAU + w * 0.9 + rr(rng, -0.2, 0.2);
        const rad = rr(rng, 0.01, 0.018) * zs;
        const bx = p[0] + Math.sin(ang) * rad; const bz = p[2] + Math.cos(ang) * rad;
        addMicroBloom(S.petal, bx, p[1] + rr(rng, -0.004, 0.006), bz, rr(rng, 0.0062, 0.0092) * zs, bloomA, bloomB, rng, [Math.sin(ang), 0.35, Math.cos(ang)]);
      }
    }
  }

  S.cupCfg = { rTop: tower ? 0.092 : 0.098, rBot: tower ? 0.074 : 0.08, h: 0.072, pebbles: 6 };
}

// ===========================================================================
// MINT — Mentha x piperita
// Spreading-upright shoots, opposite serrated ovate leaves, purple stems & veins.
// ===========================================================================
const MINT_PROFILE = (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.76)), 0.9) * (0.36 + 0.64 * smoothstep(0, 0.18, t));

function mintColor(youth) {
  return (t, s, a) => {
    let c = mixc(PAL.mDark, PAL.mMid, clamp(0.2 + 0.6 * t + 0.24 * a, 0, 1));
    c = mixc(c, PAL.mLight, clamp((t - 0.3) * 1.0 + (a - 0.5) * 0.6, 0, 1) * 0.62);
    c = mixc(c, PAL.mEdge, clamp((a - 0.7) * 2.6, 0, 1) * 0.5);
    const rib = Math.exp(-(s * s) / 0.018) * (1 - 0.34 * t);
    const ph = t * 5.4 - a * 1.6;
    const sv = Math.pow(Math.abs(Math.cos(ph * Math.PI)), 8) * (1 - a * 0.45) * smoothstep(0.05, 0.22, t) * (1 - smoothstep(0.72, 0.98, t));
    c = mixc(c, PAL.mRib, clamp(rib * 0.8, 0, 1));
    c = mixc(c, PAL.mVeinPurple, clamp(rib * 0.62 + sv * 0.5, 0, 0.88));
    c = mixc(c, PAL.mYoung, youth * 0.42);
    return c;
  };
}

export function buildMint(S, site, k, rng) {
  const tower = site.zone === 'tower';
  const rack = site.zone === 'rack';
  const leaf = S.leafGloss;
  const zs = rack ? 1.05 : tower ? rr(rng, 0.84, 0.93) : rr(rng, 0.92, 1.0);
  const nShoots = 5;
  const baseOut = tower ? S.out : rr(rng, 0, TAU);
  const Hmax = (rack ? rr(rng, 0.355, 0.395) : rr(rng, 0.33, 0.4)) * zs;
  for (let i = 0; i < nShoots; i += 1) {
    const central = i === 0;
    const az = baseOut + (central ? rr(rng, -0.4, 0.4) : ((i - 1) / (nShoots - 1)) * TAU + rr(rng, -0.3, 0.3));
    const dx = Math.sin(az); const dz = Math.cos(az);
    const sx = Math.cos(az); const sz = -Math.sin(az);
    const H = Hmax * (central ? rr(rng, 0.92, 1.0) : rr(rng, 0.55, 0.92));
    const A = (central ? rr(rng, 0.012, 0.035) : rr(rng, 0.065, 0.165)) * (tower ? 0.82 : 1) * zs;
    const r0 = central ? rr(rng, 0.004, 0.012) : rr(rng, 0.014, 0.03) * zs;
    const wob = rr(rng, -0.018, 0.018); const ph = rr(rng, 0, TAU);
    const posAt = (s) => {
      const out = r0 + A * Math.pow(s, 1.35);
      const w = wob * Math.sin(s * 4.2 + ph) * s;
      return [dx * out + sx * w, H * Math.pow(s, 0.96), dz * out + sz * w * 0.6];
    };
    const pts = [0, 0.3, 0.6, 0.84, 1].map(posAt);
    addTube(S.stem, pts, [0.0068 * zs, 0.0032 * zs], (u) => {
      let c = mixc(PAL.mStemDark, PAL.mStem, clamp(0.15 + u * 0.9, 0, 1));
      c = mixc(c, PAL.mStemNode, Math.pow(Math.abs(Math.sin(u * 12.5 + ph)), 7) * 0.45);
      return c;
    }, { sides: 5, segs: 7 });

    const nNodes = 4;
    const nodeS = [0.26, 0.46, 0.65, 0.82];
    for (let j = 0; j < nNodes; j += 1) {
      const s = nodeS[j] + rr(rng, -0.025, 0.025);
      const base = posAt(s);
      const pairDir = (tower ? S.out + Math.PI * 0.5 : ph) + j * (Math.PI * 0.5) + rr(rng, -0.16, 0.16);
      for (let side = 0; side < 2; side += 1) {
        let yaw = pairDir + side * Math.PI + rr(rng, -0.22, 0.22);
        let f = lerp(1.0, 0.66, s) * rr(rng, 0.86, 1.1) * (central ? 1.0 : 0.92);
        if (tower) { const inward = Math.cos(yaw - S.out); if (inward < 0) f *= lerp(0.6, 1, 1 + inward); }
        const L = 0.118 * f * zs;
        const width = L * rr(rng, 0.5, 0.58);
        const elev = lerp(0.1, 0.7, s) + rr(rng, -0.1, 0.14);
        const off = side ? 0.004 : -0.004;
        const ax = base[0] + Math.sin(yaw) * 0.006 + sx * off; const azz = base[2] + Math.cos(yaw) * 0.006 + sz * off;
        const m = makeMat(ax, base[1] + 0.003, azz, yaw, elev, rr(rng, -0.3, 0.3));
        const serr = rr(rng, 0.095, 0.14); const sfr = rr(rng, 5.8, 7.4); const sph = rr(rng, 0, TAU);
        const profile = (t) => MINT_PROFILE(t) * (1 + serr * Math.sin(t * sfr * TAU + sph) * smoothstep(0.07, 0.24, t));
        const youth = clamp((s - 0.62) * 2.4, 0, 1);
        addBlade(leaf, {
          len: L, width, segT: 4, segS: 6, matrix: m, profile,
          bend: [lerp(0.15, 0.08, s), lerp(-0.42, -0.22, s)], cup: rr(rng, 0.08, 0.34), crease: 0.05, rib: 0.075,
          ruffle: rr(rng, 0.025, 0.05), ruffleFreq: rr(rng, 3.0, 4.0), rufflePhase: rr(rng, 0, TAU), ruffleX: 0.45,
          sweep: rr(rng, -0.08, 0.08), twist: rr(rng, -0.26, 0.26),
          color: toned(mintColor(youth), rr(rng, 0.9, 1.08)),
        });
      }
    }

    // top tuft
    const top = posAt(0.97);
    for (let j = 0; j < 2; j += 1) {
      let yaw = (tower ? S.out + Math.PI * 0.5 : ph) + 0.5 + j * 2.4 + rr(rng, -0.25, 0.25);
      let f = rr(rng, 0.34, 0.5);
      if (tower) { const inward = Math.cos(yaw - S.out); if (inward < 0) f *= lerp(0.6, 1, 1 + inward); }
      const L = 0.118 * f * zs; const width = L * rr(rng, 0.48, 0.56);
      const sph = rr(rng, 0, TAU);
      const m = makeMat(top[0] + Math.sin(yaw) * 0.005, top[1] - 0.004 + rr(rng, -0.006, 0.006), top[2] + Math.cos(yaw) * 0.005, yaw, rr(rng, 0.85, 1.25), rr(rng, -0.25, 0.25));
      addBlade(leaf, {
        len: L, width, segT: 3, segS: 4, matrix: m,
        profile: (t) => MINT_PROFILE(t) * (1 + 0.1 * Math.sin(t * 6.4 * TAU + sph)),
        bend: [0.1, -0.2], cup: rr(rng, 0.15, 0.45), rib: 0.07, ruffle: 0.025, ruffleFreq: 3.2, rufflePhase: sph,
        color: toned(mintColor(1), rr(rng, 0.95, 1.1)),
      });
    }
    // lavender micro blooms in the upper leaf axils
    for (let w = 0; w < 2; w += 1) {
      const s = 1 - (w * 0.05) / H;
      const p = posAt(clamp(s, 0.78, 1));
      const nB = 3;
      for (let b = 0; b < nB; b += 1) {
        const ang = (b / nB) * TAU + w * 1.1 + rr(rng, -0.25, 0.25);
        const rad = rr(rng, 0.008, 0.015) * zs;
        addMicroBloom(S.petal, p[0] + Math.sin(ang) * rad, p[1] + rr(rng, -0.008, 0.002), p[2] + Math.cos(ang) * rad, rr(rng, 0.0065, 0.009) * zs, PAL.mFlor, PAL.mFlorDeep, rng, [Math.sin(ang), 0.4, Math.cos(ang)]);
      }
    }
  }

  S.cupCfg = { rTop: tower ? 0.09 : 0.095, rBot: tower ? 0.073 : 0.078, h: 0.072, pebbles: 6 };
}

// ===========================================================================
// WHEAT — Triticum aestivum
// Dense tuft of slender culms with strap leaves and golden, awned ears.
// ===========================================================================
const WHEAT_PROFILE = (t) => (0.3 + 0.7 * smoothstep(0, 0.16, t)) * Math.pow(1 - t, 0.62);

function wheatLeafColor(last) {
  return (t, s, a) => {
    let c = mixc(PAL.wBlade, PAL.wBladeMid, clamp(0.22 + 0.55 * t + 0.2 * a, 0, 1));
    c = mixc(c, PAL.wBladeLight, clamp((t - 0.35) * 1.1, 0, 1) * 0.6);
    const rib = Math.exp(-(s * s) / 0.03) * (1 - 0.4 * t);
    c = mixc(c, PAL.wBladeLight, rib * 0.42);
    const dryAmt = last ? clamp((t - 0.28) * 1.3, 0, 1) * 0.85 : clamp((t - 0.68) * 2.2, 0, 1) * 0.5;
    c = mixc(c, mixc(PAL.wBladeDry, PAL.wStemGold, 0.4), dryAmt);
    return c;
  };
}

// thin tapering awn ribbon (one quad, 2 tris; the dry-leaf material is double sided)
function addAwn(b, p0, p2, w0, w1, colA, colB) {
  let sx = p2[2] - p0[2]; let sz = -(p2[0] - p0[0]);
  const l = Math.hypot(sx, sz);
  if (l < 1e-5) { sx = 1; sz = 0; } else { sx /= l; sz /= l; }
  const base = b.n;
  const push = (p, w, c) => {
    b.pos.push(p[0] + sx * w, p[1], p[2] + sz * w, p[0] - sx * w, p[1], p[2] - sz * w);
    b.uv.push(0, 0, 0, 1);
    b.col.push(c[0], c[1], c[2], c[0], c[1], c[2]);
  };
  push(p0, w0, colA);
  push(p2, w1, colB);
  b.idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
  b.n += 4;
}

export function buildWheat(S, site, k, rng) {
  const leaf = S.leaf; const dry = S.leafDry;
  const nCulms = 30;
  const Hmax = rr(rng, 0.605, 0.635);
  const limR = 0.285;
  for (let i = 0; i < nCulms; i += 1) {
    const az = i * 2.39996 + rr(rng, -0.28, 0.28);
    const rr0 = Math.sqrt((i + 0.7) / nCulms) * 0.102;
    const outer = rr0 / 0.102;
    const dx = Math.sin(az); const dz = Math.cos(az);
    const sx = Math.cos(az); const sz = -Math.sin(az);
    const bx = dx * rr0; const bz = dz * rr0;
    const Hc = Hmax * rr(rng, 0.87, 1.0) * (1 - outer * 0.1);
    const A = outer * rr(rng, 0.045, 0.105) + rr(rng, 0.012, 0.04);
    const wob = rr(rng, -0.012, 0.012); const ph = rr(rng, 0, TAU);
    const posAt = (s) => {
      const out = rr0 + A * Math.pow(s, 1.45);
      const w = wob * Math.sin(s * 4.2 + ph) * s;
      return [dx * out + sx * w, Hc * s, dz * out + sz * w * 0.6];
    };
    const pts = [0, 0.3, 0.6, 0.86, 1].map(posAt);
    addTube(leaf, pts, [0.0045, 0.0025], (u) => mixc(mixc(PAL.wStem, PAL.wBladeMid, 0.35), PAL.wStemGold, smoothstep(0.4, 1.0, u)), { sides: 4, segs: 5 });

    // strap leaves
    const nLeaves = 2 + (rng() < 0.55 ? 1 : 0);
    const nodeS = nLeaves === 3 ? [0.24, 0.44, 0.62] : [0.27, 0.52];
    for (let li = 0; li < nLeaves; li += 1) {
      const s = nodeS[li] + rr(rng, -0.03, 0.03);
      const base = posAt(s);
      const last = li === nLeaves - 1;
      const yaw = az + (li % 2 ? 1 : -1) * rr(rng, 0.45, 1.25) + rr(rng, -0.25, 0.25) + (last ? 0.25 : 0);
      const elev = lerp(0.3, 0.6, s) + rr(rng, -0.1, 0.12);
      let L = rr(rng, 0.2, 0.29) * (li === 0 ? 1.05 : 0.9) * (1 - s * 0.22);
      const baseR = Math.hypot(base[0], base[2]);
      const reach = L * (Math.cos(elev) * 0.92 + 0.1);
      if (baseR + reach > limR) L *= Math.max(0.55, (limR - baseR) / reach);
      const width = rr(rng, 0.0085, 0.0115);
      addBlade(leaf, {
        len: L, width, segT: 4, segS: 2,
        matrix: makeMat(base[0] + Math.sin(yaw) * 0.003, base[1], base[2] + Math.cos(yaw) * 0.003, yaw, elev, rr(rng, -0.4, 0.4)),
        profile: WHEAT_PROFILE, bend: last ? [0.3, -0.36, 0.05] : [0.16, -0.56, 0.12],
        cup: 0.5, crease: 0.1, rib: 0.06, ruffle: 0.06, ruffleFreq: rr(rng, 1.9, 2.6), rufflePhase: rr(rng, 0, TAU), ruffleX: 0.35,
        twist: rr(rng, -0.55, 0.55), sweep: rr(rng, -0.06, 0.06),
        color: (t, ss, a) => { const c = wheatLeafColor(last)(t, ss, a); const tone = 0.92 + 0.12 * (li / Math.max(1, nLeaves - 1)); return [c[0] * tone, c[1] * tone, c[2] * tone]; },
      });
    }

    // ear: rachis + two rows of spikelets + awns
    const top = posAt(1);
    const prev = posAt(0.86);
    let tx = top[0] - prev[0]; let ty = top[1] - prev[1]; let tz = top[2] - prev[2];
    const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    const spikeLen = rr(rng, 0.052, 0.07);
    const rach = [0, 0.5, 1].map((u) => [top[0] + tx * spikeLen * u, top[1] + ty * spikeLen * u, top[2] + tz * spikeLen * u]);
    addTube(dry, rach, [0.0032, 0.0014], (u) => mixc(PAL.wGlume, PAL.wSpikeLight, u * 0.55), { sides: 3, segs: 3 });
    const nNodes = 5;
    for (let j = 0; j < nNodes; j += 1) {
      const f = 0.1 + (j / (nNodes - 1)) * 0.82;
      const cxp = top[0] + tx * spikeLen * f; const cyp = top[1] + ty * spikeLen * f; const czp = top[2] + tz * spikeLen * f;
      const taper = 1 - f * 0.3;
      for (let row = 0; row < 2; row += 1) {
        const sd = row ? 1 : -1;
        let gx = sx * sd * 0.86 + dx * 0.2 + tx * 0.4 + rr(rng, -0.1, 0.1);
        let gy = 0.36 + ty * 0.45 + rr(rng, -0.08, 0.08);
        let gz = sz * sd * 0.86 + dz * 0.2 + tz * 0.4 + rr(rng, -0.1, 0.1);
        const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
        const cxg = cxp + sx * sd * 0.0052 + gx * 0.009; const cyg = cyp + 0.004 + j * 0.0012 + gy * 0.009; const czg = czp + sz * sd * 0.0052 + gz * 0.009;
        const gm = aimMat(cxg, cyg, czg, gx, gy, gz, rr(rng, 0, 0.7), 1);
        const wxg = rr(rng, 0.0058, 0.0072) * taper; const hyg = rr(rng, 0.0145, 0.019) * taper; const wzg = rr(rng, 0.0046, 0.006) * taper;
        gm.multiply(new THREE.Matrix4().makeScale(wxg, hyg, wzg));
        const cBase = mixc(PAL.wSpikeDeep, PAL.wSpike, rr(rng, 0.35, 0.8));
        const cTip = mixc(PAL.wSpike, PAL.wSpikeLight, rr(rng, 0.35, 0.9));
        dry.addGeo(geoOcta(), gm, (x, y, z) => mixc(cBase, cTip, clamp((y - (cyg - hyg)) / (hyg * 2), 0, 1)));
        // awn(s)
        const tipP = [cxg + gx * hyg * 0.95, cyg + gy * hyg * 0.95, czg + gz * hyg * 0.95];
        const aLen = rr(rng, 0.034, 0.062) * (0.8 + 0.35 * taper) * (row ? 1 : 0.86);
        let ax = tx * 0.62 + gx * 0.34 + dx * 0.12; let ay = 0.82 + ty * 0.3; let az2 = tz * 0.62 + gz * 0.34 + dz * 0.12;
        const al = Math.hypot(ax, ay, az2) || 1; ax /= al; ay /= al; az2 /= al;
        const p1 = [tipP[0] + ax * aLen * 0.55, tipP[1] + ay * aLen * 0.55, tipP[2] + az2 * aLen * 0.55];
        const p2 = [p1[0] + (ax * 0.9 + dx * 0.3) * aLen * 0.45, p1[1] + (ay * 0.82 - 0.08) * aLen * 0.45, p1[2] + (az2 * 0.9 + dz * 0.3) * aLen * 0.45];
        addAwn(dry, tipP, p2, 0.0021 * taper, 0.0013 * taper, mixc(PAL.wAwn, PAL.wAwnTip, rr(rng, 0, 0.4)), PAL.wAwnTip);
      }
    }
  }

  S.cupCfg = { rTop: 0.1, rBot: 0.08, h: 0.07, pebbles: 6 };
}
