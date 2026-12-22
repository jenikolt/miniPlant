// MINIPLANT — hydroponic growing beds: tiered storage rack, DWC floating raft and NFT gutters.
// Each builder receives the shared kit (see hydroponics.js) and returns a THREE.Group.
// Layout numbers come from ../layout.js (RACK, RAFT, GUTTER, SITES).

import * as THREE from 'three';
import * as G from '../core/geometry.js';
import { RACK, RAFT, GUTTER, TOWER } from '../layout.js';

const PI = Math.PI;

// ============================================================================
// 1. RACK A1–A3 — aluminium profile stand, three white NFT trays, LED bars,
//    ribbed canopy, timer block, supply manifold and drip tray.
// ============================================================================
export function buildRack(k) {
  const { M, L } = k;
  const g = G.group(null, 'rack');
  const [xL, xR] = RACK.postX;              // -8.12, -7.06
  const zB = RACK.z1 + 0.05;                // back posts  (-4.29)
  const zF = RACK.z2 - 0.05;                // front posts (-0.13)
  const y0 = 0.075, y1 = 3.93;
  const zMid = (RACK.z1 + RACK.z2) / 2;     // -2.21
  const rackX = -7.59;
  const tierAccent = ['#9fe870', '#ffcf7a', '#ff9a5c'];
  const tierTitle = ['A1 · ЛАТУК / VEG', 'A2 · ЗЛАКИ / HERBS', 'A3 · МИКС / FLOWER'];
  const accMats = tierAccent.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.1 }));
  const bolts = [];

  // --- posts, slotted profile hints, adjustable feet -------------------------
  const slots = [];
  for (const px of [xL, xR]) {
    for (const pz of [zB, zF]) {
      G.box(g, 0.058, y1 - y0, 0.058, M.metalLight, [px, (y0 + y1) / 2, pz]);
      for (let y = 0.34; y < 3.86; y += 0.24) {
        if (px === xR) slots.push([0.006, 0.115, 0.022, px + 0.03, y, pz]);
        if (pz === zF) slots.push([0.022, 0.115, 0.006, px, y, pz + 0.03]);
      }
      G.cyl(g, 0.05, 0.055, 0.024, M.rubber, [px, 0.012, pz], { segments: 18 });
      G.cyl(g, 0.024, 0.024, 0.04, M.metalMid, [px, 0.04, pz], { segments: 10 });
      G.cyl(g, 0.036, 0.036, 0.024, M.brass, [px, 0.068, pz], { segments: 6 });
      G.rbox(g, 0.066, 0.022, 0.066, 0.008, L.matte, [px, y1 + 0.008, pz]);
    }
  }
  k.bars(g, L.matte, slots, { name: 'profile-slots' });

  // --- floor bus riser + supply manifold on the open (right) side ------------
  G.pipe(g, [
    [-6.9, 0.058, -0.42], [-6.9, 0.115, -0.385], [-6.94, 0.26, -0.335], [-6.97, 0.52, -0.3],
    [-6.972, 1.2, -0.3], [-6.972, 3.42, -0.3], [-6.985, 3.6, -0.29], [-7.05, 3.7, -0.26],
    [-7.2, 3.75, -0.21], [-7.34, 3.78, -0.17],
  ], 0.024, L.tealPipe, { segments: 96, radialSegments: 10 });
  G.cyl(g, 0.052, 0.058, 0.03, M.metalDark, [-6.9, 0.022, -0.42], { segments: 16 });
  // orange compression fittings + rail clamps along the manifold
  G.instanced(g, new THREE.CylinderGeometry(0.035, 0.035, 0.055, 14), M.plasticOrange, [
    { pos: [-6.972, 0.66, -0.3] }, { pos: [-6.972, 0.92, -0.3] }, { pos: [-6.972, 1.1, -0.3] },
    { pos: [-6.972, 2.0, -0.3] }, { pos: [-6.972, 2.18, -0.3] }, { pos: [-6.972, 3.08, -0.3] },
    { pos: [-6.972, 3.26, -0.3] },
  ], { name: 'manifold-fittings' });
  // clamps tying the manifold to the front-right post
  for (const cy of [0.5, 1.55, 2.6, 3.44]) {
    G.box(g, 0.05, 0.032, 0.24, M.metalMid, [-6.99, cy, -0.235]);
    bolts.push([-6.962, cy, -0.2, 'x'], [-6.962, cy, -0.27, 'x']);
  }

  // --- shelves --------------------------------------------------------------
  RACK.shelfY.forEach((sy) => {
    G.rbox(g, 1.02, 0.038, 4.15, 0.01, M.metalDark, [rackX, sy - 0.019, zMid]);
    G.box(g, 0.034, 0.068, 4.2, M.metalLight, [xR + 0.032, sy - 0.052, zMid]);
    G.box(g, 0.03, 0.068, 4.2, M.metalLight, [xL - 0.03, sy - 0.052, zMid]);
    for (const cz of [-4.02, -0.4]) G.box(g, 0.9, 0.05, 0.04, M.metalMid, [rackX, sy - 0.062, cz]);
    for (const pz of [zB, zF]) {
      bolts.push([xR + 0.032, sy - 0.05, pz + 0.07, 'x'], [xR + 0.032, sy - 0.05, pz - 0.07, 'x'], [xR + 0.05, sy - 0.05, pz, 'z']);
    }
  });
  // X-brace on the front end (lower bay) and a slim side brace under tier 1
  G.cyl(g, 0.013, 0.013, 1.22, M.metalMid, [rackX, 0.46, zF - 0.015], { rotZ: -1.055, segments: 10 });
  G.cyl(g, 0.013, 0.013, 1.22, M.metalMid, [rackX, 0.46, zF - 0.03], { rotZ: 1.055, segments: 10 });
  G.cyl(g, 0.013, 0.013, 3.98, M.metalMid, [-7.035, 0.475, -2.185], { rotX: -1.412, segments: 10 });
  G.cyl(g, 0.03, 0.03, 0.05, M.metalDark, [-7.035, 0.79, -4.155], { rotX: 1.412, segments: 10 });
  G.cyl(g, 0.03, 0.03, 0.05, M.metalDark, [-7.035, 0.16, -0.215], { rotX: 1.412, segments: 10 });

  // --- LED bars: under every shelf + two under the canopy --------------------
  const ledBar = (x, yTop, len, matMain, matThin) => {
    const zc = zMid;
    G.box(g, 0.115, 0.03, len, M.metalDark, [x, yTop - 0.015, zc]);
    G.box(g, 0.125, 0.024, 0.028, M.metalDark, [x, yTop - 0.016, zc - len / 2 - 0.012]);
    G.box(g, 0.125, 0.024, 0.028, M.metalDark, [x, yTop - 0.016, zc + len / 2 + 0.012]);
    G.box(g, 0.064, 0.016, len - 0.05, matMain, [x - 0.014, yTop - 0.036, zc], { cast: false, receive: false });
    G.box(g, 0.024, 0.014, len - 0.34, matThin, [x + 0.042, yTop - 0.035, zc], { cast: false, receive: false });
    G.cyl(g, 0.011, 0.011, 0.035, M.rubber, [x, yTop - 0.015, zc - len / 2 - 0.036], { rotX: PI / 2, segments: 8 });
    G.cyl(g, 0.011, 0.011, 0.035, M.rubber, [x, yTop - 0.015, zc + len / 2 + 0.036], { rotX: PI / 2, segments: 8 });
  };
  ledBar(-7.3, RACK.shelfY[0] - 0.04, 3.66, M.growCool, M.growWhite);
  ledBar(-7.3, RACK.shelfY[1] - 0.04, 3.66, M.growPink, M.growWhite);
  ledBar(-7.3, RACK.shelfY[2] - 0.04, 3.66, M.growWhite, M.growPink);
  ledBar(-7.32, RACK.canopyY, 3.66, M.growPink, M.growWhite);
  ledBar(-7.78, RACK.canopyY, 3.66, M.growWhite, M.growCool);

  // --- three NFT trays: shell, rails, dark channel, collars, drippers --------
  const trayX = -7.56;
  const tZ1 = -4.27, tZ2 = -0.105, tD = tZ2 - tZ1, tZc = (tZ1 + tZ2) / 2;
  const mx = trayX + 0.272;                 // on-tray feed manifold x
  RACK.shelfY.forEach((sy, t) => {
    const acc = tierAccent[t];
    const by = sy + 0.158;
    // moulded shell, raised side rails, cream end plates
    G.rbox(g, 0.5, 0.085, tD, 0.022, L.tray, [trayX, sy + 0.043, tZc]);
    for (const s of [-1, 1]) G.rbox(g, 0.034, 0.075, tD + 0.012, 0.012, L.tray, [trayX + s * 0.233, sy + 0.1, tZc]);
    for (const ez of [tZ1 - 0.004, tZ2 + 0.004]) G.rbox(g, 0.512, 0.082, 0.034, 0.012, L.cream, [trayX, sy + 0.1, ez]);
    G.box(g, 0.432, 0.014, tD - 0.06, L.channel, [trayX, sy + 0.095, tZc], { cast: false });
    // colour-coded stripe along the open rail (two segments around the tier label)
    G.box(g, 0.008, 0.02, 1.16, accMats[t], [trayX + 0.2525, sy + 0.104, -1.72], { cast: false });
    G.box(g, 0.008, 0.02, 0.44, accMats[t], [trayX + 0.2525, sy + 0.104, -3.98], { cast: false });
    // tier plate on the open rail + big letter on the front end plate
    k.sign(g, { title: tierTitle[t], sub: 'ЯРУС ' + (t + 1) + ' · NFT-ЛОТОК · 4 ГНЕЗДА', titleSize: 46 }, 0.66, 0.094, [trayX + 0.2525, sy + 0.104, -3.15], [0, PI / 2, 0], { bg: '#f1eadc', fg: '#211d18', muted: '#6f6557', accent: acc, w: 960, h: 134, glow: 0.2 });
    k.sign(g, { title: 'A' + (t + 1), titleSize: 80 }, 0.15, 0.062, [trayX, sy + 0.1, tZ2 + 0.026], [0, 0, 0], { bg: '#1e2524', fg: '#f3ede0', accent: acc, border: false, w: 240, h: 100, glow: 0.35 });
    // on-tray teal feed manifold with tee nubs and clamps
    G.pipe(g, [[mx, by, -3.99], [mx, by + 0.02, -3.88], [mx, by + 0.02, -3.45], [mx, by, -3.25], [mx, by, -0.25], [mx, by + 0.012, -0.16], [mx - 0.012, by, -0.112]], 0.0105, L.tealPipe, { segments: 44, radialSegments: 6 });
    k.bars(g, L.matte, [-3.86, -2.86, -1.86, -0.86, -0.36].map((cz) => [0.05, 0.018, 0.022, mx - 0.017, by - 0.012, cz]));
    RACK.siteZ.forEach((sz, c) => {
      // dark socket, cream collar, root plug, orange clip nubs
      G.cyl(g, 0.098, 0.102, 0.058, L.tray, [trayX, sy + 0.132, sz], { segments: 22 });
      G.torus(g, 0.086, 0.014, L.cream, [trayX, sy + 0.163, sz], { rotX: PI / 2, radialSeg: 8, tubularSeg: 24 });
      G.cyl(g, 0.076, 0.076, 0.012, L.socket, [trayX, sy + 0.113, sz], { segments: 20, cast: false });
      G.cyl(g, 0.062, 0.062, 0.01, L.plug, [trayX, sy + 0.119, sz], { segments: 16, cast: false });
      for (const a of [0.5, 2.6, 4.7]) G.box(g, 0.03, 0.022, 0.018, M.plasticOrange, [trayX + Math.sin(a) * 0.098, sy + 0.152, sz + Math.cos(a) * 0.098], { rotY: a });
      // micro drip line into the collar + orange dripper
      G.pipe(g, [[mx, by, sz - 0.052], [mx - 0.045, by + 0.02, sz - 0.04], [-7.4, sy + 0.178, sz - 0.022], [-7.458, by, sz - 0.008]], 0.0085, L.tealPipe, { segments: 12, radialSegments: 6, cast: false });
      G.cyl(g, 0.015, 0.015, 0.036, M.plasticOrange, [-7.462, sy + 0.152, sz], { segments: 10 });
      G.cyl(g, 0.007, 0.009, 0.018, L.matte, [-7.462, sy + 0.127, sz], { segments: 8, cast: false });
      // flat id sticker on the deck (front-most socket label sits behind its collar)
      const lz = c === 3 ? sz - 0.098 : sz + 0.094;
      k.sign(g, { title: 'A' + (t + 1) + '·0' + (c + 1), titleSize: 60 }, 0.1, 0.034, [-7.398, sy + 0.1035, lz], [-PI / 2, 0, c === 3 ? PI : 0], { bg: '#f2ecdf', fg: '#231f1a', accent: acc, border: true, w: 300, h: 100, glow: 0.24 });
    });
    k.rods(g, M.plasticOrange, RACK.siteZ.map((sz) => [0.0145, 0.036, mx, by, sz - 0.052, PI / 2, 0, 0]));
    // branch from the side manifold into the tray manifold
    G.pipe(g, [[-6.972, by - 0.012, -0.3], [-6.99, by + 0.02, -0.265], [-7.05, by + 0.026, -0.22], [-7.13, by + 0.012, -0.18], [-7.22, by, -0.14], [-7.286, by, -0.112]], 0.0105, L.tealPipe, { segments: 22, radialSegments: 6 });
    G.cyl(g, 0.017, 0.017, 0.04, M.plasticOrange, [-7.125, by + 0.012, -0.182], { rotZ: PI / 2 - 0.45, segments: 10 });
    G.cyl(g, 0.036, 0.036, 0.05, M.plasticOrange, [-6.972, by, -0.3], { segments: 14 });
  });

  // --- canopy: reflector housing, top cover, cooling ribs, skirts -------------
  const canY = RACK.canopyY;
  G.rbox(g, 1.12, 0.066, 4.24, 0.018, M.metalDark, [rackX, canY + 0.033, zMid]);
  G.rbox(g, 1.0, 0.026, 4.08, 0.012, L.graphite, [rackX, canY + 0.083, zMid]);
  const fins = [];
  for (let i = 0; i < 17; i += 1) fins.push([0.9, 0.05, 0.03, rackX, canY + 0.12, -4.08 + i * 0.234]);
  k.bars(g, M.metalLight, fins, { name: 'canopy-fins' });
  k.bars(g, M.metalLight, [
    [0.03, 0.078, 4.25, -7.03, canY + 0.035, zMid], [0.03, 0.078, 4.25, -8.135, canY + 0.035, zMid],
    [1.12, 0.078, 0.03, rackX, canY + 0.035, -4.3], [1.12, 0.078, 0.03, rackX, canY + 0.035, -0.105],
  ]);
  k.sign(g, { title: 'MINIPLANT · ФИТОКОНТУР A1–A3', sub: 'SPECTRUM BUS · 450–660 nm · 4 CH', titleSize: 50 }, 0.96, 0.064, [rackX, canY + 0.036, -0.088], [0, 0, 0], { bg: '#1d2423', fg: '#f1eadc', muted: '#b7ad9b', accent: '#ffb45e', w: 960, h: 124, glow: 0.3 });
  // LED driver junction hidden at the front-right canopy corner
  G.rbox(g, 0.11, 0.09, 0.1, 0.02, L.graphiteMid, [-7.36, 3.76, -0.165]);
  k.dots(g, M.ledAmber, [[-7.34, 3.76, -0.112, 0.8]]);
  k.sign(g, { title: 'LED-ДРАЙВЕР · 48V', titleSize: 52 }, 0.1, 0.026, [-7.4, 3.76, -0.113], [0, 0, 0], { bg: '#262d2c', fg: '#e7dfd0', accent: '#262d2c', border: false, w: 420, h: 80, glow: 0.3 });

  // --- timer block on the front-right post (between tiers A2 and A3) ---------
  const timer = G.group(g, 'rack-timer', [-7.1, 2.5, -0.15]);
  G.rbox(timer, 0.235, 0.36, 0.066, 0.022, L.graphiteMid, [0, 0, 0]);
  k.bars(timer, M.metalLight, [[0.258, 0.022, 0.078, 0, 0.18, -0.004], [0.258, 0.022, 0.078, 0, -0.18, -0.004]]);
  G.rbox(timer, 0.212, 0.332, 0.012, 0.01, L.matte, [0, 0, 0.032]);
  G.rbox(timer, 0.178, 0.076, 0.012, 0.008, L.lidDark, [0, 0.098, 0.038]);
  k.sign(timer, { title: '06:40', titleSize: 92 }, 0.152, 0.05, [0, 0.098, 0.0452], [0, 0, 0], { bg: '#0b2a23', fg: '#b9f8d8', accent: '#0b2a23', border: false, w: 420, h: 140, glow: 1.15 });
  k.sign(timer, { title: 'ТАЙМЕР · ЦИКЛ 18/6', titleSize: 48 }, 0.19, 0.03, [0, 0.04, 0.0392], [0, 0, 0], { bg: '#232b2a', fg: '#e2dbcd', accent: '#232b2a', border: false, w: 640, h: 100, glow: 0.28 });
  const tLeds = [
    k.led(timer, k.ledMat('ledGreen'), [-0.064, -0.008, 0.04], 0.9),
    k.led(timer, k.ledMat('ledAmber'), [-0.02, -0.008, 0.04], 0.9),
    k.led(timer, k.ledMat('ledCyan'), [0.024, -0.008, 0.04], 0.9),
    k.led(timer, k.ledMat('ledRed'), [0.068, -0.008, 0.04], 0.9),
  ];
  tLeds.forEach((m) => { m.userData.dynamic = true; });
  k.bars(timer, M.plasticOrange, [[0.04, 0.022, 0.014, 0.06, -0.052, 0.04]]);
  k.bars(timer, M.metalMid, [[0.04, 0.022, 0.014, 0.014, -0.052, 0.04], [0.04, 0.022, 0.014, -0.032, -0.052, 0.04], [0.04, 0.022, 0.014, -0.078, -0.052, 0.04]]);
  k.bars(timer, L.matte, [[0.16, 0.008, 0.006, 0, -0.1, 0.039], [0.16, 0.008, 0.006, 0, -0.115, 0.039], [0.1, 0.008, 0.006, 0.03, -0.13, 0.039]]);
  k.sign(timer, { title: 'MP · ИРРИГАЦИЯ', titleSize: 54 }, 0.12, 0.022, [-0.035, -0.145, 0.0392], [0, 0, 0], { bg: '#232b2a', fg: '#ffcf9b', accent: '#232b2a', border: false, w: 420, h: 80, glow: 0.3 });
  G.cyl(timer, 0.02, 0.02, 0.04, M.rubber, [-0.06, -0.19, 0], { segments: 10 });
  G.pipe(g, [[-7.16, 2.3, -0.155], [-7.17, 2.19, -0.2], [-7.11, 2.07, -0.262], [-7.02, 2.02, -0.29], [-6.974, 2.0, -0.3]], 0.011, L.wire, { segments: 20, radialSegments: 6 });

  // --- bottom drip tray with shallow puddle + floor markings ------------------
  G.rbox(g, 0.98, 0.05, 4.02, 0.02, M.metalDark, [rackX, 0.045, zMid]);
  k.bars(g, M.metalMid, [
    [0.04, 0.034, 4.02, rackX - 0.48, 0.083, zMid], [0.04, 0.034, 4.02, rackX + 0.48, 0.083, zMid],
    [0.98, 0.034, 0.04, rackX, 0.083, -4.22], [0.98, 0.034, 0.04, rackX, 0.083, -0.2],
  ]);
  const puddle = G.plane(g, 0.86, 3.86, M.water, [rackX, 0.076, zMid], { rot: [-PI / 2, 0, 0], cast: false, receive: false });
  // drain stub at the tray corner
  G.pipe(g, [[-7.11, 0.08, -0.3], [-7.03, 0.07, -0.34], [-6.985, 0.075, -0.42]], 0.016, L.darkPipe, { segments: 10, radialSegments: 6 });
  void puddle;
  k.bars(g, accMats[1], [[0.03, 0.006, 0.9, -7.1, 0.094, -1.8]]);
  k.arrow(g, -6.72, -3.4, -PI / 2, 1, 0.0075);
  k.arrow(g, -6.72, -2.2, -PI / 2, 1, 0.0075);
  k.arrow(g, -6.72, -1.0, -PI / 2, 1, 0.0075);
  G.plane(g, 3.6, 0.075, L.hazard, [-6.8, 0.0055, -2.21], { rot: [-PI / 2, 0, PI / 2], cast: false, receive: true });
  G.contactShadow(g, 1.75, 4.75, [rackX, 0, zMid], 0.52);

  // --- bolts + animation ------------------------------------------------------
  k.bolts(g, bolts, M.metalLight);

  k.updates.push((dt, time) => {
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.1);
    const cyc = (time * 0.55) % 1;
    tLeds[0].material.emissiveIntensity = 2.3 + pulse * 0.35;
    tLeds[1].material.emissiveIntensity = cyc < 0.55 ? 0.12 + 2.5 * Math.pow(Math.sin(PI * cyc / 0.55), 0.5) : 0.12;
    tLeds[2].material.emissiveIntensity = 1.2 + 1.3 * (0.5 + 0.5 * Math.sin(time * 1.3 + 1.1));
    tLeds[3].material.emissiveIntensity = 0.25 + 2.2 * (Math.sin(time * 0.7) > 0.86 ? 1 : 0);
  });

  return g;
}

// ============================================================================
// 2. DWC-01 — deep-water-culture raft: insulated tank, glowing water, floating
//    foam boards with ten net pots, airstones + bubble columns, sight glass.
// ============================================================================
export function buildRaft(k) {
  const { M, L } = k;
  const g = G.group(null, 'dwc-raft');
  const x1 = -3.76, x2 = 0.88, z1 = 1.27, z2 = 3.5;
  const tx = (x1 + x2) / 2, tz = (z1 + z2) / 2, w = x2 - x1, d = z2 - z1;
  const waterY = RAFT.waterY;
  const bolts = [];

  // --- skid, feet, lower shell, walls, rim, liners ----------------------------
  for (const sz of [1.62, 3.15]) {
    G.box(g, 4.04, 0.09, 0.09, M.metalDark, [tx - 0.02, 0.1, sz]);
    for (const fx of [-3.3, -1.44, 0.42]) {
      G.cyl(g, 0.07, 0.078, 0.03, M.rubber, [fx, 0.017, sz], { segments: 16 });
      G.cyl(g, 0.03, 0.03, 0.06, M.metalMid, [fx, 0.05, sz], { segments: 10 });
    }
  }
  for (const cx of [-3.3, -1.44, 0.42]) G.box(g, 0.07, 0.07, 1.66, M.metalMid, [cx, 0.105, tz]);
  G.rbox(g, w, 0.4, d, 0.075, L.white, [tx, 0.345, tz]);
  for (const sz of [z1 + 0.065, z2 - 0.065]) G.rbox(g, w, 0.215, 0.13, 0.03, L.white, [tx, 0.6525, sz]);
  for (const sx of [x1 + 0.065, x2 - 0.065]) G.rbox(g, 0.13, 0.215, d - 0.26, 0.03, L.white, [sx, 0.6525, tz]);
  // metal base band + orange belt around the shell
  k.bars(g, M.metalDark, [
    [w + 0.02, 0.06, 0.018, tx, 0.2, z2 + 0.008], [w + 0.02, 0.06, 0.018, tx, 0.2, z1 - 0.008],
    [0.018, 0.06, d + 0.02, x1 - 0.008, 0.2, tz], [0.018, 0.06, d + 0.02, x2 + 0.008, 0.2, tz],
  ]);
  k.bars(g, M.plasticOrange, [
    [w + 0.03, 0.042, 0.02, tx, 0.262, z2 + 0.006], [w + 0.03, 0.042, 0.02, tx, 0.262, z1 - 0.006],
    [0.02, 0.042, d + 0.03, x1 - 0.006, 0.262, tz], [0.02, 0.042, d + 0.03, x2 + 0.006, 0.262, tz],
  ]);
  // rim frame (top at rimY) with brushed metal cap
  const rimH = 0.062, rimY0 = 0.755, rimT = 0.14;
  k.bars(g, L.tray, [
    [w, rimH, rimT, tx, rimY0 + rimH / 2, z1 + rimT / 2], [w, rimH, rimT, tx, rimY0 + rimH / 2, z2 - rimT / 2],
    [rimT, rimH, d - rimT * 2, x1 + rimT / 2, rimY0 + rimH / 2, tz], [rimT, rimH, d - rimT * 2, x2 - rimT / 2, rimY0 + rimH / 2, tz],
  ]);
  k.bars(g, M.metalLight, [
    [w + 0.012, 0.016, 0.07, tx, 0.825, z1 + 0.04], [w + 0.012, 0.016, 0.07, tx, 0.825, z2 - 0.04],
    [0.07, 0.016, d - 0.05, x1 + 0.04, 0.825, tz], [0.07, 0.016, d - 0.05, x2 - 0.04, 0.825, tz],
  ], { cast: true, receive: true });
  // dark liner walls + basin floor
  k.bars(g, L.matte, [
    [w - 0.26, 0.27, 0.024, tx, 0.675, z1 + 0.142], [w - 0.26, 0.27, 0.024, tx, 0.675, z2 - 0.142],
    [0.024, 0.27, d - 0.31, x1 + 0.142, 0.675, tz], [0.024, 0.27, d - 0.31, x2 - 0.142, 0.675, tz],
  ]);
  G.box(g, w - 0.32, 0.022, d - 0.32, L.channel, [tx, 0.56, tz], { cast: false });
  // corner trims + orange bumpers
  for (const cx of [x1 + 0.04, x2 - 0.04]) {
    for (const cz of [z1 + 0.04, z2 - 0.04]) {
      G.rbox(g, 0.09, 0.6, 0.09, 0.022, M.metalLight, [cx, 0.47, cz]);
      G.rbox(g, 0.118, 0.21, 0.118, 0.04, M.plasticOrange, [cx, 0.27, cz]);
      G.rbox(g, 0.1, 0.06, 0.1, 0.022, M.metalDark, [cx, 0.79, cz]);
      for (const by of [0.44, 0.56, 0.68]) bolts.push([cx + Math.sign(cx - tx) * 0.046, by, cz + Math.sign(cz - tz) * 0.046, 'x']);
    }
  }
  // stiffening ribs on the visible front / ends
  for (const rx of [-3.5, -2.45, -1.92, 0.06, 0.78]) G.rbox(g, 0.05, 0.46, 0.026, 0.012, L.white, [rx, 0.46, z2 + 0.011]);
  for (const rx of [-3.5, -2.45, -1.92, 0.06, 0.78]) G.rbox(g, 0.05, 0.46, 0.026, 0.012, L.white, [rx, 0.46, z1 - 0.011]);
  for (const rz of [1.75, 2.385, 3.02]) {
    G.rbox(g, 0.026, 0.46, 0.05, 0.012, L.white, [x2 + 0.011, 0.46, rz]);
    G.rbox(g, 0.026, 0.46, 0.05, 0.012, L.white, [x1 - 0.011, 0.46, rz]);
  }

  // --- water + inner glow floor ----------------------------------------------
  const water = G.plane(g, w - 0.32, d - 0.32, M.water, [tx, waterY, tz], { rot: [-PI / 2, 0, 0], cast: false, receive: false });
  const glowFloor = G.plane(g, w - 0.36, d - 0.36, new THREE.MeshBasicMaterial({ color: 0x0e7779, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false }), [tx, 0.585, tz], { rot: [-PI / 2, 0, 0], cast: false, receive: false });
  water.userData.dynamic = true;
  glowFloor.userData.dynamic = true;

  // --- floating raft boards + net pots ----------------------------------------
  const raftG = G.group(g, 'raft-floats');
  raftG.userData.dynamic = true;
  const boardX = -3.38, boardW = 4.06;
  const boards = [{ z: 1.88, d: 0.72, row: 0, sz: 1.76 }, { z: 2.825, d: 0.72, row: 1, sz: 3.0 }];
  const cols = [-3.2, -2.25, -1.3, -0.35, 0.6];
  const boardAccent = ['#ffb45e', '#9fe870'];
  for (const b of boards) {
    const bx = boardX + boardW / 2, by = RAFT.raftY + 0.03;
    G.rbox(raftG, boardW, 0.06, b.d, 0.035, L.tray, [bx, by, b.z]);
    // moulded grooves across the board + orange end tape
    k.bars(raftG, L.creamDeep, [-0.3, 0.3].map((dz) => [boardW - 0.2, 0.006, 0.012, bx, by + 0.031, b.z + dz]));
    k.bars(raftG, M.plasticOrange, [
      [0.03, 0.007, b.d - 0.1, boardX + 0.1, by + 0.031, b.z], [0.03, 0.007, b.d - 0.1, boardX + boardW - 0.1, by + 0.031, b.z],
    ]);
    // handle recesses + grip bars at both ends
    for (const hx of [boardX + 0.27, boardX + boardW - 0.27]) {
      G.rbox(raftG, 0.19, 0.012, 0.07, 0.015, L.socket, [hx, by + 0.031, b.z], { cast: false });
      G.rbox(raftG, 0.2, 0.024, 0.032, 0.012, L.cream, [hx, by + 0.046, b.z]);
    }
    // small plate naming the raft on the front board
    if (b.row === 1) k.sign(raftG, { title: 'RAFT-10 · ПЛАВАЮЩИЙ РАФТ', titleSize: 56 }, 0.46, 0.04, [bx - 1.15, by + 0.032, b.z + b.d / 2 - 0.075], [-PI / 2, 0, 0], { bg: '#222a29', fg: '#f1eadc', accent: '#ffcf7a', w: 720, h: 64, glow: 0.22, border: false });
    cols.forEach((cx, ci) => {
      const acc = boardAccent[b.row];
      // dark net pot with cream collar and root plug
      G.cyl(raftG, 0.128, 0.122, 0.078, L.socket, [cx, by - 0.002, b.sz], { segments: 22 });
      G.torus(raftG, 0.116, 0.017, acc === '#ffb45e' ? L.cream : L.tray, [cx, by + 0.036, b.sz], { rotX: PI / 2, radialSeg: 8, tubularSeg: 24 });
      G.cyl(raftG, 0.1, 0.1, 0.012, L.socket, [cx, by + 0.036, b.sz], { segments: 20, cast: false });
      G.cyl(raftG, 0.082, 0.082, 0.01, L.plug, [cx, by + 0.041, b.sz], { segments: 16, cast: false });
      // net-pot slots (four darker bars across the collar)
      k.bars(raftG, L.matte, [[0.03, 0.012, 0.2, cx, by + 0.04, b.sz]]);
      for (const a of [0.4, 2.5, 4.6]) G.box(raftG, 0.026, 0.02, 0.016, M.plasticOrange, [cx + Math.sin(a) * 0.128, by + 0.03, b.sz + Math.cos(a) * 0.128], { rotY: a });
      // id sticker
      const lz = ci === 4 ? b.sz - 0.155 : b.sz + 0.155;
      k.sign(raftG, { title: 'R' + (b.row + 1) + '·0' + (ci + 1), titleSize: 60 }, 0.15, 0.044, [cx + 0.02, by + 0.0325, lz], [-PI / 2, 0, 0], { bg: '#f4eee2', fg: '#231f1a', accent: acc, w: 340, h: 100, glow: 0.24 });
    });
  }

  // --- aeration: air hose on the basin floor + five airstones -----------------
  // supply riser from the floor bus over the back rim into the tank
  G.pipe(g, [
    [-3.5, 0.058, 0.88], [-3.5, 0.1, 0.955], [-3.5, 0.5, 1.015], [-3.5, 0.9, 1.04], [-3.5, 0.985, 1.15],
    [-3.5, 0.945, 1.31], [-3.5, 0.885, 1.44], [-3.5, 0.862, 1.5],
  ], 0.026, L.tealPipe, { segments: 36, radialSegments: 10 });
  G.cyl(g, 0.028, 0.034, 0.07, M.plasticOrange, [-3.5, 0.848, 1.535], { rotX: 0.5, segments: 12 });
  G.cyl(g, 0.034, 0.034, 0.032, M.plasticOrange, [-3.5, 0.9, 1.045], { rotX: 0.1, segments: 12 });
  G.cyl(g, 0.05, 0.058, 0.028, M.metalDark, [-3.5, 0.02, 0.9], { segments: 16 });
  G.cyl(g, 0.012, 0.012, 0.026, M.plasticOrange, [-3.5, 0.72, 1.03], { segments: 8 });
  // inflow valve lever on the riser
  G.box(g, 0.11, 0.026, 0.03, M.plasticOrange, [-3.55, 0.76, 1.04], { rotZ: 0.45 });
  const stones = [[-3.05, 3.31], [-1.85, 3.31], [0.18, 3.31], [-2.3, 2.355], [-0.45, 2.355]];
  for (const [sx, sz] of stones) {
    G.cyl(g, 0.036, 0.036, 0.13, L.graphiteMid, [sx, 0.292, sz], { rotZ: PI / 2, segments: 12 });
    G.cyl(g, 0.014, 0.014, 0.06, M.plasticOrange, [sx + 0.085, 0.292, sz], { rotZ: PI / 2, segments: 8 });
  }
  G.pipe(g, [
    [0.69, 0.31, 3.31], [0.4, 0.292, 3.31], [0.18, 0.292, 3.31], [-0.9, 0.292, 3.31], [-1.85, 0.292, 3.31],
    [-2.6, 0.292, 3.31], [-3.05, 0.292, 3.31], [-3.44, 0.292, 3.3], [-3.565, 0.292, 3.08], [-3.565, 0.292, 2.6],
    [-3.53, 0.292, 2.37], [-2.9, 0.292, 2.355], [-2.3, 0.292, 2.355], [-1.4, 0.292, 2.355], [-0.45, 0.292, 2.355],
    [0.3, 0.292, 2.355], [0.6, 0.292, 2.38], [0.69, 0.3, 2.58],
  ], 0.011, L.wire, { segments: 110, radialSegments: 6, cast: false });

  // --- bubble columns (instanced, loop upward, pop at the surface) ------------
  const BUB = 42;
  const bubbleMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), L.bubble, BUB);
  bubbleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bubbleMesh.frustumCulled = false;
  bubbleMesh.castShadow = false;
  bubbleMesh.receiveShadow = false;
  g.add(bubbleMesh);
  const bubbles = [];
  for (let i = 0; i < BUB; i += 1) {
    const st = stones[i % stones.length];
    const inGap = st[1] < 3;
    bubbles.push({
      x: st[0] + (Math.sin(i * 12.9) * 0.5) * (inGap ? 0.075 : 0.11),
      z: st[1] + (Math.cos(i * 7.3) * 0.5) * (inGap ? 0.045 : 0.028),
      r: 0.011 + ((i * 37) % 13) / 13 * 0.017,
      phase: ((i * 0.37) % 1),
      speed: 0.42 + ((i * 29) % 11) / 11 * 0.34,
      wob: i * 1.7,
      top: inGap ? 0.73 : 0.72,
    });
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function updateBubbles(time) {
    for (let i = 0; i < BUB; i += 1) {
      const b = bubbles[i];
      const f = (time * b.speed + b.phase) % 1;
      const y = 0.325 + f * (b.top - 0.325);
      const grow = 0.55 + 0.45 * Math.sin(PI * Math.min(1, f * 1.08));
      _p.set(b.x + Math.sin(time * 2.6 + b.wob) * 0.012 * f, y, b.z + Math.cos(time * 2.1 + b.wob) * 0.008 * f);
      _s.set(b.r * grow, b.r * grow * 0.92, b.r * grow);
      _m.compose(_p, _q, _s);
      bubbleMesh.setMatrixAt(i, _m);
    }
    bubbleMesh.instanceMatrix.needsUpdate = true;
  }

  // --- front face: sight glass, nameplate, drain valve, sensor cable ----------
  // sight glass
  const sgX = -2.95;
  G.rbox(g, 0.135, 0.5, 0.046, 0.02, L.graphiteMid, [sgX, 0.49, z2 + 0.04]);
  G.rbox(g, 0.078, 0.42, 0.034, 0.012, L.lidDark, [sgX, 0.49, z2 + 0.064]);
  const sgLiq = G.box(g, 0.054, 1, 0.016, L.liqTeal, [sgX, 0.5, z2 + 0.0815], { cast: false, receive: false });
  sgLiq.userData.dynamic = true;
  G.plane(g, 0.062, 0.4, M.glass, [sgX, 0.49, z2 + 0.092], { cast: false, receive: false });
  const ticks = [];
  for (let i = 0; i <= 10; i += 1) ticks.push([i % 2 === 0 ? 0.05 : 0.028, 0.005, 0.008, sgX + 0.045 + (i % 2 === 0 ? 0.012 : 0), 0.3 + i * 0.04, z2 + 0.069]);
  k.bars(g, L.cream, ticks);
  k.sign(g, { title: 'УРОВЕНЬ · H₂O', titleSize: 56 }, 0.2, 0.03, [sgX, 0.222, z2 + 0.024], [0, 0, 0], { bg: '#1e2524', fg: '#f1eadc', accent: '#3cc9bf', w: 520, h: 80, border: false, glow: 0.32 });
  // nameplate
  k.sign(g, { sub: 'DEEP WATER CULTURE · DWC-01', title: 'DWC-01 · ГЛУБОКАЯ ВОДА · 3900 Л', footnote: '10 ГНЁЗД · РАСТВОР A/B · ARES-04', titleSize: 50 }, 1.3, 0.238, [-0.95, 0.43, z2 + 0.03], [0, 0, 0], { bg: '#efe7d7', fg: '#1f1b16', muted: '#6f6659', accent: '#ff7a3a', w: 1200, h: 220, glow: 0.16 });
  // ribbed corner bolts for the plate
  k.dots(g, M.metalMid, [[-1.58, 0.535, z2 + 0.036, 1.1], [-0.32, 0.535, z2 + 0.036, 1.1], [-1.58, 0.325, z2 + 0.036, 1.1], [-0.32, 0.325, z2 + 0.036, 1.1]]);
  // drain valve
  const vx = 0.42, vy = 0.33;
  G.cyl(g, 0.058, 0.062, 0.03, M.metalMid, [vx, vy, z2 + 0.02], { rotX: PI / 2, segments: 18 });
  G.cyl(g, 0.042, 0.042, 0.1, M.brass, [vx, vy, z2 + 0.075], { rotX: PI / 2, segments: 16 });
  G.cyl(g, 0.05, 0.05, 0.036, M.plasticOrange, [vx, vy, z2 + 0.132], { rotX: PI / 2, segments: 16 });
  G.cyl(g, 0.034, 0.034, 0.05, M.metalMid, [vx, vy + 0.06, z2 + 0.08], { segments: 12 });
  G.rbox(g, 0.19, 0.028, 0.04, 0.012, M.plasticOrange, [vx + 0.075, vy + 0.088, z2 + 0.08], { rotZ: 0.16 });
  G.sphere(g, 0.026, M.plasticOrange, [vx + 0.17, vy + 0.102, z2 + 0.08], { widthSeg: 12, heightSeg: 10 });
  G.pipe(g, [[vx, vy, z2 + 0.15], [vx, vy - 0.028, z2 + 0.18], [vx, vy - 0.1, z2 + 0.185], [vx, vy - 0.17, z2 + 0.17]], 0.021, M.metalMid, { segments: 16, radialSegments: 8 });
  G.torus(g, 0.024, 0.007, M.plasticOrange, [vx, vy - 0.105, z2 + 0.185], { rotX: PI / 2, radialSeg: 6, tubularSeg: 16 });
  k.sign(g, { title: 'СЛИВ', sub: 'DRAIN', titleSize: 62 }, 0.17, 0.085, [0.73, 0.355, z2 + 0.026], [0, 0, 0], { bg: '#efe7d7', fg: '#1f1b16', muted: '#72685a', accent: '#ff7a3a', w: 360, h: 180, glow: 0.18 });
  // sensor puck on the right rim + cable to the floor grommet
  G.cyl(g, 0.034, 0.04, 0.045, L.graphiteMid, [0.58, 0.842, 3.43], { segments: 14 });
  k.dots(g, M.ledCyan, [[0.58, 0.868, 3.43, 0.8]]);
  G.pipe(g, [[0.6, 0.835, 3.455], [0.65, 0.8, 3.52], [0.63, 0.52, 3.575], [0.56, 0.14, 3.6], [0.2, 0.022, 3.58], [-0.6, 0.016, 3.52], [-1.6, 0.016, 3.48], [-2.4, 0.018, 3.44]], 0.012, L.wire, { segments: 36, radialSegments: 6 });
  k.sign(g, { title: 'DWC-01 · RAFT-10', titleSize: 64 }, 0.44, 0.05, [0.26, 0.789, z2 + 0.004], [0, 0, 0], { bg: '#202726', fg: '#f1eadc', accent: '#ffb45e', w: 700, h: 82, border: false, glow: 0.3 });

  // --- floor: grate strip, hazard tape, shadows --------------------------------
  k.grate(g, 4.7, 0.46, tx, 3.78, { tint: 0x9aa3a0, y: 0.0035 });
  G.plane(g, 4.94, 0.072, L.hazard, [tx, 0.0045, 4.08], { rot: [-PI / 2, 0, 0], cast: false, receive: true });
  k.arrow(g, 3.95, 3.3, 0, 1, 0.0075);
  k.arrow(g, 3.95, 2.5, 0, 1, 0.0075);
  G.contactShadow(g, 6.3, 3.25, [tx, 0, tz], 0.56);

  k.bolts(g, bolts, M.metalLight);

  // --- animation ------------------------------------------------------------
  let level = 0.36;
  k.updates.push((dt, time, state) => {
    const env = (state && state.env) || {};
    const waterPct = typeof env.water === 'number' ? env.water : 74.6;
    // shared water normal map scroll + gentle surface bob
    const nm = M.waterNormalMap;
    if (nm) { nm.offset.x = (time * 0.016) % 1; nm.offset.y = (time * 0.011) % 1; }
    water.position.y = waterY + Math.sin(time * 0.9) * 0.006 + Math.sin(time * 1.7 + 0.6) * 0.002;
    glowFloor.material.opacity = 0.24 + 0.05 * Math.sin(time * 1.1) + (state && state.pumpActive ? 0.07 : 0);
    raftG.position.y = Math.sin(time * 0.9 + 0.7) * 0.004;
    updateBubbles(time);
    // sight-glass column follows the live water reserve
    const targetH = 0.16 + 0.34 * Math.max(0, Math.min(1, (waterPct - 40) / 60));
    level += (targetH - level) * Math.min(1, dt * 1.5);
    sgLiq.scale.y = level;
    sgLiq.position.y = 0.29 + level / 2;
  });

  return g;
}

// ============================================================================
// 3. NFT-01 / NFT-02 — stepped two-tier gutter stand with warm/white grow bar
// ============================================================================
export function buildGutters(k) {
  const { M, L } = k;
  const g = G.group(null, 'nft-gutters');
  const zBack = 2.8, zMid = 3.56, zFront = 4.24;
  const px = [4.15, 7.49];
  const shelfTopU = 1.44, shelfTopL = 0.8;
  const bolts = [];

  // --- feet, posts, shelves ---------------------------------------------------
  for (const x of px) {
    for (const [pz, top] of [[zBack, 2.3], [zMid, 1.43], [zFront, 0.8]]) {
      G.box(g, 0.052, top - 0.06, 0.052, M.metalLight, [x, 0.06 + (top - 0.06) / 2, pz]);
      G.cyl(g, 0.05, 0.056, 0.024, M.rubber, [x, 0.012, pz], { segments: 16 });
      G.cyl(g, 0.024, 0.024, 0.036, M.metalMid, [x, 0.04, pz], { segments: 10 });
      G.cyl(g, 0.034, 0.034, 0.022, M.brass, [x, 0.066, pz], { segments: 6 });
      G.rbox(g, 0.06, 0.02, 0.06, 0.008, L.matte, [x, top + 0.008, pz]);
      for (let y = 0.3; y < top - 0.1; y += 0.24) {
        if (x === px[1]) G.box(g, 0.006, 0.1, 0.02, L.matte, [x + 0.027, y, pz], { cast: false });
        G.box(g, 0.02, 0.1, 0.006, L.matte, [x, y, pz + 0.027], { cast: false });
      }
    }
  }
  // top crossbar + brackets
  G.rbox(g, 3.42, 0.056, 0.052, 0.012, M.metalLight, [5.82, 2.27, zBack]);
  for (const x of px) {
    G.rbox(g, 0.1, 0.14, 0.065, 0.02, M.metalDark, [x, 2.27, zBack]);
    bolts.push([x + 0.052, 2.29, zBack, 'x'], [x + 0.052, 2.25, zBack, 'x'], [x, 2.27, zBack + 0.028, 'z']);
  }
  // upper shelf
  G.rbox(g, 3.42, 0.04, 0.78, 0.012, M.metalDark, [5.82, shelfTopU - 0.02, 3.1]);
  k.bars(g, M.metalLight, [
    [3.46, 0.058, 0.032, 5.82, shelfTopU - 0.052, 2.725], [3.46, 0.058, 0.032, 5.82, shelfTopU - 0.052, 3.478],
    [0.036, 0.058, 0.72, 4.17, shelfTopU - 0.052, 3.1], [0.036, 0.058, 0.72, 7.47, shelfTopU - 0.052, 3.1],
  ]);
  // lower shelf
  G.rbox(g, 3.42, 0.04, 0.76, 0.012, M.metalDark, [5.82, shelfTopL - 0.02, 3.93]);
  k.bars(g, M.metalLight, [
    [3.46, 0.058, 0.032, 5.82, shelfTopL - 0.052, 3.566], [3.46, 0.058, 0.032, 5.82, shelfTopL - 0.052, 4.29],
    [0.036, 0.058, 0.7, 4.17, shelfTopL - 0.052, 3.93], [0.036, 0.058, 0.7, 7.47, shelfTopL - 0.052, 3.93],
  ]);
  // side rails between mid & front posts and back & mid posts, plus diagonals
  for (const x of px) {
    G.box(g, 0.04, 0.04, 0.72, M.metalMid, [x, 0.74, 3.9]);
    G.box(g, 0.04, 0.04, 0.74, M.metalMid, [x, 1.39, 3.18]);
    G.cyl(g, 0.013, 0.013, 0.86, M.metalMid, [x, 0.41, 3.9], { rotX: -0.82, segments: 10 });
    G.cyl(g, 0.013, 0.013, 1.13, M.metalMid, [x, 0.92, 3.18], { rotX: 0.735, segments: 10 });
    for (const [by, bz] of [[0.15, 3.6], [0.66, 4.18], [0.5, 2.83], [1.3, 3.5]]) {
      G.cyl(g, 0.028, 0.028, 0.05, M.metalDark, [x, by, bz], { rotX: bz > 3.3 ? -0.82 : 0.735, segments: 10 });
    }
  }
  // back X-brace between the tall posts
  G.cyl(g, 0.011, 0.011, 3.37, M.metalMid, [5.82, 0.775, zBack - 0.04], { rotZ: -1.255, segments: 8 });
  G.cyl(g, 0.011, 0.011, 3.37, M.metalMid, [5.82, 0.775, zBack - 0.055], { rotZ: 1.255, segments: 8 });

  // --- two gutters -------------------------------------------------------------
  const gx = 5.84;
  const gutterDefs = [
    { key: 'lower', zc: GUTTER.lower.z, base: shelfTopL, title: 'NFT-01 · ЗЕМЛЯНИКА', sub: 'STRAWBERRY · EBB & FLOW · 6.0 L', acc: '#ff7a3a', id: 'N1', idAcc: '#ffcf7a' },
    { key: 'upper', zc: GUTTER.upper.z, base: shelfTopU, title: 'NFT-02 · ПЕРЕЦ / ЧИЛИ', sub: 'CHILI PEPPER · 4 ГНЕЗДА · 6.0 L', acc: '#ffb45e', id: 'N2', idAcc: '#ff7a3a' },
  ];
  for (const gd of gutterDefs) {
    const gut = G.group(g, 'gutter-' + gd.key, [gx, gd.base, gd.zc]);
    gut.rotation.z = -0.008; // slight fall toward the drain end
    G.rbox(gut, 3.12, 0.13, 0.36, 0.034, L.tray, [0, 0.065, 0]);
    for (const s of [-1, 1]) G.rbox(gut, 3.12, 0.032, 0.034, 0.012, L.tray, [0, 0.135, s * 0.163]);
    for (const e of [-1, 1]) G.rbox(gut, 0.034, 0.148, 0.38, 0.014, L.cream, [e * 1.57, 0.072, 0]);
    G.box(gut, 2.96, 0.014, 0.24, L.channel, [0, 0.125, 0]);
    // end bolts + drain collar on the right end
    for (const e of [-1, 1]) for (const bz of [-0.12, 0.12]) bolts.push([e * 1.588, 0.1, gd.zc + bz, 'x'], [e * 1.588, 0.045, gd.zc + bz, 'x']);
    G.cyl(gut, 0.03, 0.03, 0.08, M.metalMid, [1.61, 0.055, 0], { rotZ: PI / 2, segments: 12 });
    // line label on the front face
    k.sign(gut, { title: gd.title, sub: gd.sub, titleSize: 48 }, 1.06, 0.116, [0.02, 0.062, 0.1815], [0, 0, 0], { bg: '#f1eadc', fg: '#211d18', muted: '#6f6557', accent: gd.acc, w: 1000, h: 110, glow: 0.2 });
    // feed tube along the back edge feeding four drip emitters
    G.pipe(gut, [[-1.42, 0.17, -0.132], [-1.2, 0.176, -0.14], [0, 0.172, -0.14], [1.2, 0.176, -0.14], [1.46, 0.17, -0.132], [1.57, 0.168, -0.09], [1.605, 0.165, -0.02]], 0.009, L.tealPipe, { segments: 26, radialSegments: 6, cast: false });
    GUTTER.siteX.forEach((sx, i) => {
      const lx = sx - gx;
      G.cyl(gut, 0.098, 0.104, 0.056, L.tray, [lx, 0.148, 0], { segments: 22 });
      G.torus(gut, 0.086, 0.014, L.cream, [lx, 0.176, 0], { rotX: PI / 2, radialSeg: 8, tubularSeg: 22 });
      G.cyl(gut, 0.077, 0.077, 0.012, L.socket, [lx, 0.132, 0], { segments: 18, cast: false });
      G.cyl(gut, 0.062, 0.062, 0.01, L.plug, [lx, 0.138, 0], { segments: 14, cast: false });
      for (const a of [0.6, 2.7, 4.8]) G.box(gut, 0.028, 0.02, 0.016, M.plasticOrange, [lx + Math.sin(a) * 0.1, 0.162, Math.cos(a) * 0.1], { rotY: a });
      G.pipe(gut, [[lx - 0.1, 0.17, -0.132], [lx - 0.075, 0.186, -0.09], [lx - 0.03, 0.176, -0.062]], 0.008, L.tealPipe, { segments: 10, radialSegments: 6, cast: false });
      G.cyl(gut, 0.015, 0.015, 0.034, M.plasticOrange, [lx - 0.062, 0.168, -0.078], { segments: 10 });
      k.sign(gut, { title: gd.id + '·0' + (i + 1), titleSize: 60 }, 0.13, 0.038, [lx, 0.1335, 0.142], [-PI / 2, 0, 0], { bg: '#f4eee2', fg: '#231f1a', accent: gd.idAcc, w: 330, h: 96, glow: 0.24 });
    });
    k.rods(gut, M.plasticOrange, [-1.2, -0.42, 0.38, 1.18].map((lx) => [0.014, 0.034, lx, 0.17, -0.132, PI / 2, 0, 0]));
  }

  // --- warm/white LED grow bar over the upper tier ---------------------------
  const lamp = G.group(g, 'nft-grow-bar', [5.82, 2.15, 3.25]);
  lamp.rotation.x = 0.24;
  G.rbox(lamp, 3.0, 0.06, 0.24, 0.022, M.metalDark, [0, 0, 0]);
  G.rbox(lamp, 2.9, 0.03, 0.19, 0.012, M.metalBlack, [0, 0.04, 0]);
  for (let i = 0; i < 10; i += 1) G.box(lamp, 0.05, 0.03, 0.17, M.metalMid, [-1.35 + i * 0.3, 0.066, 0]);
  for (const e of [-1, 1]) G.rbox(lamp, 0.05, 0.076, 0.26, 0.018, M.metalOrange, [e * 1.52, 0, 0]);
  G.box(lamp, 2.86, 0.016, 0.085, M.growWarm, [0, -0.036, 0.05], { cast: false, receive: false });
  G.box(lamp, 2.86, 0.016, 0.075, M.growWhite, [0, -0.036, -0.05], { cast: false, receive: false });
  G.box(lamp, 0.03, 0.018, 0.2, M.growMint, [-1.44, -0.036, 0], { cast: false, receive: false });
  G.box(lamp, 0.03, 0.018, 0.2, M.growMint, [1.44, -0.036, 0], { cast: false, receive: false });
  k.sign(lamp, { title: 'GROW-05 · 3200K + 4500K', titleSize: 62 }, 0.9, 0.042, [0, 0.006, 0.122], [0, 0, 0], { bg: '#1c2221', fg: '#f1eadc', accent: '#ffb45e', w: 900, h: 64, border: false, glow: 0.3 });
  // hanger arms from the top crossbar
  for (const hx of [4.5, 7.14]) {
    G.box(g, 0.045, 0.045, 0.74, M.metalDark, [hx, 2.235, 3.04]);
    G.box(g, 0.09, 0.11, 0.05, M.metalOrange, [hx, 2.26, zBack]);
    G.cyl(g, 0.022, 0.022, 0.09, M.metalMid, [hx, 2.2, 3.3], { rotX: 0.24, segments: 10 });
    bolts.push([hx + 0.026, 2.235, zBack + 0.01, 'x'], [hx - 0.026, 2.235, zBack + 0.01, 'x']);
  }
  // driver box on the back-right post + cable from the lamp
  G.rbox(g, 0.09, 0.17, 0.075, 0.02, L.graphiteMid, [7.55, 1.56, 2.84]);
  k.dots(g, M.ledGreen, [[7.598, 1.61, 2.84, 0.85]]);
  k.dots(g, M.ledAmber, [[7.598, 1.57, 2.84, 0.85]]);
  k.dots(g, M.ledCyan, [[7.598, 1.53, 2.84, 0.85]]);
  k.sign(g, { title: 'LED · 24V', titleSize: 60 }, 0.07, 0.024, [7.552, 1.66, 2.881], [0, 0, 0], { bg: '#262d2c', fg: '#ffcf9b', accent: '#262d2c', border: false, w: 320, h: 80, glow: 0.3 });
  G.pipe(g, [[7.3, 2.17, 3.27], [7.43, 2.2, 3.2], [7.52, 2.06, 2.98], [7.56, 1.86, 2.84], [7.55, 1.68, 2.84]], 0.011, L.wire, { segments: 22, radialSegments: 6 });
  G.pipe(g, [[7.58, 1.66, 2.8], [7.62, 1.72, 2.7], [7.6, 1.95, 2.74], [7.56, 2.24, 2.78]], 0.01, L.wire, { segments: 16, radialSegments: 6 });

  // --- supply riser on the right flank, drains and return tank ----------------
  const riser = G.pipe(g, [
    [7.92, 0.058, 3.3], [7.87, 0.058, 3.4], [7.75, 0.075, 3.5], [7.63, 0.16, 3.54], [7.6, 0.42, 3.54],
    [7.6, 1.0, 3.54], [7.6, 1.56, 3.54], [7.575, 1.605, 3.42], [7.525, 1.585, 3.22], [7.44, 1.56, 3.1], [7.39, 1.552, 3.085],
  ], 0.024, L.tealPipe, { segments: 64, radialSegments: 10 });
  void riser;
  G.pipe(g, [[7.6, 0.92, 3.54], [7.6, 0.92, 3.74], [7.58, 0.93, 3.86], [7.5, 0.925, 3.93], [7.41, 0.915, 3.925]], 0.022, L.tealPipe, { segments: 24, radialSegments: 10 });
  k.rods(g, M.plasticOrange, [
    [0.036, 0.06, 7.6, 0.92, 3.54, 0, 0, 0], [0.034, 0.055, 7.6, 1.3, 3.54, 0, 0, 0],
    [0.034, 0.055, 7.6, 0.5, 3.54, 0, 0, 0], [0.03, 0.05, 7.6, 1.56, 3.54],
  ]);
  // ball valve on the riser
  G.sphere(g, 0.044, M.plasticOrange, [7.6, 1.3, 3.54], { widthSeg: 14, heightSeg: 10 });
  G.rbox(g, 0.16, 0.028, 0.032, 0.012, M.plasticOrange, [7.53, 1.33, 3.575], { rotY: 0.55 });
  // brackets holding the riser to the right posts
  for (const by of [0.55, 1.05, 1.36]) G.box(g, 0.13, 0.03, 0.03, M.metalMid, [7.55, by, 3.54]);
  // return tank under the lower shelf
  G.rbox(g, 0.5, 0.03, 0.42, 0.01, M.metalDark, [7.12, 0.018, 3.72]);
  G.rbox(g, 0.44, 0.36, 0.36, 0.05, L.tray, [7.12, 0.213, 3.72]);
  G.rbox(g, 0.46, 0.03, 0.38, 0.012, M.plasticOrange, [7.12, 0.2, 3.72]);
  G.cyl(g, 0.055, 0.06, 0.045, M.plasticOrange, [6.99, 0.415, 3.63], { segments: 16 });
  G.cyl(g, 0.032, 0.032, 0.05, M.metalMid, [7.29, 0.42, 3.63], { segments: 12 });
  k.sign(g, { title: 'БАК NFT · 18 Л', sub: 'RETURN TANK · A/B', titleSize: 56 }, 0.38, 0.11, [7.12, 0.31, 3.903], [0, 0, 0], { bg: '#efe7d7', fg: '#1f1b16', muted: '#6f6659', accent: '#ff7a3a', w: 620, h: 180, glow: 0.18 });
  // drains: upper gutter → tank, lower gutter → tank
  G.pipe(g, [
    [7.43, 1.5, 2.94], [7.52, 1.485, 2.92], [7.585, 1.38, 2.92], [7.585, 1.05, 2.94], [7.582, 0.86, 3.04],
    [7.56, 0.68, 3.3], [7.48, 0.56, 3.55], [7.36, 0.49, 3.68], [7.29, 0.475, 3.71],
  ], 0.018, L.darkPipe, { segments: 48, radialSegments: 8 });
  G.pipe(g, [[7.43, 0.86, 3.92], [7.53, 0.86, 3.92], [7.6, 0.84, 3.9], [7.615, 0.76, 3.85], [7.56, 0.64, 3.8], [7.44, 0.51, 3.76], [7.33, 0.465, 3.73]], 0.018, L.darkPipe, { segments: 28, radialSegments: 8 });
  k.rods(g, M.plasticOrange, [
    [0.03, 0.05, 7.55, 1.47, 2.92, 0, 0, PI / 2 - 0.2], [0.03, 0.05, 7.585, 1.12, 2.935, 0, 0, 0],
    [0.03, 0.05, 7.585, 0.76, 3.18, 0.8, 0, 0], [0.03, 0.05, 7.56, 0.84, 3.9, 0, 0, PI / 2],
  ]);

  // --- floor: drain grate mat, hazard tape, flow arrows, shadow ----------------
  k.grate(g, 3.46, 1.76, 5.84, 3.5, { tint: 0x9aa3a0, y: 0.0034 });
  G.plane(g, 3.52, 0.072, L.hazard, [5.84, 0.0044, 4.42], { rot: [-PI / 2, 0, 0], cast: false, receive: true });
  G.plane(g, 1.7, 0.072, L.hazard, [7.72, 0.0044, 3.52], { rot: [-PI / 2, 0, PI / 2], cast: false, receive: true });
  G.contactShadow(g, 3.9, 2.0, [5.84, 0, 3.52], 0.42);
  k.bolts(g, bolts, M.metalLight);

  return g;
}
// ============================================================================
// 4. AERO-02 — aeroponic tower: reservoir base, brushed column, four misting
//    tiers with three dark net sockets each, LED crown and a level sight tube.
// ============================================================================
export function buildTower(k) {
  const { M, L, TAU } = k;
  const g = G.group(null, 'aero-tower');
  const cx = TOWER.cx, cz = TOWER.cz;
  const colMat = new THREE.MeshStandardMaterial({ color: 0x2e6163, map: M.tex.brushedMid, metalness: 0.58, roughness: 0.38 });
  const bolts = [];

  // --- drip mat + contact shadow ---------------------------------------------
  G.cyl(g, 0.7, 0.74, 0.016, L.matte, [cx, 0.008, cz], { segments: 44 });
  G.torus(g, 0.7, 0.014, M.plasticOrange, [cx, 0.019, cz], { rotX: PI / 2, radialSeg: 8, tubularSeg: 48 });
  G.contactShadow(g, 2.05, 2.05, [cx, 0.004, cz], 0.52);

  // --- feet, skirt, reservoir drum, collar, deck ------------------------------
  for (const a of [0.55, 2.1, 3.7, 5.3]) {
    G.cyl(g, 0.062, 0.07, 0.03, M.rubber, [cx + Math.sin(a) * 0.43, 0.015, cz + Math.cos(a) * 0.43], { segments: 14 });
  }
  G.cyl(g, 0.575, 0.6, 0.055, M.metalDark, [cx, 0.052, cz], { segments: 44 });
  G.cyl(g, 0.505, 0.505, 0.3, L.white, [cx, 0.225, cz], { segments: 48 });
  G.cyl(g, 0.512, 0.512, 0.024, M.metalTeal, [cx, 0.12, cz], { segments: 48 });
  G.cyl(g, 0.53, 0.53, 0.05, M.plasticOrange, [cx, 0.392, cz], { segments: 48 });
  G.cyl(g, 0.48, 0.505, 0.04, L.tray, [cx, 0.436, cz], { segments: 48 });
  G.torus(g, 0.48, 0.017, M.metalLight, [cx, 0.456, cz], { rotX: PI / 2, radialSeg: 8, tubularSeg: 48 });
  const ribs = [];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TAU + 0.26;
    ribs.push([0.034, 0.26, 0.022, cx + Math.sin(a) * 0.508, 0.235, cz + Math.cos(a) * 0.508, 0, a, 0]);
  }
  k.bars(g, L.cream, ribs, { name: 'tower-ribs' });

  // --- nameplate (front-left) and control box (front-right) -------------------
  const aName = -0.34;
  G.rbox(g, 0.45, 0.15, 0.02, 0.012, L.graphiteMid, [cx + Math.sin(aName) * 0.512, 0.238, cz + Math.cos(aName) * 0.512], { rotY: aName });
  k.sign(g, { title: 'AERO-02 · АЭРОПОНИКА', sub: 'AEROPONICS · 12 ГНЁЗД · 24 Л', titleSize: 42 }, 0.42, 0.1, [cx + Math.sin(aName) * 0.526, 0.238, cz + Math.cos(aName) * 0.526], [0, aName, 0], { bg: '#1e2524', fg: '#f3ede0', muted: '#b9ae9b', accent: '#ffb45e', w: 900, h: 190, glow: 0.3 });
  const ctrl = G.group(g, 'tower-ctrl', [cx + Math.sin(0.56) * 0.53, 0.225, cz + Math.cos(0.56) * 0.53]);
  ctrl.rotation.y = 0.56;
  G.rbox(ctrl, 0.25, 0.215, 0.07, 0.02, L.graphiteMid, [0, 0, 0]);
  k.bars(ctrl, M.metalLight, [[0.27, 0.014, 0.08, 0, 0.104, -0.004], [0.27, 0.014, 0.08, 0, -0.104, -0.004]]);
  G.rbox(ctrl, 0.2, 0.07, 0.012, 0.008, L.lidDark, [0, 0.058, 0.035]);
  k.sign(ctrl, { title: 'EC 1.82 · pH 6.12', titleSize: 58 }, 0.18, 0.036, [0, 0.058, 0.0425], [0, 0, 0], { bg: '#0b2a23', fg: '#b9f8d8', accent: '#0b2a23', border: false, w: 720, h: 144, glow: 1.1 });
  k.sign(ctrl, { title: 'АЭРО · КОНТУР 02', titleSize: 52 }, 0.19, 0.026, [0, 0.004, 0.0385], [0, 0, 0], { bg: '#232b2a', fg: '#e2dbcd', accent: '#232b2a', border: false, w: 640, h: 90, glow: 0.3 });
  const cLeds = [
    k.led(ctrl, k.ledMat('ledGreen'), [-0.075, -0.045, 0.039], 0.9),
    k.led(ctrl, k.ledMat('ledAmber'), [-0.03, -0.045, 0.039], 0.9),
    k.led(ctrl, k.ledMat('ledCyan'), [0.015, -0.045, 0.039], 0.9),
  ];
  cLeds.forEach((m) => { m.userData.dynamic = true; });
  k.bars(ctrl, M.plasticOrange, [[0.036, 0.024, 0.016, 0.062, -0.048, 0.04]]);
  k.bars(ctrl, M.metalMid, [[0.036, 0.024, 0.016, 0.102, -0.048, 0.04]]);
  G.cyl(ctrl, 0.016, 0.016, 0.03, M.rubber, [-0.07, -0.122, 0], { segments: 8 });

  // --- central column + bands --------------------------------------------------
  G.cyl(g, 0.21, 0.222, 2.62, colMat, [cx, 1.775, cz], { segments: 36 });
  for (const by of [0.52, 1.24, 1.8, 2.36, 2.9]) {
    G.torus(g, 0.216, 0.013, M.metalTeal, [cx, by, cz], { rotX: PI / 2, radialSeg: 8, tubularSeg: 36 });
  }
  G.cyl(g, 0.238, 0.25, 0.06, M.metalDark, [cx, 0.49, cz], { segments: 36 });

  // --- four misting tiers -------------------------------------------------------
  TOWER.siteY.forEach((sy, t) => {
    const acc = t % 2 === 0 ? M.plasticOrange : M.metalTeal;
    // hub under the skirt
    G.cyl(g, 0.275, 0.25, 0.075, M.metalDark, [cx, sy - 0.205, cz], { segments: 36 });
    const hb = [];
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * TAU + t * 0.31;
      hb.push([cx + Math.sin(a) * 0.256, sy - 0.168, cz + Math.cos(a) * 0.256, 'y']);
    }
    bolts.push(...hb);
    // light cone skirt + deck plate
    G.cyl(g, 0.57, 0.49, 0.125, L.tray, [cx, sy - 0.095, cz], { segments: 48 });
    G.cyl(g, 0.572, 0.572, 0.022, L.tray, [cx, sy - 0.023, cz], { segments: 48 });
    G.torus(g, 0.552, 0.012, acc, [cx, sy - 0.04, cz], { rotX: PI / 2, radialSeg: 8, tubularSeg: 48 });
    G.torus(g, 0.497, 0.013, M.metalDark, [cx, sy - 0.156, cz], { rotX: PI / 2, radialSeg: 8, tubularSeg: 44 });
    G.torus(g, 0.36, 0.006, L.creamDeep, [cx, sy - 0.0105, cz], { rotX: PI / 2, radialSeg: 6, tubularSeg: 44 });
    // three dark net sockets at the site angles
    TOWER.angles.forEach((a, j) => {
      const sx = cx + 0.47 * Math.sin(a), sz = cz + 0.47 * Math.cos(a);
      G.cyl(g, 0.098, 0.1, 0.024, L.socket, [sx, sy - 0.006, sz], { segments: 20, cast: false });
      G.cyl(g, 0.08, 0.08, 0.012, L.plug, [sx, sy - 0.001, sz], { segments: 16, cast: false });
      G.torus(g, 0.104, 0.015, L.cream, [sx, sy - 0.007, sz], { rotX: PI / 2, radialSeg: 8, tubularSeg: 24 });
      for (const da of [0.55, 2.6, 4.7]) G.box(g, 0.028, 0.02, 0.015, M.plasticOrange, [sx + Math.sin(a + da) * 0.104, sy - 0.002, sz + Math.cos(a + da) * 0.104], { rotY: a + da });
      // deck sticker behind the socket
      k.sign(g, { title: 'T' + (t + 1) + '·' + (j + 1), titleSize: 60 }, 0.09, 0.028, [cx + 0.31 * Math.sin(a), sy - 0.0085, cz + 0.31 * Math.cos(a)], [-PI / 2, 0, a], { bg: '#f2ecdf', fg: '#231f1a', accent: t % 2 === 0 ? '#ff9a5c' : '#7fd7d2', w: 300, h: 90, glow: 0.24 });
    });
  });

  // --- feed tube along the column + clamps -------------------------------------
  G.pipe(g, [
    [cx - 0.235, 0.47, cz + 0.095], [cx - 0.255, 0.6, cz + 0.1], [cx - 0.255, 0.9, cz + 0.1], [cx - 0.255, 1.2, cz + 0.1],
    [cx - 0.255, 1.76, cz + 0.1], [cx - 0.255, 2.32, cz + 0.1], [cx - 0.255, 2.72, cz + 0.1], [cx - 0.22, 2.96, cz + 0.09],
    [cx - 0.12, 3.05, cz + 0.05], [cx - 0.02, 3.075, cz + 0.01],
  ], 0.021, L.tealPipe, { segments: 72, radialSegments: 10 });
  for (const by of [0.57, 1.13, 1.72, 2.28, 2.84]) {
    G.cyl(g, 0.03, 0.03, 0.05, M.plasticOrange, [cx - 0.255, by, cz + 0.1], { segments: 12 });
    G.box(g, 0.055, 0.022, 0.03, M.metalMid, [cx - 0.232, by, cz + 0.092]);
    G.sphere(g, 0.019, M.metalMid, [cx - 0.252, by, cz + 0.1], { widthSeg: 10, heightSeg: 8 });
  }

  // --- base level sight tube (front-left) ---------------------------------------
  const la = -0.84, lr = 0.257;
  const lx = cx + lr * Math.sin(la), lz = cz + lr * Math.cos(la);
  G.cyl(g, 0.028, 0.028, 0.2, M.glassThick, [lx, 0.566, lz], { segments: 18, openEnded: true });
  const lvlLiq = G.cyl(g, 0.02, 0.02, 1, L.liqTeal, [lx, 0.56, lz], { segments: 14, cast: false });
  lvlLiq.userData.dynamic = true;
  G.cyl(g, 0.036, 0.036, 0.034, M.plasticOrange, [lx, 0.45, lz], { segments: 14 });
  G.cyl(g, 0.036, 0.036, 0.034, M.plasticOrange, [lx, 0.68, lz], { segments: 14 });
  G.box(g, 0.09, 0.022, 0.03, M.metalMid, [cx + 0.235 * Math.sin(la), 0.49, cz + 0.235 * Math.cos(la)], { rotY: la });
  G.box(g, 0.09, 0.022, 0.03, M.metalMid, [cx + 0.235 * Math.sin(la), 0.64, cz + 0.235 * Math.cos(la)], { rotY: la });
  const lTicks = [];
  for (let i = 0; i < 5; i += 1) {
    const ta = la + 0.34, tr = 0.33;
    lTicks.push([i === 0 || i === 4 ? 0.05 : 0.032, 0.006, 0.007, cx + tr * Math.sin(ta), 0.49 + i * 0.042, cz + tr * Math.cos(ta), 0, ta, 0]);
  }
  k.bars(g, L.cream, lTicks, { cast: false });

  // --- LED crown: outer mint ring, white inner ring, hub, cowl, finial ----------
  G.cyl(g, 0.3, 0.3, 0.04, M.metalDark, [cx, 3.05, cz], { segments: 36 });
  G.torus(g, 0.41, 0.021, M.growMint, [cx, 3.035, cz], { rotX: PI / 2, radialSeg: 10, tubularSeg: 48, cast: false, receive: false });
  G.torus(g, 0.28, 0.018, M.growWhite, [cx, 3.082, cz], { rotX: PI / 2, radialSeg: 10, tubularSeg: 40, cast: false, receive: false });
  const arms = [];
  for (const a of [0.65, 2.2, 3.8, 5.35]) arms.push([0.16, 0.018, 0.026, cx + Math.sin(a) * 0.33, 3.05, cz + Math.cos(a) * 0.33, 0, a, 0]);
  k.bars(g, M.metalDark, arms);
  G.torus(g, 0.216, 0.018, M.plasticOrange, [cx, 3.085, cz], { rotX: PI / 2, radialSeg: 8, tubularSeg: 36 });
  G.cyl(g, 0.07, 0.31, 0.11, L.graphiteMid, [cx, 3.145, cz], { segments: 36 });
  G.torus(g, 0.31, 0.014, M.metalLight, [cx, 3.092, cz], { rotX: PI / 2, radialSeg: 8, tubularSeg: 36 });
  const vents = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU + 0.25;
    vents.push([0.085, 0.016, 0.012, cx + Math.sin(a) * 0.196, 3.14, cz + Math.cos(a) * 0.196, 0, a, 0]);
  }
  k.bars(g, L.matte, vents);
  G.cyl(g, 0.055, 0.078, 0.036, M.plasticOrange, [cx, 3.21, cz], { segments: 20 });
  G.sphere(g, 0.036, M.plasticOrange, [cx, 3.245, cz], { widthSeg: 14, heightSeg: 10 });
  k.dots(g, M.ledMint, [[cx, 3.274, cz, 1.3]]);

  // --- bolts on hubs + drum nameplate corners -----------------------------------
  k.bolts(g, bolts, M.metalLight);
  k.dots(g, M.metalMid, [
    [cx + Math.sin(aName - 0.17) * 0.523, 0.3, cz + Math.cos(aName - 0.17) * 0.523, 1.0],
    [cx + Math.sin(aName + 0.17) * 0.523, 0.3, cz + Math.cos(aName + 0.17) * 0.523, 1.0],
    [cx + Math.sin(aName - 0.17) * 0.523, 0.176, cz + Math.cos(aName - 0.17) * 0.523, 1.0],
    [cx + Math.sin(aName + 0.17) * 0.523, 0.176, cz + Math.cos(aName + 0.17) * 0.523, 1.0],
  ]);

  // --- animation: level tube, status LEDs --------------------------------------
  let lvlH = 0.14;
  k.updates.push((dt, time, st) => {
    const env = (st && st.env) || {};
    const frac = Math.max(0, Math.min(1, ((typeof env.water === 'number' ? env.water : 74.6) - 40) / 60));
    lvlH += ((0.07 + 0.1 * frac) - lvlH) * Math.min(1, dt * 1.8);
    lvlLiq.scale.y = lvlH;
    lvlLiq.position.y = 0.48 + lvlH / 2;
    const run = !!(st && st.pumpActive);
    cLeds[0].material.emissiveIntensity = 2.0 + 0.4 * Math.sin(time * 1.7);
    cLeds[1].material.emissiveIntensity = run ? 0.3 + 2.5 * (0.5 + 0.5 * Math.sin(time * 2.6)) : 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(time * 0.9));
    cLeds[2].material.emissiveIntensity = 1.0 + 1.3 * (0.5 + 0.5 * Math.sin(time * 1.4 + 1.0));
  });

  return g;
}
