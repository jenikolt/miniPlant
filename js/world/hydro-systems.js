// MINIPLANT — hydroponic systems: tomato trellis planter, agronomist console (three live
// monitors, keyboard, control pad, terminal), nutrient reservoirs, pump station, dosing
// pump and the floor pipe network that feeds every bed. Builders take the shared kit
// from hydroponics.js and return THREE.Group / { group, pumpGroup }.

import * as THREE from 'three';
import * as G from '../core/geometry.js';
import { createScreen } from '../core/textures.js';
import { TOMATO, CONSOLE, RESERVOIR } from '../layout.js';

const PI = Math.PI;

// ============================================================================
// 1. TOMATO TRELLIS — trough planter, posts, wires, twine strings, ID tags
// ============================================================================
export function buildTrellis(k) {
  const { M, L } = k;
  const g = G.group(null, 'tomato-trellis');
  const x1 = 3.24, x2 = 5.86, z1 = -4.12, z2 = -3.08;
  const tx = (x1 + x2) / 2, tz = (z1 + z2) / 2, w = x2 - x1, d = z2 - z1;
  const siteX = TOMATO.siteX, siteZ = TOMATO.siteZ;
  const zPost = -3.88, postX = [3.3, 5.8];
  const bolts = [];

  // --- skids, feet, trough body, metal band, orange belt ----------------------
  for (const sz of [-3.95, -3.25]) {
    G.box(g, 2.5, 0.07, 0.075, M.metalDark, [tx, 0.045, sz]);
    for (const fx of [3.42, 4.55, 5.68]) G.cyl(g, 0.055, 0.06, 0.026, M.rubber, [fx, 0.013, sz], { segments: 14 });
  }
  G.rbox(g, w, 0.54, d, 0.07, L.white, [tx, 0.35, tz]);
  k.bars(g, M.metalDark, [
    [w + 0.022, 0.055, 0.016, tx, 0.118, z2 + 0.007], [w + 0.022, 0.055, 0.016, tx, 0.118, z1 - 0.007],
    [0.016, 0.055, d + 0.022, x1 - 0.007, 0.118, tz], [0.016, 0.055, d + 0.022, x2 + 0.007, 0.118, tz],
  ]);
  k.bars(g, M.plasticOrange, [
    [w + 0.03, 0.03, 0.016, tx, 0.567, z2 + 0.006], [w + 0.03, 0.03, 0.016, tx, 0.567, z1 - 0.006],
    [0.016, 0.03, d + 0.03, x1 - 0.006, 0.567, tz], [0.016, 0.03, d + 0.03, x2 + 0.006, 0.567, tz],
  ]);
  // vertical ribs on the front face
  for (const rx of [3.48, 3.86, 5.24, 5.62]) G.rbox(g, 0.048, 0.37, 0.026, 0.012, L.white, [rx, 0.36, z2 + 0.011]);
  for (const rx of [3.5, 4.15, 4.95, 5.6]) G.rbox(g, 0.048, 0.37, 0.026, 0.012, L.white, [rx, 0.36, z1 - 0.011]);

  // --- rim frame + brushed caps ------------------------------------------------
  const rimT = 0.13, rimY0 = 0.62, rimH = 0.1;
  k.bars(g, L.tray, [
    [w, rimH, rimT, tx, rimY0 + rimH / 2, z1 + rimT / 2], [w, rimH, rimT, tx, rimY0 + rimH / 2, z2 - rimT / 2],
    [rimT, rimH, d - rimT * 2, x1 + rimT / 2, rimY0 + rimH / 2, tz], [rimT, rimH, d - rimT * 2, x2 - rimT / 2, rimY0 + rimH / 2, tz],
  ]);
  k.bars(g, M.metalLight, [
    [w + 0.012, 0.016, 0.068, tx, 0.726, z1 + 0.038], [w + 0.012, 0.016, 0.068, tx, 0.726, z2 - 0.038],
    [0.068, 0.016, d - 0.05, x1 + 0.038, 0.726, tz], [0.068, 0.016, d - 0.05, x2 - 0.038, 0.726, tz],
  ], { cast: true, receive: true });

  // --- dark segmented lid, handles, net sockets ---------------------------------
  G.rbox(g, 2.34, 0.03, 0.74, 0.02, L.lidDark, [tx, 0.705, -3.6]);
  k.bars(g, L.socket, [0.014, 0.006, 0.72, 4.115, 0.7205, -3.6], [0.014, 0.006, 0.72, 4.985, 0.7205, -3.6]);
  for (const hx of [3.92, 5.18]) {
    G.rbox(g, 0.2, 0.01, 0.055, 0.012, L.socket, [hx, 0.7225, -3.932]);
    G.rbox(g, 0.21, 0.024, 0.03, 0.012, L.cream, [hx, 0.736, -3.932]);
  }
  for (const hx of [3.74, 4.55, 5.36]) G.rbox(g, 0.12, 0.03, 0.045, 0.012, M.metalDark, [hx, 0.712, z1 + 0.035]);
  siteX.forEach((sx, i) => {
    G.cyl(g, 0.155, 0.148, 0.078, L.socket, [sx, 0.725, siteZ], { segments: 26 });
    G.torus(g, 0.14, 0.02, L.cream, [sx, 0.752, siteZ], { rotX: PI / 2, radialSeg: 8, tubularSeg: 28 });
    G.cyl(g, 0.118, 0.118, 0.012, L.socket, [sx, 0.752, siteZ], { segments: 22, cast: false });
    G.cyl(g, 0.095, 0.095, 0.012, L.plug, [sx, 0.757, siteZ], { segments: 18, cast: false });
    for (const a of [0.45, 2.55, 4.6]) G.box(g, 0.03, 0.022, 0.016, M.plasticOrange, [sx + Math.sin(a) * 0.163, 0.742, siteZ + Math.cos(a) * 0.163], { rotY: a });
    k.sign(g, { title: 'T-0' + (i + 1), titleSize: 62 }, 0.13, 0.036, [sx + 0.215, 0.7225, -3.4], [-PI / 2, 0, 0], { bg: '#f3ecdf', fg: '#231f1a', accent: '#ff7a3a', w: 320, h: 90, glow: 0.24 });
  });

  // --- planter nameplate + drip tube ---------------------------------------------
  k.sign(g, { sub: 'ШПАЛЕРА · ЧЕРРИ / CHERRY · 3 КУСТА', title: 'TOMATO TRELLIS · 3', footnote: 'ARES-04 · КАПЕЛЬНЫЙ ПОЛИВ · 45 Л', titleSize: 52 }, 0.98, 0.2, [tx, 0.43, z2 + 0.006], [0, 0, 0], { bg: '#efe7d7', fg: '#1f1b16', muted: '#6f6659', accent: '#ff7a3a', w: 1000, h: 204, glow: 0.16 });
  k.dots(g, M.metalMid, [[4.08, 0.512, z2 + 0.012, 1.0], [5.02, 0.512, z2 + 0.012, 1.0], [4.08, 0.348, z2 + 0.012, 1.0], [5.02, 0.348, z2 + 0.012, 1.0]]);
  G.pipe(g, [[3.52, 0.755, -3.93], [3.9, 0.758, -3.94], [4.55, 0.76, -3.94], [5.2, 0.758, -3.94], [5.62, 0.755, -3.93]], 0.011, L.tealPipe, { segments: 26, radialSegments: 6, cast: false });
  siteX.forEach((sx) => {
    G.pipe(g, [[sx, 0.757, -3.94], [sx, 0.778, -3.87], [sx, 0.778, -3.8], [sx, 0.758, -3.75]], 0.0085, L.tealPipe, { segments: 12, radialSegments: 6, cast: false });
    G.cyl(g, 0.016, 0.016, 0.038, M.plasticOrange, [sx, 0.757, -3.745], { segments: 10 });
    G.cyl(g, 0.007, 0.009, 0.02, L.matte, [sx, 0.732, -3.745], { segments: 8, cast: false });
  });
  // supply riser from the floor line, arcing over the left rim onto the lid
  G.pipe(g, [[3.05, 0.058, -3.86], [3.12, 0.06, -3.84], [3.18, 0.16, -3.82], [3.19, 0.5, -3.81], [3.19, 0.8, -3.82], [3.24, 0.88, -3.9], [3.33, 0.85, -3.96], [3.44, 0.79, -3.94], [3.52, 0.757, -3.93]], 0.022, L.tealPipe, { segments: 44, radialSegments: 10 });
  G.cyl(g, 0.048, 0.056, 0.028, M.metalDark, [3.05, 0.022, -3.86], { segments: 16 });
  k.rods(g, M.plasticOrange, [[0.032, 0.055, 3.19, 0.36, -3.81, 0, 0, 0], [0.032, 0.055, 3.19, 0.66, -3.81, 0, 0, 0], [0.034, 0.05, 3.52, 0.757, -3.91, PI / 2, 0, 0]]);
  G.box(g, 0.15, 0.026, 0.03, M.plasticOrange, [3.12, 0.3, -3.8], { rotZ: 0.7, rotY: 0.6 });
  // clip ties holding the riser to the trough end
  for (const cy of [0.22, 0.56]) G.box(g, 0.075, 0.026, 0.035, M.metalMid, [3.212, cy, -3.793]);

  // --- trellis frame: posts, crossbars, wires, tensioners ------------------------
  postX.forEach((px) => {
    G.cyl(g, 0.062, 0.07, 0.03, L.graphiteMid, [px, 0.735, zPost], { segments: 20 });
    G.torus(g, 0.062, 0.01, M.metalLight, [px, 0.752, zPost], { rotX: PI / 2, radialSeg: 6, tubularSeg: 20 });
    k.dots(g, M.metalMid, [[px + 0.045, 0.752, zPost + 0.03, 0.9], [px - 0.045, 0.752, zPost + 0.03, 0.9], [px + 0.045, 0.752, zPost - 0.03, 0.9], [px - 0.045, 0.752, zPost - 0.03, 0.9]]);
    G.box(g, 0.044, 3.93, 0.044, M.metalLight, [px, 0.72 + 3.93 / 2, zPost]);
    for (let y = 1.02; y < 4.52; y += 0.25) G.box(g, 0.012, 0.12, 0.02, L.matte, [px, y, zPost + 0.022], { cast: false });
    G.rbox(g, 0.056, 0.03, 0.056, 0.012, M.metalDark, [px, 4.662, zPost]);
    // base gusset
    G.box(g, 0.03, 0.2, 0.03, M.metalMid, [px, 0.84, zPost + 0.05], { rotX: -0.45 });
  });
  G.rbox(g, 2.6, 0.052, 0.046, 0.012, M.metalLight, [tx, 4.585, zPost]);
  for (const px of postX) G.rbox(g, 0.075, 0.08, 0.062, 0.018, M.plasticOrange, [px, 4.585, zPost]);
  G.rbox(g, 0.11, 0.064, 0.058, 0.014, M.metalDark, [tx, 4.585, zPost]);
  G.rbox(g, 2.56, 0.036, 0.034, 0.01, M.metalMid, [tx, 2.72, zPost]);
  for (const px of postX) G.rbox(g, 0.068, 0.06, 0.05, 0.014, M.metalDark, [px, 2.72, zPost]);
  k.sign(g, { title: 'TRELLIS-3 · ВЕРХНЯЯ ПЕРЕКЛАДИНА', titleSize: 54 }, 0.86, 0.038, [tx, 4.585, zPost + 0.0235], [0, 0, 0], { bg: '#1e2524', fg: '#f3ede0', accent: '#ffb45e', w: 900, h: 40, border: false, glow: 0.3 });
  // horizontal steel wires with orange tensioners
  const wireY = [1.42, 2.12, 3.06, 3.76];
  for (const wy of wireY) {
    G.cyl(g, 0.0055, 0.0055, 2.54, M.metalMid, [tx, wy, zPost], { rotZ: PI / 2, segments: 8 });
    for (const e of [-1, 1]) {
      G.cyl(g, 0.013, 0.013, 0.075, M.plasticOrange, [tx + e * 1.21, wy, zPost], { rotZ: PI / 2, segments: 10 });
      G.cyl(g, 0.01, 0.01, 0.045, M.metalDark, [tx + e * 1.26, wy, zPost], { rotZ: PI / 2, segments: 8 });
    }
    // turnbuckles on the middle bar
    G.torus(g, 0.021, 0.006, M.metalMid, [tx, wy, zPost], { rotY: 0, radialSeg: 6, tubularSeg: 14 });
  }
  // twine strings from every socket up to the top bar + ties to the wires
  siteX.forEach((sx, i) => {
    [-0.085, 0, 0.085].forEach((dx, j) => {
      G.cyl(g, 0.0045, 0.0045, 3.805, M.rope, [sx + dx, 2.6625, -3.769], { rotX: -0.054, segments: 6, cast: false });
      G.rbox(g, 0.034, 0.03, 0.024, 0.008, j === 1 ? M.plasticOrange : M.metalMid, [sx + dx, 0.737, -3.69]);
      G.sphere(g, 0.011, M.rope, [sx + dx, 4.565, zPost + 0.004], { widthSeg: 8, heightSeg: 6, cast: false });
    });
    G.plane(g, 0.82, 0.006, M.rope, [sx, 0.782, -3.66], { rot: [-PI / 2, 0, 0], cast: false, receive: false });
    for (const wy of wireY) {
      const zs = -3.665 - 0.205 * (wy - 0.765) / 3.795;
      G.cyl(g, 0.0035, 0.0035, Math.abs(-3.88 - zs) + 0.01, M.rope, [sx, wy, (zs - 3.88) / 2], { rotX: PI / 2, segments: 6, cast: false });
      for (const dx of [-0.085, 0.085]) {
        const z2s = -3.665 - 0.205 * (wy - 0.765) / 3.795;
        G.cyl(g, 0.003, 0.003, Math.abs(-3.88 - z2s) + 0.01, M.rope, [sx + dx, wy, (z2s - 3.88) / 2], { rotX: PI / 2, segments: 6, cast: false });
      }
    }
    // hanging tags + orange marker ribbons on the lowest wire
    k.sign(g, { title: 'T-0' + (i + 1), sub: 'ЧЕРРИ', titleSize: 74 }, 0.1, 0.06, [sx + 0.2, 1.335, zPost + 0.012], [0.07, 0, 0.04], { bg: '#f1eadc', fg: '#1f1b16', muted: '#7a6e5e', accent: '#ff7a3a', w: 300, h: 180, glow: 0.22 });
    G.box(g, 0.012, 0.055, 0.012, M.metalMid, [sx + 0.2, 1.4, zPost + 0.008]);
    G.rbox(g, 0.024, 0.13, 0.006, 0.003, M.plasticOrange, [sx - 0.19, 1.35, zPost + 0.01], { rotZ: 0.14 });
  });

  // --- floor: grate strip, hazard tape, shadow -----------------------------------
  k.grate(g, 2.72, 0.36, tx, -2.92, { tint: 0x9aa3a0, y: 0.0035 });
  G.plane(g, 2.86, 0.07, L.hazard, [tx, 0.0045, -2.78], { rot: [-PI / 2, 0, 0], cast: false, receive: true });
  G.contactShadow(g, 3.05, 1.42, [tx, 0, tz], 0.5);
  k.bolts(g, bolts, M.metalLight);
  return g;
}

// ============================================================================
// 2. AGRONOMIST CONSOLE — desk, three live monitors, keyboard, control pad, terminal
// ============================================================================
export function buildConsole(k) {
  const { M, L } = k;
  const g = G.group(null, 'console');
  const zBack = -4.92, zEdge = -4.27;
  const bolts = [];

  // --- desktop, leather inset, sloped lip --------------------------------------
  G.rbox(g, 3.5, 0.055, 0.65, 0.022, L.graphite, [0, 1.012, -4.595]);
  G.rbox(g, 2.34, 0.012, 0.45, 0.018, L.cream, [0, 1.042, -4.505]);
  k.bars(g, M.metalLight, [
    [3.44, 0.022, 0.03, 0, 1.012, -4.915], [0.03, 0.022, 0.65, -1.735, 1.012, -4.595], [0.03, 0.022, 0.65, 1.735, 1.012, -4.595],
  ]);
  G.box(g, 3.46, 0.022, 0.136, L.graphite, [0, 1.0, -4.215], { rotX: 0.629 });
  G.box(g, 3.46, 0.012, 0.02, M.plasticOrange, [0, 0.964, -4.15], { rotX: 0.629 });
  G.box(g, 3.42, 0.05, 0.022, M.metalMid, [0, 0.962, -4.285]);
  // seams + corner bolts on the desktop
  k.bars(g, L.matte, [[0.012, 0.006, 0.62, -1.18, 1.0425, -4.6], [0.012, 0.006, 0.62, 1.18, 1.0425, -4.6]]);
  bolts.push([-1.70, 1.044, -4.895, 'y'], [1.70, 1.044, -4.895, 'y'], [-0.36, 1.044, -4.895, 'y'], [0.36, 1.044, -4.895, 'y']);

  // --- understructure: apron, pedestal with drawers, PC bay, modesty panel ------
  G.rbox(g, 3.42, 0.075, 0.6, 0.014, L.matte, [0, 0.948, -4.6]);
  // pedestal
  G.rbox(g, 0.036, 0.88, 0.66, 0.012, L.graphiteMid, [-1.705, 0.535, -4.56]);
  G.rbox(g, 0.036, 0.88, 0.66, 0.012, L.graphiteMid, [-1.28, 0.535, -4.56]);
  G.rbox(g, 0.47, 0.88, 0.03, 0.012, L.matte, [-1.49, 0.535, -4.875]);
  G.rbox(g, 0.44, 0.085, 0.6, 0.016, L.matte, [-1.49, 0.05, -4.57]);
  G.rbox(g, 0.405, 0.21, 0.032, 0.014, L.cream, [-1.49, 0.835, -4.222]);
  G.rbox(g, 0.405, 0.235, 0.032, 0.014, L.graphite, [-1.49, 0.605, -4.222]);
  G.rbox(g, 0.405, 0.235, 0.032, 0.014, L.graphite, [-1.49, 0.36, -4.222]);
  for (const [hy, hw] of [[0.865, 0.15], [0.635, 0.15], [0.39, 0.15]]) {
    G.rbox(g, hw, 0.02, 0.022, 0.008, M.metalLight, [-1.4, hy, -4.196]);
    G.cyl(g, 0.008, 0.008, 0.02, M.metalDark, [-1.47, hy, -4.203], { rotX: PI / 2, segments: 8 });
    G.cyl(g, 0.008, 0.008, 0.02, M.metalDark, [-1.33, hy, -4.203], { rotX: PI / 2, segments: 8 });
  }
  const drw = [['ЖУРНАЛ СМЕНЫ', 0.872, '#f1eadc', '#1f1b16'], ['ДАТЧИКИ', 0.652, '#222a29', '#f1eadc'], ['ЗИП · SPARES', 0.407, '#222a29', '#f1eadc']];
  drw.forEach(([t, y, bg, fg]) => k.sign(g, { title: t, titleSize: 62 }, 0.17, 0.03, [-1.61, y, -4.204], [0, 0, 0], { bg, fg, accent: '#ff7a3a', w: 380, h: 66, border: false, glow: 0.22 }));
  // right side panel (PC bay frame)
  G.rbox(g, 0.036, 0.88, 0.66, 0.012, L.graphiteMid, [1.725, 0.535, -4.56]);
  // modesty panel + cable tray
  G.box(g, 2.4, 0.52, 0.024, L.matte, [0.02, 0.62, -4.888]);
  G.box(g, 2.3, 0.035, 0.13, M.metalDark, [0.05, 0.9, -4.8]);
  G.rbox(g, 0.42, 0.045, 0.075, 0.012, L.graphiteMid, [-0.55, 0.937, -4.8]);
  k.dots(g, M.ledGreen, [[-0.42, 0.962, -4.79, 0.8], [-0.46, 0.962, -4.79, 0.8]]);
  // feet
  for (const fx of [-1.66, -1.33, 1.67]) for (const fz of [-4.83, -4.31]) G.cyl(g, 0.045, 0.05, 0.025, M.rubber, [fx, 0.0125, fz], { segments: 14 });

  // --- PC tower under the desk ---------------------------------------------------
  G.rbox(g, 0.36, 0.62, 0.45, 0.03, L.graphiteMid, [1.5, 0.35, -4.61]);
  G.rbox(g, 0.335, 0.57, 0.035, 0.02, L.matte, [1.5, 0.35, -4.375]);
  for (let i = 0; i < 9; i += 1) G.box(g, 0.26, 0.014, 0.012, M.metalBlack, [1.5, 0.135 + i * 0.032, -4.352]);
  G.box(g, 0.012, 0.36, 0.01, L.ledCyan, [1.345, 0.36, -4.355], { cast: false });
  G.cyl(g, 0.024, 0.024, 0.016, M.plasticOrange, [1.42, 0.58, -4.352], { rotX: PI / 2, segments: 16 });
  k.dots(g, M.ledGreen, [[1.62, 0.59, -4.351, 0.8], [1.62, 0.555, -4.351, 0.7]]);
  k.sign(g, { title: 'MP-WS · 04', titleSize: 64 }, 0.1, 0.022, [1.5, 0.615, -4.3525], [0, 0, 0], { bg: '#202726', fg: '#a9f2c8', accent: '#202726', border: false, w: 360, h: 76, glow: 0.35 });
  for (const fx of [1.36, 1.64]) G.cyl(g, 0.04, 0.045, 0.02, M.rubber, [fx, 0.01, -4.6], { segments: 12 });
  G.pipe(g, [[1.5, 0.07, -4.83], [1.56, 0.025, -4.94], [1.3, 0.016, -5.0], [0.6, 0.016, -5.03], [-0.4, 0.016, -5.03], [-1.2, 0.016, -5.0]], 0.013, L.wire, { segments: 30, radialSegments: 6 });

  // --- monitors + articulated arms ----------------------------------------------
  const scrDash = createScreen('dashboard', { w: 1024, h: 576 });
  const scrClimate = createScreen('climate', { w: 768, h: 432 });
  const scrSpectrum = createScreen('spectrum', { w: 768, h: 432 });
  k.screens.push(scrDash, scrClimate, scrSpectrum);
  const monMat = (scr) => new THREE.MeshBasicMaterial({ map: scr.texture, toneMapped: false });

  function monitor(scr, sw, sh, scrW, scrH, pos, rotY, tilt) {
    const mg = G.group(g, 'monitor-' + scr.variant, pos);
    mg.rotation.set(tilt, rotY, 0);
    G.rbox(mg, sw, sh, 0.05, 0.022, L.matte, [0, 0, 0]);
    G.rbox(mg, sw - 0.03, sh - 0.03, 0.012, 0.012, L.graphiteMid, [0, 0, 0.026]);
    G.plane(mg, scrW, scrH, monMat(scr), [0, 0.004, 0.0338], { cast: false, receive: false });
    G.rbox(mg, sw - 0.24, sh * 0.5, 0.05, 0.03, L.graphiteMid, [0, -0.02, -0.045]);
    k.led(mg, k.ledMat('ledCyan'), [sw / 2 - 0.04, -sh / 2 + 0.016, 0.0335], 0.55);
    k.led(mg, k.ledMat('ledGreen'), [sw / 2 - 0.065, -sh / 2 + 0.016, 0.0335], 0.45);
    k.sign(mg, { title: 'MINIPLANT · ARES-04', titleSize: 64 }, sw * 0.19, 0.02, [-sw * 0.24, -sh / 2 + 0.017, 0.0325], [0, 0, 0], { bg: '#151a19', fg: '#a9f2c8', accent: '#151a19', border: false, w: 420, h: 46, glow: 0.4 });
    return mg;
  }
  // central 1.2 x 0.69 @ 1.84, sides 0.82 x 0.48 @ 1.69
  monitor(scrDash, 1.2, 0.69, 1.135, 0.638, [0, 1.845, -4.755], 0, -0.055);
  monitor(scrClimate, 0.82, 0.48, 0.772, 0.434, [-1.07, 1.69, -4.64], 0.44, -0.05);
  monitor(scrSpectrum, 0.82, 0.48, 0.772, 0.434, [1.07, 1.69, -4.62], -0.44, -0.05);
  // arms
  for (const [px, top, sh] of [[0, 2.075, 1.02], [-1.04, 1.945, 0.89], [1.04, 1.945, 0.89]]) {
    G.rbox(g, 0.17, 0.032, 0.13, 0.012, L.matte, [px, 1.056, -4.855]);
    G.cyl(g, 0.022, 0.026, 0.05, M.metalDark, [px, 1.085, -4.87], { segments: 14 });
    G.cyl(g, 0.02, 0.02, sh, M.metalMid, [px, 1.09 + sh / 2, -4.87], { segments: 14 });
    G.sphere(g, 0.033, M.metalDark, [px, top, -4.87], { widthSeg: 14, heightSeg: 10 });
    G.cyl(g, 0.025, 0.025, 0.05, M.plasticOrange, [px, top - 0.1, -4.87], { segments: 14 });
  }
  G.box(g, 0.06, 0.06, 0.085, M.metalDark, [0, 1.845, -4.84]);
  G.rbox(g, 0.24, 0.24, 0.016, 0.015, M.metalDark, [0, 1.845, -4.812]);
  G.pipe(g, [[-1.04, 1.945, -4.875], [-1.055, 1.88, -4.845], [-1.08, 1.78, -4.78], [-1.095, 1.7, -4.705]], 0.02, M.metalMid, { segments: 16, radialSegments: 10 });
  G.pipe(g, [[1.04, 1.945, -4.875], [1.055, 1.88, -4.845], [1.08, 1.78, -4.78], [1.095, 1.7, -4.685]], 0.02, M.metalMid, { segments: 16, radialSegments: 10 });
  G.sphere(g, 0.03, M.metalDark, [-1.095, 1.7, -4.705], { widthSeg: 12, heightSeg: 9 });
  G.sphere(g, 0.03, M.metalDark, [1.095, 1.7, -4.685], { widthSeg: 12, heightSeg: 9 });
  // monitor cables down to the grommet + tray
  G.pipe(g, [[0.12, 1.56, -4.79], [0.2, 1.38, -4.81], [0.25, 1.16, -4.845], [0.22, 1.05, -4.86], [0.3, 0.955, -4.88], [0.42, 0.9, -4.87]], 0.012, L.wire, { segments: 26, radialSegments: 6 });
  G.pipe(g, [[-0.9, 1.49, -4.73], [-0.86, 1.3, -4.79], [-0.8, 1.1, -4.84], [-0.7, 1.03, -4.86], [-0.6, 0.955, -4.81], [-0.48, 0.94, -4.79]], 0.011, L.wire, { segments: 24, radialSegments: 6 });
  G.pipe(g, [[0.95, 1.49, -4.71], [0.92, 1.3, -4.78], [0.86, 1.1, -4.84], [0.78, 1.03, -4.86], [0.68, 0.955, -4.8], [0.56, 0.93, -4.77]], 0.011, L.wire, { segments: 24, radialSegments: 6 });
  G.cyl(g, 0.05, 0.05, 0.012, L.matte, [0.22, 1.043, -4.83], { segments: 16 });

  // --- keyboard + wrist rest -------------------------------------------------------
  const kb = G.group(g, 'keyboard', [-0.28, 1.052, -4.43]);
  kb.rotation.set(0.05, 0.02, 0);
  G.rbox(kb, 0.9, 0.03, 0.3, 0.014, L.graphiteMid, [0, 0.016, 0]);
  G.rbox(kb, 0.86, 0.012, 0.26, 0.008, L.matte, [0, 0.035, 0]);
  G.box(kb, 0.82, 0.006, 0.012, L.ledCyan, [0, 0.006, 0.15], { cast: false });
  const keys = [];
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 15; c += 1) {
      if (r === 4 && c >= 4 && c <= 10) continue;
      keys.push([0.046, 0.014, 0.046, -0.364 + c * 0.052, 0.044, -0.1 + r * 0.05]);
    }
  }
  k.bars(kb, L.keyDark, keys, { cast: false, receive: true, name: 'keycaps' });
  k.bars(kb, L.keyCream, [[0.36, 0.014, 0.046, -0.052, 0.044, 0.1], [0.064, 0.014, 0.046, -0.364, 0.044, -0.1], [0.09, 0.014, 0.046, 0.364, 0.044, -0.1]], { cast: false, name: 'keycaps-accent' });
  k.bars(kb, M.plasticOrange, [[0.062, 0.014, 0.046, 0.312, 0.044, -0.1]], { cast: false });
  for (const [kx, kz] of [[-0.33, -0.075], [-0.33, -0.025], [-0.33, 0.025]]) k.sign(kb, { title: kx < -0.3 && kz < -0.05 ? 'ESC' : kz < 0 ? 'Q' : 'A', titleSize: 80 }, 0.036, 0.016, [kx, 0.052, kz], [-PI / 2, 0, 0], { bg: '#1c2323', fg: '#d9d2c3', accent: '#1c2323', border: false, w: 180, h: 80, glow: 0.3 });
  G.rbox(g, 0.88, 0.02, 0.075, 0.014, L.cream, [-0.28, 1.056, -4.287], { rotX: 0.05, rotY: 0.02 });
  k.dots(g, M.ledGreen, [[0.125, 1.075, -4.335, 0.8], [0.15, 1.075, -4.335, 0.8]]);

  // --- trackball --------------------------------------------------------------------
  G.rbox(g, 0.125, 0.032, 0.17, 0.03, L.graphiteMid, [0.52, 1.066, -4.4], { rotY: -0.12 });
  G.sphere(g, 0.048, M.metalTeal, [0.52, 1.088, -4.418], { widthSeg: 20, heightSeg: 14 });
  k.bars(g, L.cream, [[0.05, 0.014, 0.04, 0.485, 1.086, -4.335, 0, -0.12, 0], [0.05, 0.014, 0.04, 0.555, 1.086, -4.335, 0, -0.12, 0]]);
  k.bars(g, M.plasticOrange, [[0.02, 0.016, 0.04, 0.52, 1.076, -4.345], ]);

  // --- illuminated control pad (left) ------------------------------------------------
  const pad = G.group(g, 'control-pad', [-1.25, 1.052, -4.47]);
  pad.rotation.set(0.3, 0.2, 0);
  G.rbox(pad, 0.44, 0.036, 0.36, 0.02, L.graphiteMid, [0, 0.018, 0]);
  G.rbox(pad, 0.4, 0.012, 0.32, 0.01, L.matte, [0, 0.042, 0]);
  const rowMats = [M.growPink, M.growWarm, L.ledCyan];
  for (let r = 0; r < 3; r += 1) {
    G.box(pad, 0.34, 0.008, 0.012, rowMats[r], [0, 0.05, -0.12 + r * 0.062 + 0.032], { cast: false, receive: false });
    for (let c = 0; c < 4; c += 1) G.rbox(pad, 0.058, 0.018, 0.036, 0.008, L.keyDark, [-0.126 + c * 0.084, 0.056, -0.12 + r * 0.062], { cast: false });
  }
  k.sign(pad, { sub: 'СПЕКТР · КЛИМАТ · ПОЛИВ', title: 'РУЧНОЙ РЕЖИМ', titleSize: 50 }, 0.3, 0.058, [0, 0.05, 0.123], [-PI / 2, 0, 0], { bg: '#1c2323', fg: '#f1eadc', muted: '#9aa39f', accent: '#ff7a3a', w: 520, h: 100, glow: 0.3 });
  for (const kx of [-0.11, 0.0, 0.11]) {
    G.cyl(pad, 0.034, 0.036, 0.028, M.metalDark, [kx, 0.062, 0.062], { segments: 16 });
    G.box(pad, 0.008, 0.01, 0.048, M.plasticOrange, [kx, 0.079, 0.062 - 0.006], { rotY: kx * 6 });
  }
  k.dots(pad, M.ledGreen, [[-0.185, 0.056, 0.07, 0.8], [-0.185, 0.056, 0.0, 0.8]]);
  // two physical rotary knobs + three toggles on the sloped lip
  for (const [kx, ang] of [[-0.78, 0.5], [-0.62, -0.8]]) {
    G.cyl(g, 0.038, 0.042, 0.03, M.metalDark, [kx, 1.006, -4.21], { rotX: 0.629, segments: 18 });
    G.cyl(g, 0.03, 0.03, 0.012, M.metalLight, [kx, 1.023, -4.222], { rotX: 0.629, segments: 18 });
    G.box(g, 0.008, 0.012, 0.042, M.plasticOrange, [kx, 1.031, -4.228], { rotX: 0.629, rotY: ang });
  }
  for (const [tx2, on] of [[0.56, 1], [0.7, -1], [0.84, 1]]) {
    G.rbox(g, 0.036, 0.02, 0.05, 0.008, M.metalDark, [tx2, 1.006, -4.212], { rotX: 0.629 });
    G.box(g, 0.014, 0.05, 0.014, on > 0 ? M.plasticOrange : M.metalMid, [tx2, 1.03, -4.214 + on * 0.012], { rotX: 0.629 + on * 0.4 });
  }
  k.dots(g, M.ledGreen, [[0.36, 1.004, -4.2, 0.9], [0.42, 1.004, -4.2, 0.9], [0.48, 1.004, -4.2, 0.9]]);

  // --- receipt terminal / mini printer (right) -----------------------------------------
  const prt = G.group(g, 'terminal', [1.24, 1.052, -4.6]);
  prt.rotation.y = -0.2;
  G.rbox(prt, 0.33, 0.1, 0.3, 0.028, L.graphiteMid, [0, 0.055, 0]);
  G.rbox(prt, 0.3, 0.028, 0.25, 0.014, L.matte, [0, 0.112, -0.01]);
  G.box(prt, 0.21, 0.01, 0.032, L.socket, [0, 0.127, -0.05]);
  G.box(prt, 0.2, 0.012, 0.03, M.metalMid, [0, 0.112, 0.1]);
  k.bars(prt, M.plasticOrange, [[0.036, 0.022, 0.014, -0.1, 0.112, 0.128]]);
  k.bars(prt, L.cream, [[0.036, 0.022, 0.014, -0.055, 0.112, 0.128], [0.036, 0.022, 0.014, -0.01, 0.112, 0.128]]);
  k.led(prt, k.ledMat('ledGreen'), [0.1, 0.113, 0.133], 0.8);
  k.led(prt, k.ledMat('ledAmber'), [0.07, 0.113, 0.133], 0.7);
  k.sign(prt, { title: 'MP-LOG · ТЕРМИНАЛ', titleSize: 58 }, 0.14, 0.024, [0.085, 0.078, 0.1515], [0, 0, 0], { bg: '#222a29', fg: '#f1eadc', accent: '#222a29', border: false, w: 480, h: 76, glow: 0.3 });
  const paperG = G.group(prt, 'paper', [0, 0.128, -0.05]);
  paperG.rotation.x = -0.26;
  G.box(paperG, 0.19, 0.13, 0.005, L.paper, [0, 0.062, 0]);
  k.sign(paperG, { sub: 'ЖУРНАЛ СМЕНЫ · SOL 47', title: 'MINIPLANT', footnote: 'pH 6.12 · EC 1.82 · 22.6 °C', titleSize: 50 }, 0.168, 0.115, [0, 0.062, 0.0035], [0, 0, 0], { bg: '#f4eee2', fg: '#1f1b16', muted: '#756b5d', accent: '#ff7a3a', w: 560, h: 384, glow: 0.12 });
  G.pipe(g, [[1.24, 1.052, -4.74], [1.32, 0.99, -4.8], [1.36, 0.93, -4.83], [1.42, 0.86, -4.86]], 0.012, L.wire, { segments: 14, radialSegments: 6 });

  // --- floor: hazard tape, contact shadow --------------------------------------------
  G.plane(g, 3.52, 0.07, L.hazard, [0, 0.0045, -4.11], { rot: [-PI / 2, 0, 0], cast: false, receive: true });
  G.contactShadow(g, 4.0, 1.16, [0, 0.002, -4.52], 0.52);
  k.bolts(g, bolts, M.metalLight);
  return g;
}

// ============================================================================
// 3. RESERVOIR STATION — platform, two stock tanks, dosing cylinder, pump
// ============================================================================
export function buildReservoirs(k) {
  const { M, L } = k;
  const P = RESERVOIR, baseY = P.baseY;
  const group = G.group(null, 'reservoirs');
  const pumpG = G.group(group, 'pump-station');
  const pipeG = G.group(group, 'pipe-network');
  const ends = k.pipeEnds;
  const bolts = [];
  const tanks = [];

  // --- platform ----------------------------------------------------------------------
  for (const fx of [6.17, 8.01]) for (const fz of [-4.31, -3.24, -2.17]) {
    G.rbox(pumpG, 0.15, 0.11, 0.15, 0.025, M.metalDark, [fx, 0.055, fz]);
    G.cyl(pumpG, 0.06, 0.066, 0.02, M.rubber, [fx, 0.01, fz], { segments: 14 });
  }
  k.bars(pumpG, M.metalDark, [
    [0.07, 0.14, 2.36, 6.1, 0.18, -3.24], [0.07, 0.14, 2.36, 8.08, 0.18, -3.24],
    [2.05, 0.14, 0.07, 7.09, 0.18, -4.41], [2.05, 0.14, 0.07, 7.09, 0.18, -2.07],
  ]);
  G.rbox(pumpG, 2.08, 0.035, 2.38, 0.012, L.graphiteMid, [7.09, 0.2625, -3.24]);
  for (const [fx, fz] of [[6.1, -4.41], [8.08, -4.41], [6.1, -2.07], [8.08, -2.07]]) G.rbox(pumpG, 0.15, 0.13, 0.15, 0.03, M.plasticOrange, [fx, 0.2, fz]);
  k.grate(pumpG, 0.52, 0.19, 7.85, -2.155, { tint: 0x99a39f, y: 0.2815 });
  k.sign(pumpG, { sub: 'NUTRIENT STATION · 2×550 Л', title: 'СТАНЦИЯ РАСТВОРОВ', titleSize: 48 }, 0.6, 0.108, [6.66, 0.181, -2.033], [0, 0, 0], { bg: '#efe7d7', fg: '#1f1b16', muted: '#6f6659', accent: '#ff7a3a', w: 820, h: 148, glow: 0.16 });

  // --- two stock tanks ----------------------------------------------------------------
  const tankDefs = [
    { id: 'A', name: 'МАКРО', sub: 'STOCK A · N-P-K · 550 Л', tx: P.tankA[0], tz: P.tankA[1], liq: L.liqAmber, base: 1.02, accent: '#ffb45e', topCol: 0xffc27a, topEm: 0x9a5014 },
    { id: 'B', name: 'МИКРО', sub: 'STOCK B · Ca-Mg · 550 Л', tx: P.tankB[0], tz: P.tankB[1], liq: L.liqTeal, base: 1.0, accent: '#7fe6ff', topCol: 0x8ff2e8, topEm: 0x1b8f86 },
  ];
  tankDefs.forEach((td, ti) => {
    const { tx, tz } = td;
    const T = 1.82;
    G.cyl(pumpG, 0.375, 0.385, 0.08, M.metalDark, [tx, baseY + 0.04, tz], { segments: 44 });
    G.torus(pumpG, 0.378, 0.012, M.metalMid, [tx, baseY + 0.082, tz], { rotX: PI / 2, radialSeg: 8, tubularSeg: 48 });
    G.cyl(pumpG, 0.35, 0.35, T - 0.36, M.glassThick, [tx, (T + 0.36) / 2, tz], { segments: 48, openEnded: true, cast: false });
    const liq = G.cyl(pumpG, 0.322, 0.322, 1, td.liq, [tx, 0.37, tz], { segments: 44, cast: false });
    const topMat = new THREE.MeshStandardMaterial({ color: td.topCol, emissive: td.topEm, emissiveIntensity: 0.7, roughness: 0.12, metalness: 0.0, transparent: true, opacity: 0.86 });
    const liqTop = G.cyl(pumpG, 0.325, 0.325, 0.014, topMat, [tx, 1.5, tz], { segments: 44, cast: false });
    liq.userData.dynamic = true;
    liqTop.userData.dynamic = true;
    G.cyl(pumpG, 0.375, 0.375, 0.08, M.metalLight, [tx, T + 0.04, tz], { segments: 44 });
    G.torus(pumpG, 0.378, 0.012, M.metalDark, [tx, T + 0.004, tz], { rotX: PI / 2, radialSeg: 8, tubularSeg: 48 });
    G.cyl(pumpG, 0.125, 0.135, 0.05, L.graphiteMid, [tx, T + 0.105, tz], { segments: 28 });
    G.cyl(pumpG, 0.052, 0.058, 0.05, M.plasticOrange, [tx, T + 0.152, tz], { segments: 16 });
    G.torus(pumpG, 0.058, 0.01, M.metalDark, [tx, T + 0.13, tz], { rotX: PI / 2, radialSeg: 6, tubularSeg: 16 });
    // hoops + tie rods
    for (const hy of [0.64, 1.56]) {
      G.cyl(pumpG, 0.36, 0.36, 0.055, M.metalLight, [tx, hy, tz], { segments: 44, openEnded: true });
      G.torus(pumpG, 0.362, 0.008, M.metalDark, [tx, hy + 0.03, tz], { rotX: PI / 2, radialSeg: 6, tubularSeg: 44 });
      G.torus(pumpG, 0.362, 0.008, M.metalDark, [tx, hy - 0.03, tz], { rotX: PI / 2, radialSeg: 6, tubularSeg: 44 });
    }
    const rodBolts = [];
    for (const a of [-0.75, 0.75, PI - 0.75, PI + 0.75]) {
      const rx = tx + Math.sin(a) * 0.37, rz = tz + Math.cos(a) * 0.37;
      G.cyl(pumpG, 0.008, 0.008, 1.44, M.metalMid, [rx, 1.09, rz], { segments: 8 });
      G.cyl(pumpG, 0.018, 0.018, 0.022, M.brass, [rx, 0.374, rz], { segments: 8 });
      G.cyl(pumpG, 0.018, 0.018, 0.022, M.brass, [rx, 1.812, rz], { segments: 8 });
    }
    for (let i = 0; i < 8; i += 1) { const a = i / 8 * PI * 2; bolts.push([tx + Math.sin(a) * 0.325, T + 0.082, tz + Math.cos(a) * 0.325, 'y']); }
    // name board on standoffs
    const na = 0.56, nx = tx + Math.sin(na) * 0.392, nz = tz + Math.cos(na) * 0.392;
    G.rbox(pumpG, 0.36, 0.11, 0.018, 0.012, L.graphiteMid, [nx, 1.22, nz], { rotY: na });
    k.sign(pumpG, { title: td.id + ' · ' + td.name, sub: td.sub, titleSize: 72 }, 0.34, 0.094, [tx + Math.sin(na) * 0.404, 1.22, tz + Math.cos(na) * 0.404], [0, na, 0], { bg: '#1e2524', fg: '#f3ede0', muted: '#b9ae9b', accent: td.accent, w: 680, h: 190, glow: 0.36 });
    for (const off of [-0.13, 0.13]) {
      const ox = tx + Math.sin(na) * 0.365 + Math.cos(na) * off, oz = tz + Math.cos(na) * 0.365 - Math.sin(na) * off;
      G.cyl(pumpG, 0.011, 0.011, 0.035, M.metalMid, [ox, 1.22, oz], { rotX: PI / 2, rotY: na, segments: 8 });
    }
    // level ruler
    const ra = 0.16, rx0 = tx + Math.sin(ra) * 0.357, rz0 = tz + Math.cos(ra) * 0.357;
    G.box(pumpG, 0.05, 1.24, 0.012, L.graphiteMid, [rx0, 1.08, rz0], { rotY: ra });
    const ticks = [];
    for (let i = 0; i < 13; i += 1) {
      const major = i % 2 === 0;
      ticks.push([major ? 0.056 : 0.03, 0.007, 0.008, tx + Math.sin(ra) * 0.368 + Math.cos(ra) * (major ? 0 : 0.011), 0.5 + i * 0.098, tz + Math.cos(ra) * 0.368 - Math.sin(ra) * (major ? 0 : 0.011), 0, ra, 0]);
    }
    k.bars(pumpG, L.cream, ticks, { cast: false });
    // outlet elbow at the tank bottom front + sampling LED
    G.cyl(pumpG, 0.042, 0.048, 0.07, M.plasticOrange, [tx + 0.12, baseY + 0.1, tz + 0.36], { rotX: PI / 2, rotY: 0.3, segments: 14 });
    k.dots(pumpG, ti === 0 ? M.ledAmber : M.ledCyan, [[tx + 0.11 * Math.cos(na) + 0.13 * -Math.sin(na), T + 0.108, tz - 0.11 * Math.sin(na) + 0.13 * Math.cos(na), 0.8]]);
    tanks.push({ liq, top: liqTop, topMat, h: td.base, base: td.base, baseEm: td.liq.userData.emissiveBase ?? (td.liq.userData.emissiveBase = td.liq.emissiveIntensity) });
  });

  // --- dosing cylinder with peristaltic head --------------------------------------------
  const dx = P.dose[0], dz = P.dose[1];
  G.cyl(pumpG, 0.235, 0.245, 0.06, M.metalDark, [dx, baseY + 0.03, dz], { segments: 32 });
  G.torus(pumpG, 0.238, 0.011, M.metalMid, [dx, baseY + 0.063, dz], { rotX: PI / 2, radialSeg: 8, tubularSeg: 36 });
  G.cyl(pumpG, 0.22, 0.22, 0.78, M.glassThick, [dx, 0.73, dz], { segments: 36, openEnded: true, cast: false });
  const doseLiq = G.cyl(pumpG, 0.196, 0.196, 1, L.liqBlue, [dx, 0.46, dz], { segments: 32, cast: false });
  const doseTopMat = new THREE.MeshStandardMaterial({ color: 0x8fb2ff, emissive: 0x2a4fa8, emissiveIntensity: 0.7, roughness: 0.12, transparent: true, opacity: 0.86 });
  const doseTop = G.cyl(pumpG, 0.199, 0.199, 0.012, doseTopMat, [dx, 0.75, dz], { segments: 32, cast: false });
  doseLiq.userData.dynamic = true;
  doseTop.userData.dynamic = true;
  G.cyl(pumpG, 0.235, 0.235, 0.06, M.metalLight, [dx, 1.15, dz], { segments: 32 });
  G.cyl(pumpG, 0.05, 0.056, 0.05, M.plasticOrange, [dx, 1.195, dz], { segments: 16 });
  G.torus(pumpG, 0.223, 0.01, M.metalDark, [dx, 1.122, dz], { rotX: PI / 2, radialSeg: 6, tubularSeg: 36 });
  k.sign(pumpG, { title: 'ДОЗАТОР · pH−', sub: 'ACID DOSE · 120 Л', titleSize: 62 }, 0.23, 0.066, [dx + 0.223 * Math.sin(0.34), 0.9, dz + 0.223 * Math.cos(0.34)], [0, 0.34, 0], { bg: '#1e2524', fg: '#f3ede0', muted: '#b9ae9b', accent: '#5fe2ff', w: 560, h: 160, glow: 0.36 });
  // peristaltic pump head mounted beside the cylinder
  const phx = 7.45, phy = 0.56, phz = -2.42;
  G.box(pumpG, 0.085, 0.055, 0.09, M.metalDark, [7.535, phy, -2.46]);
  G.cyl(pumpG, 0.086, 0.086, 0.065, M.metalMid, [phx, phy, phz - 0.025], { rotX: PI / 2, segments: 28 });
  G.torus(pumpG, 0.086, 0.012, M.plasticOrange, [phx, phy, phz + 0.008], { radialSeg: 8, tubularSeg: 28 });
  G.cyl(pumpG, 0.07, 0.07, 0.012, L.matte, [phx, phy, phz + 0.002], { rotX: PI / 2, segments: 24 });
  const periRotor = G.group(pumpG, 'peristaltic-rotor', [phx, phy, phz + 0.012]);
  periRotor.userData.dynamic = true;
  G.cyl(periRotor, 0.018, 0.018, 0.03, M.metalLight, [0, 0, 0.012], { rotX: PI / 2, segments: 12 });
  for (const a of [0, 2.094, 4.189]) G.cyl(periRotor, 0.019, 0.019, 0.04, M.plasticOrange, [Math.sin(a) * 0.042, Math.cos(a) * 0.042, 0.008], { rotX: PI / 2, segments: 12 });
  G.cyl(periRotor, 0.07, 0.07, 0.02, M.glass, [0, 0, 0.02], { rotX: PI / 2, segments: 24, cast: false });
  // tubes: dose bottom → head → header
  G.pipe(pumpG, [[7.55, 0.40, -2.5], [7.47, 0.42, -2.445], [7.39, 0.49, -2.415], [7.385, 0.56, -2.41]], 0.011, L.tealPipe, { segments: 16, radialSegments: 8 });
  G.pipe(pumpG, [[7.515, 0.64, -2.415], [7.59, 0.72, -2.38], [7.66, 0.68, -2.29], [7.62, 0.57, -2.2], [7.52, 0.5, -2.165], [7.42, 0.46, -2.15]], 0.011, L.tealPipe, { segments: 22, radialSegments: 8 });
  G.torus(pumpG, 0.021, 0.007, M.brass, [7.385, 0.56, -2.41], { rotX: 0, radialSeg: 6, tubularSeg: 14 });
  // bubbles inside the dosing cylinder
  const DB = 14;
  const doseBubMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), L.bubble, DB);
  doseBubMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  doseBubMesh.frustumCulled = false;
  pumpG.add(doseBubMesh);
  const doseBubs = [];
  for (let i = 0; i < DB; i += 1) {
    doseBubs.push({ dx: Math.sin(i * 2.4) * 0.12, dz: Math.cos(i * 1.7) * 0.12, r: 0.009 + ((i * 17) % 9) / 9 * 0.011, ph: (i * 0.37) % 1, sp: 0.55 + ((i * 7) % 5) / 5 * 0.6 });
  }

  // --- pump module ----------------------------------------------------------------------
  G.rbox(pumpG, 0.68, 0.045, 0.5, 0.02, M.metalDark, [6.46, baseY + 0.0225, -2.52]);
  k.dots(pumpG, M.metalLight, [[6.16, baseY + 0.046, -2.3, 1.1], [6.76, baseY + 0.046, -2.3, 1.1], [6.16, baseY + 0.046, -2.74, 1.1], [6.76, baseY + 0.046, -2.74, 1.1]]);
  // motor with cooling fins
  G.cyl(pumpG, 0.112, 0.112, 0.3, M.metalTeal, [6.36, 0.5, -2.62], { rotZ: PI / 2, segments: 24 });
  const fins = [];
  for (let i = 0; i < 7; i += 1) fins.push([0.28, 0.02, 0.28, 6.24 + i * 0.042, 0.5, -2.62, 0, 0, PI / 2]);
  k.bars(pumpG, M.metalDark, fins, { cast: true, receive: true });
  G.cyl(pumpG, 0.126, 0.126, 0.055, M.metalDark, [6.55, 0.5, -2.62], { rotZ: PI / 2, segments: 24 });
  G.cyl(pumpG, 0.09, 0.105, 0.045, M.metalMid, [6.2, 0.5, -2.62], { rotZ: PI / 2, segments: 20 });
  k.bars(pumpG, M.metalDark, [[0.045, 0.15, 0.2, 6.29, 0.385, -2.62], [0.045, 0.15, 0.2, 6.46, 0.385, -2.62]]);
  G.rbox(pumpG, 0.15, 0.08, 0.15, 0.016, L.graphiteMid, [6.36, 0.635, -2.62]);
  k.sign(pumpG, { title: 'M-04 · 0.75 кВт', titleSize: 56 }, 0.12, 0.03, [6.36, 0.64, -2.542], [0, 0, 0], { bg: '#232b2a', fg: '#ffcf9b', accent: '#232b2a', border: false, w: 420, h: 96, glow: 0.3 });
  G.pipe(pumpG, [[6.36, 0.675, -2.62], [6.37, 0.74, -2.66], [6.3, 0.76, -2.76], [6.22, 0.64, -2.84], [6.2, 0.44, -2.86], [6.25, 0.335, -2.83]], 0.012, L.wire, { segments: 24, radialSegments: 6 });
  // pump head + orange impeller wheel facing the viewer
  G.cyl(pumpG, 0.148, 0.148, 0.09, M.metalMid, [6.68, 0.52, -2.545], { rotX: PI / 2, segments: 28 });
  G.torus(pumpG, 0.142, 0.017, M.metalDark, [6.68, 0.52, -2.496], { radialSeg: 8, tubularSeg: 28 });
  for (let i = 0; i < 6; i += 1) { const a = i / 6 * PI * 2 + 0.3; bolts.push([6.68 + Math.cos(a) * 0.12, 0.52 + Math.sin(a) * 0.12, -2.478, 'z']); }
  k.bars(pumpG, M.metalDark, [[0.06, 0.14, 0.14, 6.66, 0.375, -2.53]]);
  const wheel = G.group(pumpG, 'impeller', [6.68, 0.52, -2.478]);
  wheel.userData.dynamic = true;
  G.torus(wheel, 0.092, 0.014, M.plasticOrange, [0, 0, 0], { radialSeg: 8, tubularSeg: 28 });
  for (let i = 0; i < 5; i += 1) { const a = i / 5 * PI * 2; G.box(wheel, 0.092, 0.016, 0.012, M.plasticOrange, [Math.cos(a) * 0.046, Math.sin(a) * 0.046, 0], { rotZ: a }); }
  G.cyl(wheel, 0.032, 0.034, 0.045, M.metalLight, [0, 0, 0.004], { rotX: PI / 2, segments: 16 });
  k.dots(wheel, M.ledCyan, [[0, 0.06, 0.012, 0.9]]);

  // --- pressure gauge on a post -------------------------------------------------------
  const gx = 6.88, gy = 0.77, gz = -2.31;
  G.cyl(pumpG, 0.015, 0.018, 0.44, M.metalMid, [gx, 0.55, gz - 0.03], { segments: 12 });
  G.cyl(pumpG, 0.045, 0.05, 0.03, M.metalDark, [gx, 0.345, gz - 0.03], { segments: 14 });
  G.cyl(pumpG, 0.078, 0.078, 0.055, M.metalDark, [gx, gy, gz], { rotX: PI / 2, segments: 28 });
  G.torus(pumpG, 0.078, 0.013, M.brass, [gx, gy, gz + 0.03], { radialSeg: 8, tubularSeg: 28 });
  G.add(pumpG, new THREE.CircleGeometry(0.066, 28), new THREE.MeshStandardMaterial({ color: 0xf2ecdd, roughness: 0.55, metalness: 0.05, emissive: 0xfff4e0, emissiveIntensity: 0.12 }), [gx, gy, gz + 0.0335], { cast: false, receive: false });
  const gt = [];
  for (let i = 0; i < 9; i += 1) { const a = -2.5 + i * 0.3; gt.push([0.006, i % 2 === 0 ? 0.022 : 0.014, 0.006, gx + Math.cos(a) * 0.048, gy + Math.sin(a) * 0.048, gz + 0.0355, 0, 0, a - PI / 2]); }
  k.bars(pumpG, L.matte, gt, { cast: false });
  const needle = G.group(pumpG, 'gauge-needle', [gx, gy, gz + 0.038]);
  needle.userData.dynamic = true;
  const needleGeo = new THREE.BoxGeometry(0.007, 0.058, 0.004); needleGeo.translate(0, 0.022, 0);
  G.add(needle, needleGeo, M.plasticRed, [0, 0, 0], { cast: false, receive: false });
  needle.rotation.z = -1.95;
  G.cyl(pumpG, 0.012, 0.012, 0.014, M.plasticOrange, [gx, gy, gz + 0.04], { rotX: PI / 2, segments: 12 });
  G.add(pumpG, new THREE.CircleGeometry(0.066, 28), new THREE.MeshPhysicalMaterial({ color: 0xcfeeef, transparent: true, opacity: 0.18, roughness: 0.05, clearcoat: 1, depthWrite: false }), [gx, gy, gz + 0.047], { cast: false, receive: false });
  k.sign(pumpG, { title: 'P · 2.4 BAR', titleSize: 64 }, 0.16, 0.034, [gx, gy - 0.115, gz + 0.02], [0, 0, 0], { bg: '#1e2524', fg: '#ffcf9b', accent: '#ff7a3a', w: 420, h: 92, border: false, glow: 0.32 });

  // --- header manifold with three valves + sample tap ------------------------------------
  G.cyl(pumpG, 0.03, 0.03, 0.5, M.brass, [7.2, 0.44, -2.14], { rotZ: PI / 2, segments: 16 });
  G.cyl(pumpG, 0.058, 0.062, 0.076, L.graphiteMid, [6.96, 0.44, -2.14], { segments: 18 });
  G.cyl(pumpG, 0.042, 0.042, 0.045, M.plasticOrange, [7.455, 0.44, -2.14], { rotZ: PI / 2, segments: 14 });
  G.pipe(pumpG, [[6.8, 0.52, -2.56], [6.9, 0.575, -2.45], [6.965, 0.585, -2.34], [6.98, 0.545, -2.24], [6.995, 0.47, -2.17], [7.02, 0.44, -2.14]], 0.028, L.tealPipe, { segments: 22, radialSegments: 10 });
  G.sphere(pumpG, 0.042, M.brass, [6.955, 0.588, -2.375], { widthSeg: 14, heightSeg: 10 });
  G.cyl(pumpG, 0.016, 0.016, 0.045, M.metalMid, [6.93, 0.61, -2.4], { segments: 10 });
  // three valves: body ball + T handle + drop line (V3 = sample tap)
  const valveX = [7.06, 7.2, 7.34];
  valveX.forEach((vx, i) => {
    G.sphere(pumpG, 0.042, M.brass, [vx, 0.44, -2.14], { widthSeg: 14, heightSeg: 10 });
    G.cyl(pumpG, 0.016, 0.016, 0.06, M.metalMid, [vx, 0.485, -2.14], { segments: 10 });
    G.rbox(pumpG, 0.15, 0.026, 0.03, 0.01, i === 2 ? M.metalMid : M.plasticOrange, [vx + 0.02, 0.523, -2.14], { rotY: 0.5 });
  });
  // V1 + V2 drop pipes to the floor bus
  G.pipe(pumpG, [[7.06, 0.44, -2.14], [7.06, 0.37, -2.11], [7.06, 0.28, -2.085], [7.06, 0.15, -2.015], [7.06, 0.058, -1.94], [7.06, 0.058, -1.86]], 0.028, L.tealPipe, { segments: 22, radialSegments: 10 });
  G.pipe(pumpG, [[7.2, 0.44, -2.14], [7.205, 0.36, -2.1], [7.235, 0.28, -2.05], [7.29, 0.2, -2.0], [7.4, 0.12, -1.94], [7.56, 0.07, -1.89], [7.74, 0.058, -1.82], [7.86, 0.058, -1.72], [7.92, 0.058, -1.58]], 0.028, L.tealPipe, { segments: 30, radialSegments: 10 });
  G.cyl(pumpG, 0.038, 0.038, 0.05, M.plasticOrange, [7.06, 0.3, -2.065], { segments: 14 });
  G.cyl(pumpG, 0.038, 0.038, 0.05, M.plasticOrange, [7.235, 0.285, -2.05], { segments: 14 });
  // V3 sample tap: spigot with a small drip cup on the deck edge
  G.pipe(pumpG, [[7.34, 0.44, -2.14], [7.36, 0.39, -2.11], [7.38, 0.3, -2.09], [7.35, 0.26, -2.06], [7.31, 0.27, -2.05]], 0.02, L.darkPipe, { segments: 16, radialSegments: 8 });
  G.cyl(pumpG, 0.032, 0.04, 0.035, M.metalMid, [7.3, 0.286, -2.05], { segments: 14 });
  G.cyl(pumpG, 0.062, 0.052, 0.022, L.graphiteMid, [7.3, baseY + 0.012, -2.09], { segments: 20 });

  // --- local status LEDs + pump status strip ---------------------------------------------
  const sLeds = [k.led(pumpG, k.ledMat('ledGreen'), [6.24, 0.345, -2.275], 1.0), k.led(pumpG, k.ledMat('ledAmber'), [6.3, 0.345, -2.275], 1.0), k.led(pumpG, k.ledMat('ledCyan'), [6.36, 0.345, -2.275], 1.0)];
  sLeds.forEach((m) => { m.userData.dynamic = true; });
  G.rbox(pumpG, 0.2, 0.07, 0.022, 0.012, L.graphiteMid, [6.3, 0.338, -2.262]);
  k.sign(pumpG, { title: 'PUMP · 45s', titleSize: 62 }, 0.11, 0.026, [6.44, 0.338, -2.25], [0, 0, 0], { bg: '#222a29', fg: '#f1eadc', accent: '#ff7a3a', w: 360, h: 84, border: false, glow: 0.3 });

  // ============================ pipe network ===========================================
  // floor bus from V1 to the rack, with tees for the raft and the tomato trellis
  const busPts = [[7.06, 0.058, -1.86], [6.6, 0.058, -1.86], [5.2, 0.058, -1.86], [3.05, 0.058, -1.86], [1.2, 0.058, -1.86], [-0.8, 0.058, -1.86], [-3.5, 0.058, -1.86], [-5.2, 0.058, -1.86], [-6.5, 0.058, -1.86], [-6.82, 0.058, -1.82], [-6.88, 0.058, -1.7], [-6.88, 0.058, -1.2], [-6.88, 0.058, -0.66], [ends.rack[0], ends.rack[1], ends.rack[2]]];
  G.pipe(pipeG, busPts, 0.03, L.tealPipe, { segments: 150, radialSegments: 10 });
  // raft branch
  const raftPts = [[-3.5, 0.058, -1.86], [-3.5, 0.058, -1.2], [-3.5, 0.058, 0.0], [-3.5, 0.058, 0.62], [-3.5, 0.066, 0.8], [-3.5, 0.082, 0.875], [ends.raft[0], ends.raft[1], ends.raft[2]]];
  G.pipe(pipeG, raftPts, 0.03, L.tealPipe, { segments: 60, radialSegments: 10 });
  // tomato branch
  G.pipe(pipeG, [[3.05, 0.058, -1.86], [3.05, 0.058, -2.4], [3.05, 0.058, -3.2], [3.05, 0.058, -3.7], [3.05, 0.062, -3.83], [ends.tomato[0], ends.tomato[1], ends.tomato[2]]], 0.03, L.tealPipe, { segments: 40, radialSegments: 10 });
  // right-edge line V2 → gutter riser, with tower tee
  const rightPts = [[7.92, 0.058, -1.58], [7.92, 0.058, -1.0], [7.92, 0.058, 0.12], [7.92, 0.058, 1.4], [7.92, 0.058, 2.5], [7.92, 0.058, 3.12], [7.92, 0.058, 3.3]];
  G.pipe(pipeG, rightPts, 0.03, L.tealPipe, { segments: 90, radialSegments: 10 });
  const towerPts = [[7.92, 0.058, 0.12], [7.8, 0.058, 0.12], [7.69, 0.068, 0.12], [7.6, 0.11, 0.12], [7.565, 0.2, 0.12], [7.55, 0.33, 0.12], [7.49, 0.36, 0.12], [7.41, 0.36, 0.12]];
  G.pipe(pipeG, towerPts, 0.026, L.tealPipe, { segments: 26, radialSegments: 10 });
  G.cyl(pipeG, 0.036, 0.036, 0.055, M.plasticOrange, [7.41, 0.36, 0.12], { rotZ: PI / 2, segments: 14 });
  // return line along the far right: gutter return tank → platform drain grate
  const retPts = [[7.36, 0.25, 3.84], [7.52, 0.16, 3.9], [7.74, 0.075, 3.9], [7.95, 0.058, 3.82], [8.06, 0.058, 3.66], [8.08, 0.058, 3.4], [8.08, 0.058, 2.2], [8.08, 0.058, 0.6], [8.08, 0.058, -1.0], [8.08, 0.058, -1.62], [8.05, 0.075, -1.84], [7.99, 0.14, -1.96], [7.95, 0.27, -2.04], [7.93, 0.315, -2.1], [7.9, 0.3, -2.13]];
  G.pipe(pipeG, retPts, 0.024, L.darkPipe, { segments: 120, radialSegments: 10 });
  G.cyl(pipeG, 0.04, 0.04, 0.05, M.plasticOrange, [8.07, 0.075, 3.62], { segments: 14 });
  k.sign(pipeG, { title: 'ВОЗВРАТ · RETURN LINE', titleSize: 58 }, 0.52, 0.05, [8.2, 0.007, 2.3], [-PI / 2, 0, PI / 2], { bg: '#1e2524', fg: '#f1eadc', accent: '#3cc9bf', w: 620, h: 60, border: false, glow: 0.28 });
  k.sign(pipeG, { title: 'ПОДАЧА · FEED BUS', titleSize: 58 }, 0.52, 0.05, [1.2, 0.007, -1.75], [-PI / 2, 0, 0], { bg: '#1e2524', fg: '#f1eadc', accent: '#ffb45e', w: 620, h: 60, border: false, glow: 0.28 });
  // tees + ID collars + saddle clamps
  k.rods(pipeG, M.plasticOrange, [
    [0.042, 0.075, -3.5, 0.058, -1.86, 0, PI / 2, 0], [0.042, 0.075, 3.05, 0.058, -1.86, 0, PI / 2, 0], [0.042, 0.075, 7.92, 0.058, 0.12, 0, 0, 0],
    [0.038, 0.055, 7.2, 0.44, -2.14, 0, 0, PI / 2], [0.038, 0.055, 7.1, 0.44, -2.14, 0, 0, PI / 2],
  ]);
  const collarsA = [], collarsB = [], clamps = [];
  for (const cx2 of [6.76, 5.62, 4.42, 3.3, 2.12, 1.62, 0.62, -0.2, -1.14, -2.08, -2.94, -3.98, -4.86, -5.76, -6.44]) {
    collarsA.push([0.042, 0.03, cx2, 0.058, -1.86, 0, 0, PI / 2]);
  }
  for (const cx2 of [6.2, 4.96, 3.9, 2.48, 1.02, -0.66, -1.6, -2.5, -4.42, -5.32, -6.12]) clamps.push([0.09, 0.035, 0.062, cx2, 0.024, -1.86]);
  for (const cz2 of [-1.2, 0.66, 1.76, 2.62]) {
    collarsB.push([0.042, 0.03, 7.92, 0.058, cz2, PI / 2, 0, 0]);
    clamps.push([0.062, 0.035, 0.09, 7.92, 0.024, cz2 + 0.22]);
  }
  for (const cz2 of [2.9, 1.4, -0.3, -1.2]) collarsA.push([0.038, 0.03, 8.08, 0.058, cz2, PI / 2, 0, 0]);
  k.rods(pipeG, M.plasticOrange, collarsA);
  k.rods(pipeG, L.cream, collarsB);
  k.bars(pipeG, M.metalDark, clamps);
  k.bolts(pipeG, clamps.flatMap(([w2, h2, d2, x2, y2, z2]) => [x2, y2 + 0.02, z2, 'y', 0.7]), M.metalLight);
  // floor flow arrows
  for (const ax of [6.2, 4.6, 3.7, 2.3, 0.3, -1.7, -3.0, -4.5, -5.9]) k.arrow(pipeG, ax, -1.67, PI, 0.95, 0.0072);
  for (const az of [-0.6, 0.9, 1.7, 2.7]) k.arrow(pipeG, 7.76, az, -PI / 2, 0.95, 0.0072);
  k.arrow(pipeG, 2.9, -2.7, PI / 2, 0.95, 0.0072);
  k.arrow(pipeG, 2.9, -3.4, PI / 2, 0.95, 0.0072);
  k.arrow(pipeG, 4.0, 3.03, PI / 2, 0.9, 0.0072);
  // floor markings + shadows
  G.plane(pipeG, 2.16, 0.07, L.hazard, [7.09, 0.0045, -1.94], { rot: [-PI / 2, 0, 0], cast: false, receive: true });
  G.plane(pipeG, 2.3, 0.07, L.hazard, [5.975, 0.0045, -3.22], { rot: [-PI / 2, 0, PI / 2], cast: false, receive: true });
  G.contactShadow(pipeG, 2.7, 3.0, [7.09, 0, -3.24], 0.46);
  G.contactShadow(pipeG, 1.5, 1.2, [7.02, 0, -1.9], 0.3);

  // --- running light pulses along the supply lines ----------------------------------------
  const flowDefs = [
    { pts: [[7.06, 0.44, -2.14], [7.06, 0.38, -2.11], [7.06, 0.28, -2.085], [7.05, 0.15, -2.02], [7.04, 0.062, -1.93], [7.02, 0.058, -1.87], [6.6, 0.058, -1.86], [5.2, 0.058, -1.86], [3.05, 0.058, -1.86], [1.2, 0.058, -1.86], [-0.8, 0.058, -1.86], [-3.5, 0.058, -1.86], [-5.2, 0.058, -1.86], [-6.5, 0.058, -1.86], [-6.82, 0.058, -1.82], [-6.88, 0.058, -1.7], [-6.88, 0.058, -1.2], [-6.88, 0.058, -0.66], [-6.89, 0.062, -0.5], [-6.9, 0.1, -0.43]], n: 4, speed: 0.86 },
    { pts: [[-3.5, 0.058, -1.86], [-3.5, 0.058, -1.2], [-3.5, 0.058, 0.0], [-3.5, 0.058, 0.62], [-3.5, 0.066, 0.8], [-3.5, 0.085, 0.878], [-3.5, 0.13, 0.96], [-3.5, 0.5, 1.018], [-3.5, 0.9, 1.04], [-3.5, 0.985, 1.15], [-3.5, 0.94, 1.3]], n: 2, speed: 0.52 },
    { pts: [[3.05, 0.058, -1.86], [3.05, 0.058, -2.4], [3.05, 0.058, -3.2], [3.05, 0.058, -3.7], [3.06, 0.062, -3.84], [3.12, 0.06, -3.845], [3.18, 0.16, -3.82], [3.19, 0.5, -3.81], [3.19, 0.8, -3.82], [3.24, 0.88, -3.9], [3.33, 0.85, -3.95], [3.44, 0.79, -3.94], [3.62, 0.757, -3.935]], n: 2, speed: 0.56 },
    { pts: [[7.2, 0.44, -2.14], [7.205, 0.36, -2.1], [7.235, 0.28, -2.05], [7.29, 0.2, -2.0], [7.4, 0.12, -1.94], [7.56, 0.07, -1.89], [7.74, 0.058, -1.82], [7.86, 0.058, -1.72], [7.92, 0.058, -1.58], [7.92, 0.058, -1.0], [7.92, 0.058, 0.12], [7.92, 0.058, 1.4], [7.92, 0.058, 2.5], [7.92, 0.058, 3.12], [7.92, 0.062, 3.3], [7.87, 0.062, 3.4], [7.75, 0.075, 3.5], [7.63, 0.16, 3.54], [7.6, 0.42, 3.54], [7.6, 1.0, 3.54], [7.6, 1.56, 3.54], [7.575, 1.605, 3.42], [7.525, 1.585, 3.22], [7.45, 1.56, 3.1]], n: 4, speed: 0.9 },
    { pts: [[7.92, 0.058, 0.4], [7.92, 0.058, 0.12], [7.8, 0.058, 0.12], [7.69, 0.068, 0.12], [7.6, 0.11, 0.12], [7.565, 0.2, 0.12], [7.55, 0.33, 0.12], [7.49, 0.36, 0.12], [7.42, 0.36, 0.12]], n: 2, speed: 0.55 },
    { pts: [[6.74, 0.52, -2.585], [6.8, 0.52, -2.56], [6.9, 0.575, -2.45], [6.965, 0.585, -2.34], [6.98, 0.545, -2.24], [6.995, 0.47, -2.17], [7.02, 0.44, -2.14], [7.2, 0.44, -2.14], [7.4, 0.44, -2.14]], n: 2, speed: 0.62 },
  ];
  let pulseCount = 0;
  const flowCurves = [];
  for (const fd of flowDefs) {
    const curve = new THREE.CatmullRomCurve3(fd.pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.32);
    const len = curve.getLength();
    for (let i = 0; i < fd.n; i += 1) flowCurves.push({ curve, phase: i / fd.n, rate: fd.speed / len, idx: pulseCount++ });
  }
  const pulseMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), L.pulse, pulseCount);
  pulseMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  pulseMesh.frustumCulled = false;
  pulseMesh.castShadow = false;
  pulseMesh.visible = false;
  pipeG.add(pulseMesh);

  k.bolts(pumpG, bolts, M.metalLight);

  // --- animation ---------------------------------------------------------------------------
  let active = 0, spin = 0, doseH = 0.34;
  const dummy = new THREE.Object3D();
  k.updates.push((dt, time, st) => {
    const on = !!(st && st.pumpActive);
    active += ((on ? 1 : 0) - active) * Math.min(1, dt * 3.4);
    spin += dt * (0.7 + active * 15);
    wheel.rotation.z = -spin;
    periRotor.rotation.z = spin * 0.8;
    const jit = active * (Math.sin(time * 17) * 0.06 + Math.sin(time * 29 + 1) * 0.03);
    needle.rotation.z = -1.95 + active * (1.04 + Math.sin(time * 2.2) * 0.05 + jit);
    const env = (st && st.env) || {};
    const frac = Math.max(0, Math.min(1, ((typeof env.water === 'number' ? env.water : 74.6) - 40) / 60));
    tanks.forEach((tk, i) => {
      const target = tk.base + 0.34 * frac + active * 0.035;
      tk.h += (target - tk.h) * Math.min(1, dt * 1.3);
      tk.liq.scale.y = tk.h;
      tk.liq.position.y = 0.37 + tk.h / 2;
      tk.top.position.y = 0.37 + tk.h + Math.sin(time * 1.25 + i * 1.7) * (0.004 + active * 0.005);
      tk.liq.material.emissiveIntensity = tk.baseEm + 0.1 * Math.sin(time * 0.9 + i) + active * 0.5 + (on ? 0.1 * Math.sin(time * 6 + i) : 0);
      tk.topMat.emissiveIntensity = 0.7 + 0.12 * Math.sin(time * 1.4 + i) + active * 0.7;
    });
    doseH += ((0.3 + 0.16 * frac + active * 0.02) - doseH) * Math.min(1, dt * 1.6);
    doseLiq.scale.y = doseH;
    doseLiq.position.y = 0.35 + doseH / 2;
    doseTop.position.y = 0.35 + doseH;
    L.liqBlue.emissiveIntensity = 0.7 + active * 0.65;
    doseTopMat.emissiveIntensity = 0.7 + active * 0.7;
    for (let i = 0; i < DB; i += 1) {
      const b = doseBubs[i];
      const f = (time * (0.22 + active * 0.8) * b.sp + b.ph) % 1;
      dummy.position.set(dx + b.dx * (0.35 + 0.6 * f), 0.37 + f * Math.max(0.05, doseH - 0.02), dz + b.dz * (0.35 + 0.6 * f));
      dummy.scale.setScalar(b.r * (0.5 + 0.5 * Math.abs(Math.sin(time * 3 + i))) * (0.3 + 0.7 * active));
      dummy.updateMatrix();
      doseBubMesh.setMatrixAt(i, dummy.matrix);
    }
    doseBubMesh.instanceMatrix.needsUpdate = true;
    sLeds[0].material.emissiveIntensity = 2.2 + 0.3 * Math.sin(time * 1.6);
    sLeds[1].material.emissiveIntensity = on ? 0.3 + 2.5 * (0.5 + 0.5 * Math.sin(time * 5.2)) : 0.22 + 0.35 * (0.5 + 0.5 * Math.sin(time * 0.8));
    sLeds[2].material.emissiveIntensity = on ? 0.3 + 2.6 * (0.5 + 0.5 * Math.sin(time * 4.1 + 1.0)) : 0.18 + 0.32 * (0.5 + 0.5 * Math.sin(time * 0.6));
    // flow pulses (only while the pump runs; scaled by the smoothed activity)
    pulseMesh.visible = active > 0.02;
    if (pulseMesh.visible) {
      L.pulse.opacity = 0.9 * active;
      for (const fc of flowCurves) {
        const u = ((time * fc.rate + fc.phase) % 1 + 1) % 1;
        const pt = fc.curve.getPointAt(u);
        const sc = 0.03 * (0.55 + 0.45 * Math.sin(PI * u)) * (0.55 + 0.45 * active);
        dummy.position.copy(pt);
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        pulseMesh.setMatrixAt(fc.idx, dummy.matrix);
      }
      pulseMesh.instanceMatrix.needsUpdate = true;
    }
  });

  return { group, pumpGroup: pumpG };
}
