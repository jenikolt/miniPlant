// MINIPLANT — left-wall installation: AERO-MIST humidifier (interactive 'mist') and wall decor.
// Wall inner surface is at x ≈ -8.24; every mount faces +x. Group origin = room origin.

import * as THREE from 'three';
import * as G from '../core/geometry.js';
import * as TX from '../core/textures.js';
import { HUMIDIFIER } from '../layout.js';
import { createKit, addPlate, addDecal } from './props-tools.js';

const WALL = -8.24;

// ---------------------------------------------------------------------------
// AERO-MIST humidifier display (live RH readout, pulsing emissive)
// ---------------------------------------------------------------------------
function drawHumidScreen(canvas, value, line, boost) {
  const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  ctx.fillStyle = '#051b1c'; ctx.fillRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, 'rgba(95,226,255,0.22)'); g.addColorStop(0.6, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 4) { ctx.fillStyle = 'rgba(0,0,0,0.13)'; ctx.fillRect(0, y, w, 1); }
  TX.label(ctx, 'ВЛАЖНОСТЬ · RH', 22, 26, { size: 17, weight: 700, color: 'rgba(169,242,200,0.78)', spacing: 1.8 });
  TX.label(ctx, value, 20, 100, { size: 74, weight: 800, color: '#8fe7ff', family: "'Unbounded', sans-serif" });
  TX.label(ctx, line, 24, 162, { size: 18, weight: 700, color: boost ? '#ffcf7a' : '#a9f2c8', spacing: 1.4 });
  [0.35, 0.55, 0.72, 0.9, 0.64].forEach((v, i) => {
    const bh = 62 * v, x = 292 + i * 16;
    ctx.fillStyle = 'rgba(143,231,255,0.18)'; ctx.fillRect(x, 48, 9, 62);
    ctx.fillStyle = boost ? '#ffcf7a' : '#5fe2ff'; TX.rr(ctx, x, 110 - bh, 9, bh, 3); ctx.fill();
  });
  ctx.fillStyle = boost ? '#ffcf7a' : '#5fe2ff'; ctx.beginPath(); ctx.arc(214, 92, 5, 0, Math.PI * 2); ctx.fill();
}

// ---------------------------------------------------------------------------
// Humidifier — cream rounded body on a dark wall plate, local +x = out of wall.
// Local origin = HUMIDIFIER.pos = [-8.27, 2.55, 3.22] (back-centre of the unit).
// ---------------------------------------------------------------------------
export function buildHumidifier(mats) {
  const group = new THREE.Group();
  group.name = 'prop-humidifier';
  group.position.set(HUMIDIFIER.pos[0], HUMIDIFIER.pos[1], HUMIDIFIER.pos[2]);
  const k = createKit(mats, 'humidifier');

  // wall plate, bolts, support ledge
  k.rbox(0.022, 0.88, 0.82, 0.008, mats.metalDark, [0.018, 0, 0]);
  for (const y of [-0.42, 0.42]) for (const z of [-0.385, 0.385]) {
    k.cyl(0.015, 0.015, 0.016, mats.metalLight, [0.036, y, z], { rot: [0, 0, Math.PI / 2], segments: 10 });
  }
  k.box(0.22, 0.022, 0.62, mats.metalDark, [0.125, -0.412, 0]);

  // main shell + cream front bezel + deep-teal panel
  k.rbox(0.26, 0.8, 0.76, 0.075, mats.plasticWhite, [0.165, 0, 0], { segments: 6 });
  k.rbox(0.03, 0.78, 0.72, 0.055, mats.plasticCream, [0.3, 0, 0], { segments: 5 });
  k.rbox(0.018, 0.335, 0.64, 0.03, mats.plasticTeal, [0.312, 0.175, 0], { segments: 5 });
  k.box(0.006, 0.008, 0.58, mats.metalCream, [0.3215, 0.03, -0.005]);
  for (const z of [-0.275, 0.275]) k.cyl(0.007, 0.007, 0.006, mats.metalCream, [0.322, 0.03, z], { rot: [0, 0, Math.PI / 2], segments: 8 });

  // --- fan: dark well, static grille, animated rotor ---
  const fy = 0.19, fz = 0.145;
  k.cyl(0.12, 0.12, 0.012, mats.plasticDark, [0.323, fy, fz], { rot: [0, 0, Math.PI / 2], segments: 36 });
  k.torus(0.125, 0.013, mats.metalCream, [0.342, fy, fz], { rot: [0, Math.PI / 2, 0], radialSeg: 10, tubularSeg: 44 });
  k.torus(0.086, 0.0045, mats.metalDark, [0.345, fy, fz], { rot: [0, Math.PI / 2, 0], radialSeg: 6, tubularSeg: 36 });
  k.torus(0.047, 0.006, mats.metalCream, [0.345, fy, fz], { rot: [0, Math.PI / 2, 0], radialSeg: 6, tubularSeg: 28 });
  for (const a of [0, Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4]) {
    k.box(0.006, 0.252, 0.009, mats.metalCream, [0.3445, fy, fz], { rot: [a + 0.2, 0, 0] });
  }
  k.cyl(0.03, 0.03, 0.018, mats.metalDark, [0.348, fy, fz], { rot: [0, 0, Math.PI / 2], segments: 20 });
  k.cyl(0.016, 0.018, 0.012, mats.metalCream, [0.36, fy, fz], { rot: [0, 0, Math.PI / 2], segments: 16 });
  for (const a of [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4]) {
    k.cyl(0.011, 0.011, 0.009, mats.metalDark, [0.322, fy + Math.cos(a) * 0.152, fz + Math.sin(a) * 0.152], { rot: [0, 0, Math.PI / 2], segments: 10 });
  }
  const rotor = new THREE.Group();
  rotor.name = 'humidifier-rotor';
  rotor.position.set(0.3335, fy, fz);
  const rk = createKit(mats, 'rotor');
  for (let i = 0; i < 5; i += 1) {
    const a = (i * Math.PI * 2) / 5 + 0.35;
    rk.box(0.007, 0.088, 0.038, mats.metalLight, [0, Math.cos(a) * 0.064, Math.sin(a) * 0.064], { rot: [a, 0.55, 0] });
  }
  rk.cyl(0.026, 0.026, 0.016, mats.metalLight, [0, 0, 0], { rot: [0, 0, Math.PI / 2], segments: 16 });
  rk.flush(rotor);

  // --- teal panel right side: readout, printed logo, LEDs, buttons ---
  k.rbox(0.014, 0.098, 0.175, 0.012, mats.plasticDark, [0.323, 0.262, -0.17]);
  const scrCanvas = document.createElement('canvas');
  scrCanvas.width = 384; scrCanvas.height = 200;
  drawHumidScreen(scrCanvas, '68%', 'AERO-MIST · ON', false);
  const scrTex = new THREE.CanvasTexture(scrCanvas);
  scrTex.colorSpace = THREE.SRGBColorSpace; scrTex.anisotropy = 8;
  const scrMat = new THREE.MeshStandardMaterial({ map: scrTex, emissive: 0xffffff, emissiveMap: scrTex, emissiveIntensity: 0.95, roughness: 0.32, metalness: 0.08 });
  const screen = G.add(group, new THREE.PlaneGeometry(0.155, 0.082), scrMat, [0.3308, 0.262, -0.17], { rot: [0, Math.PI / 2, 0], cast: false, receive: false, renderOrder: 3, name: 'humidifier-screen' });
  void screen;
  const ledZ = [-0.22, -0.15];
  const ledMats = [mats.ledCyan, mats.ledGreen];
  ledZ.forEach((z, i) => {
    k.cyl(0.018, 0.018, 0.009, mats.metalDark, [0.324, 0.112, z], { rot: [0, 0, Math.PI / 2], segments: 14 });
    k.cyl(0.011, 0.011, 0.017, ledMats[i], [0.334, 0.112, z], { rot: [0, 0, Math.PI / 2], segments: 14 });
  });
  for (const [z, mat] of [[-0.215, mats.plasticCream], [-0.125, mats.metalCream]]) {
    k.cyl(0.024, 0.024, 0.007, mats.metalDark, [0.3245, 0.062, z], { rot: [0, 0, Math.PI / 2], segments: 16 });
    k.cyl(0.019, 0.021, 0.016, mat, [0.334, 0.062, z], { rot: [0, 0, Math.PI / 2], segments: 16 });
  }

  // --- water tank: dark frame, blue water, bubbles, glass, cream lips, level ticks ---
  k.rbox(0.022, 0.225, 0.5, 0.03, mats.plasticDark, [0.313, -0.235, 0.04]);
  k.box(0.01, 0.125, 0.4, mats.liquidBlue, [0.326, -0.254, 0.04]);
  k.box(0.014, 0.006, 0.4, mats.bubble, [0.327, -0.1905, 0.04]);
  for (const [yy, zz, rr] of [[-0.29, 0.12, 0.009], [-0.264, 0.02, 0.007], [-0.236, 0.2, 0.008], [-0.216, -0.08, 0.006], [-0.3, -0.06, 0.006], [-0.25, 0.14, 0.005], [-0.204, 0.1, 0.006], [-0.276, 0.22, 0.005]]) {
    k.sphere(rr, mats.bubble, [0.3315, yy, zz], { widthSeg: 8, heightSeg: 6 });
  }
  k.box(0.007, 0.205, 0.47, mats.glassThick, [0.337, -0.235, 0.04]);
  k.box(0.018, 0.022, 0.502, mats.plasticCream, [0.34, -0.1335, 0.04]);
  k.box(0.018, 0.022, 0.502, mats.plasticCream, [0.34, -0.3365, 0.04]);
  k.box(0.018, 0.181, 0.022, mats.plasticCream, [0.34, -0.235, -0.201]);
  k.box(0.018, 0.181, 0.022, mats.plasticCream, [0.34, -0.235, 0.281]);
  for (const [yy, len] of [[-0.302, 0.034], [-0.276, 0.02], [-0.25, 0.028], [-0.224, 0.02], [-0.198, 0.034], [-0.172, 0.02]]) {
    k.box(0.004, 0.0045, len, mats.plasticCream, [0.3455, yy, 0.248]);
  }

  // --- top plumbing: brass compression fitting, copper riser to wall flange, mist nozzle ---
  k.cyl(0.042, 0.042, 0.05, mats.brass, [0.1, 0.43, 0.2], { segments: 18 });
  k.cyl(0.048, 0.048, 0.018, mats.brass, [0.1, 0.462, 0.2], { segments: 6 });
  k.pipe([[0.1, 0.47, 0.2], [0.088, 0.5, 0.2], [0.088, 0.62, 0.2], [0.088, 1.4, 0.2], [0.088, 2.0, 0.2], [0.08, 2.1, 0.2], [0.058, 2.17, 0.2], [0.032, 2.17, 0.2]], 0.024, mats.copper, { segments: 64, radialSegments: 12, tension: 0.2 });
  k.cyl(0.062, 0.062, 0.016, mats.brass, [0.048, 2.17, 0.2], { rot: [0, 0, Math.PI / 2], segments: 20 });
  k.cyl(0.009, 0.009, 0.014, mats.metalLight, [0.064, 2.205, 0.2], { rot: [0, 0, Math.PI / 2], segments: 8 });
  k.cyl(0.009, 0.009, 0.014, mats.metalLight, [0.064, 2.135, 0.2], { rot: [0, 0, Math.PI / 2], segments: 8 });
  for (const yy of [0.75, 1.55]) {
    k.torus(0.031, 0.009, mats.metalDark, [0.088, yy, 0.2], { rot: [Math.PI / 2, 0, 0], radialSeg: 8, tubularSeg: 18 });
    k.box(0.075, 0.022, 0.05, mats.metalDark, [0.062, yy, 0.2]);
    k.cyl(0.009, 0.009, 0.016, mats.metalLight, [0.034, yy, 0.2], { rot: [0, 0, Math.PI / 2], segments: 8 });
  }
  k.cyl(0.05, 0.056, 0.045, mats.plasticTeal, [0.2, 0.418, -0.16], { segments: 20 });
  k.torus(0.04, 0.011, mats.plasticTeal, [0.205, 0.455, -0.16], { rot: [Math.PI / 2, 0, 0], radialSeg: 8, tubularSeg: 20 });
  k.cyl(0.028, 0.036, 0.075, mats.brass, [0.222, 0.498, -0.16], { rot: [0, 0, -0.32], segments: 20 });
  k.cyl(0.031, 0.031, 0.014, mats.metalDark, [0.234, 0.534, -0.16], { rot: [0, 0, -0.32], segments: 20 });
  k.cyl(0.022, 0.022, 0.006, mats.bubble, [0.2358, 0.5405, -0.16], { rot: [0, 0, -0.32], segments: 18 });

  // side (+z) vent slats and service sticker, top caution sticker
  k.rbox(0.105, 0.115, 0.012, 0.01, mats.plasticTeal, [0.165, 0.097, 0.379]);
  for (let i = 0; i < 4; i += 1) k.box(0.1, 0.009, 0.012, mats.metalDark, [0.165, 0.058 + i * 0.026, 0.383]);

  // --- cable trunking, junction box, drop cable, wall socket ---
  k.rbox(0.046, 0.9, 0.075, 0.012, mats.plasticCream, [0.055, -0.85, 0.26]);
  k.box(0.004, 0.9, 0.009, mats.plasticDark, [0.0795, -0.85, 0.26]);
  k.rbox(0.08, 0.135, 0.145, 0.02, mats.plasticCream, [0.07, -1.36, 0.26]);
  k.box(0.012, 0.1, 0.11, mats.metalCream, [0.112, -1.36, 0.26]);
  for (const y of [-1.402, -1.318]) for (const z of [0.215, 0.305]) k.cyl(0.006, 0.006, 0.008, mats.metalDark, [0.12, y, z], { rot: [0, 0, Math.PI / 2], segments: 8 });
  k.cyl(0.009, 0.009, 0.014, mats.ledGreen, [0.122, -1.325, 0.225], { rot: [0, 0, Math.PI / 2], segments: 10 });
  k.pipe([[0.06, -1.43, 0.26], [0.058, -1.52, 0.255], [0.068, -1.7, 0.245], [0.06, -1.9, 0.25], [0.06, -1.98, 0.25]], 0.011, mats.plasticDark, { segments: 24, radialSegments: 8 });
  k.rbox(0.065, 0.14, 0.12, 0.016, mats.metalDark, [0.064, -2.06, 0.26]);
  k.rbox(0.02, 0.1, 0.085, 0.008, mats.plasticOrange, [0.105, -2.06, 0.26]);
  for (const y of [-2.092, -2.028]) k.cyl(0.007, 0.007, 0.01, mats.metalLight, [0.118, y, 0.282], { rot: [0, 0, Math.PI / 2], segments: 8 });

  group.add(rotor);
  k.flush(group);

  // --- printed plates & stickers ---
  addDecal(group, { w: 256, h: 256, title: 'H2O', sub: 'DI WATER', footnote: '4.0 L · AERO-MIST', accent: '#2c7f86', bg: '#f1eadb', fg: '#16302f', muted: '#5d6f69', titleSize: 88, align: 'center' }, 0.125, 0.125, { pos: [0.3175, -0.235, -0.283], rot: [0, Math.PI / 2, 0], glow: 0.02 });
  addDecal(group, { w: 1024, h: 180, title: 'AERO-MIST · УВЛАЖНИТЕЛЬ', sub: 'ULTRASONIC HUMIDIFIER · 4.0 L', footnote: 'MODEL H-04 · ARES-04 · SOL 47', accent: '#2c7f86', bg: '#f3ecdc', fg: '#16302f', muted: '#57625e', titleSize: 50, align: 'center' }, 0.6, 0.105, { pos: [0.3166, -0.058, 0], rot: [0, Math.PI / 2, 0], glow: 0.025 });
  addDecal(group, { w: 640, h: 320, title: 'CAUTION', sub: 'НЕ НАКРЫВАТЬ · HOT SURFACE', footnote: 'ПАР · 48 °C · H-04', accent: '#1b1916', bg: '#f2ae3d', fg: '#1b1916', muted: '#3a2a18', titleSize: 68, align: 'center' }, 0.105, 0.052, { pos: [0.165, 0.4012, -0.14], rot: [-Math.PI / 2, 0, 0], glow: 0.02 });
  addDecal(group, { w: 480, h: 320, title: 'SOL 47', sub: 'SERVICE · H2O', footnote: 'H-04 · ARES-04', accent: '#ff7a3a', bg: '#f1eadb', fg: '#16302f', muted: '#57625e', titleSize: 78, align: 'center' }, 0.092, 0.061, { pos: [0.165, -0.05, 0.3812], glow: 0.02 });

  // --- live update: fan spin (faster when mistBoost), readout refresh and pulse ---
  let fanVel = 5.2, since = 9, lastKey = '';
  function update(dt, time, state) {
    const boost = !!(state && state.mistBoost);
    const d = Math.min(0.05, Math.max(0, dt || 0));
    fanVel += ((boost ? 15.5 : 5.2) - fanVel) * Math.min(1, d * 2.6);
    rotor.rotation.x -= fanVel * d;
    since += d;
    if (since > 0.22) {
      since = 0;
      const rh = state && state.env ? state.env.humidity : 68.4;
      const value = Math.round(rh) + '%';
      const line = boost ? 'BOOST · ТУМАН' : 'AERO-MIST · ON';
      const key = value + '|' + line;
      if (key !== lastKey) {
        lastKey = key;
        drawHumidScreen(scrCanvas, value, line, boost);
        scrTex.needsUpdate = true;
      }
    }
    scrMat.emissiveIntensity = 0.95 + 0.14 * Math.sin((time || 0) * 2.1) + (boost ? 0.22 : 0);
  }
  return { group, update, rotor, screen };
}

// ---------------------------------------------------------------------------
// Wall canvas art: BIO-4 protocol poster, shift checklist, embroidered apron, ID badge
// ---------------------------------------------------------------------------
function makeBioPoster() {
  return TX.makeTexture(768, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#efe6d3'; ctx.fillRect(0, 0, w, h);
    const gr = ctx.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, 'rgba(255,255,255,0.24)'); gr.addColorStop(0.55, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(92,64,34,0.22)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1c3333'; ctx.lineWidth = 10; ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = 'rgba(44,127,134,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(36, 36, w - 72, h - 72);
    TX.label(ctx, 'ARES-04 · ОРАНЖЕРЕЯ «УТОПИЯ»', 56, 76, { size: 20, weight: 700, color: '#2c5a5c', spacing: 2.2 });
    TX.label(ctx, 'ПЛАКАТ 04 / 12', w - 56, 76, { size: 20, weight: 700, color: '#c94e22', align: 'right', spacing: 2 });
    ctx.fillStyle = '#1c3333'; ctx.fillRect(56, 96, w - 112, 3);
    TX.label(ctx, 'ПРОТОКОЛ', 56, 176, { size: 92, weight: 800, color: '#162b2b', family: "'Unbounded', sans-serif", spacing: 1 });
    ctx.fillStyle = '#ff7a3a'; ctx.fillRect(56, 236, 352, 86);
    TX.label(ctx, 'БИО-4', 76, 279, { size: 78, weight: 800, color: '#162b2b', family: "'Unbounded', sans-serif" });
    TX.label(ctx, 'БИОЛОГИЧЕСКИЙ КОНТУР', 434, 256, { size: 19, weight: 700, color: '#1c3333', spacing: 1.6 });
    TX.label(ctx, 'РЕГЛАМЕНТ СМЕНЫ', 434, 286, { size: 19, weight: 700, color: '#1c3333', spacing: 1.6 });
    TX.label(ctx, '3 КОНТУРА · 24 Ч · 9 КУЛЬТУР', 434, 314, { size: 15, weight: 500, color: '#6b6458', spacing: 1.4 });
    // three pictogram badges: plant / drop / light
    const icon = (kind, x, y, col) => {
      ctx.save(); ctx.translate(x, y); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (kind === 'plant') {
        ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 42); ctx.quadraticCurveTo(-4, 12, 0, -18); ctx.stroke();
        ctx.save(); ctx.translate(-25, -8); ctx.rotate(-0.55); ctx.beginPath(); ctx.ellipse(0, 0, 30, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.save(); ctx.translate(25, 5); ctx.rotate(0.55); ctx.beginPath(); ctx.ellipse(0, 0, 28, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.beginPath(); ctx.ellipse(0, -36, 13, 24, 0, 0, Math.PI * 2); ctx.fill();
      } else if (kind === 'drop') {
        ctx.beginPath(); ctx.moveTo(0, -46); ctx.bezierCurveTo(38, -2, 34, 44, 0, 44); ctx.bezierCurveTo(-34, 44, -38, -2, 0, -46); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(-8, 12, 18, 0.4, 1.9); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
        for (let k = 0; k < 8; k += 1) {
          const a = (k * Math.PI) / 4; ctx.lineWidth = 7; ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 28, Math.sin(a) * 28); ctx.lineTo(Math.cos(a) * 41, Math.sin(a) * 41); ctx.stroke();
        }
      }
      ctx.restore();
    };
    const badges = [
      ['plant', 170, '#3c9a6d', '#dcebdc', 'РАСТЕНИЕ', 'ФОТОСИНТЕЗ', '9 КУЛЬТУР · 24 Ч'],
      ['drop', 384, '#2c8fa8', '#d8e9ec', 'ВОДА', 'RH 82–86%', 'КОНТУР ТУМАНА H-04'],
      ['light', 598, '#c9782a', '#f1e2c8', 'СВЕТ', '16 Ч / СУТКИ', '450–660 НМ · PPFD 612'],
    ];
    for (const [kind, x, col, bg, l1, l2, l3] of badges) {
      const cy = 424;
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x, cy, 78, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, cy, 78, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([3, 8]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, cy, 64, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      icon(kind, x, cy, col);
      TX.label(ctx, l1, x, cy + 112, { size: 24, weight: 800, color: '#162b2b', align: 'center', family: "'Unbounded', sans-serif" });
      TX.label(ctx, l2, x, cy + 142, { size: 17, weight: 700, color: col, align: 'center', spacing: 1.2 });
      TX.label(ctx, l3, x, cy + 168, { size: 12, weight: 500, color: '#6b6458', align: 'center', spacing: 1.1 });
    }
    // four shift rules
    ctx.strokeStyle = 'rgba(28,51,51,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(56, 612); ctx.lineTo(w - 56, 612); ctx.stroke();
    const steps = [
      ['01', 'СВЕРИТЬ pH 6.0–6.3 И EC 1.6–2.0', 'КОНТУР ПИТАНИЯ A/B · ДОЛИВ 1:100'],
      ['02', 'ПРОВЕРИТЬ ТУМАН: RH 82–86%', 'УВЛАЖНИТЕЛЬ AERO-MIST H-04'],
      ['03', 'ЗАФИКСИРОВАТЬ ПРИРОСТ БИОМАССЫ', 'ЖУРНАЛ СМЕНЫ · SOL 47'],
      ['04', 'ПЕРЕДАТЬ СМЕНУ ПО ЖУРНАЛУ', 'ПОДПИСЬ ОПЕРАТОРА · ВРЕМЯ'],
    ];
    steps.forEach((s, i) => {
      const y = 654 + i * 56;
      ctx.fillStyle = '#162b2b'; ctx.beginPath(); ctx.arc(78, y - 2, 20, 0, Math.PI * 2); ctx.fill();
      TX.label(ctx, s[0], 78, y, { size: 17, weight: 800, color: '#f3ecdc', align: 'center', family: "'Unbounded', sans-serif" });
      TX.label(ctx, s[1], 112, y - 4, { size: 21, weight: 700, color: '#162b2b', spacing: 0.6 });
      TX.label(ctx, s[2], 112, y + 20, { size: 12, weight: 500, color: '#6b6458', spacing: 1.4 });
      if (i < steps.length - 1) { ctx.strokeStyle = 'rgba(28,51,51,0.18)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(112, y + 36); ctx.lineTo(w - 56, y + 36); ctx.stroke(); }
    });
    // footer strip, barcode, approval stamp
    ctx.fillStyle = '#162b2b'; ctx.fillRect(36, h - 122, w - 72, 44);
    TX.label(ctx, 'MINIPLANT · ARES-04 · БИОЛОГИЧЕСКИЙ ПРОТОКОЛ · РЕВ. 04', 56, h - 100, { size: 15, weight: 700, color: '#f3ecdc', spacing: 1.3 });
    let bx = 56;
    for (let i = 0; i < 34; i += 1) { const bw = 1 + ((i * 7) % 4); ctx.fillStyle = '#162b2b'; ctx.fillRect(bx, h - 184, bw, 34); bx += bw + 2; }
    TX.label(ctx, '4 670047 208704', 56, h - 138, { size: 10, weight: 600, color: '#6b6458', spacing: 1.2 });
    ctx.save(); ctx.translate(606, h - 164); ctx.rotate(-0.2); ctx.strokeStyle = '#c94e22'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.stroke();
    TX.label(ctx, 'ДОПУЩЕНО', 0, -8, { size: 15, weight: 800, color: '#c94e22', align: 'center', family: "'Unbounded', sans-serif" });
    TX.label(ctx, 'БИО-4', 0, 14, { size: 17, weight: 800, color: '#c94e22', align: 'center', family: "'Unbounded', sans-serif" });
    ctx.restore();
    TX.label(ctx, 'ОТДЕЛ БИОРЕГЕНЕРАЦИИ · НЕ ВЫНОСИТЬ ИЗ ОРАНЖЕРЕИ', w / 2, h - 62, { size: 12, weight: 600, color: '#6b6458', align: 'center', spacing: 1.8 });
    // paper grain, creases, scuffs
    const rng = TX.mulberry32(404);
    for (let i = 0; i < 220; i += 1) { ctx.fillStyle = rng() > 0.5 ? '#ffffff' : '#3b2a18'; ctx.globalAlpha = 0.03 + rng() * 0.06; ctx.beginPath(); ctx.arc(rng() * w, rng() * h, 0.6 + rng() * 2.2, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(60,40,20,0.16)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(w / 2, 36); ctx.lineTo(w / 2 + 3, h - 36); ctx.moveTo(36, h / 2 + 22); ctx.lineTo(w - 36, h / 2 + 14); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
    for (let i = 0; i < 10; i += 1) { const x = 40 + rng() * (w - 80), y = 40 + rng() * (h - 80); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 20 + rng() * 50, y + (rng() - 0.5) * 8); ctx.stroke(); }
  });
}

function makeChecklist() {
  return TX.makeTexture(384, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f3ecdb'; ctx.fillRect(0, 0, w, h);
    for (let y = 96; y < h - 60; y += 34) { ctx.fillStyle = 'rgba(44,127,134,0.12)'; ctx.fillRect(24, y, w - 48, 1); }
    TX.label(ctx, 'СМЕННЫЙ ГРАФИК', 28, 46, { size: 27, weight: 800, color: '#17302f', family: "'Unbounded', sans-serif" });
    TX.label(ctx, 'SOL 47 · БРИГАДА «УТОПИЯ»', 28, 72, { size: 14, weight: 600, color: '#2c7f86', spacing: 1.4 });
    ctx.fillStyle = '#ff7a3a'; ctx.fillRect(28, 82, 70, 4);
    const rows = [['06:00', 'ПОЛИВ DWC / NFT', true], ['09:30', 'ТУМАН · RH 84%', true], ['12:00', 'pH / EC · ДОЛИВ A/B', true], ['15:00', 'ОСМОТР ТОМАТОВ', false], ['18:00', 'СВЕТ → ВЕГ · ЖУРНАЛ', false]];
    rows.forEach((r, i) => {
      const y = 122 + i * 40;
      ctx.strokeStyle = r[2] ? '#2f8f68' : '#b9582f'; ctx.lineWidth = 3; ctx.strokeRect(28, y - 12, 20, 20);
      if (r[2]) { ctx.beginPath(); ctx.moveTo(32, y - 2); ctx.lineTo(37, y + 4); ctx.lineTo(46, y - 8); ctx.stroke(); }
      TX.label(ctx, r[0], 62, y, { size: 16, weight: 700, color: '#2c7f86' });
      TX.label(ctx, r[1], 126, y, { size: 15, weight: 600, color: '#1b2b2a' });
    });
    ctx.save(); ctx.translate(66, 368); ctx.rotate(-0.07);
    TX.label(ctx, 'проверить сопло H-04!', 0, 0, { size: 19, weight: 700, color: '#c94e22' });
    ctx.strokeStyle = '#c94e22'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, 14); ctx.quadraticCurveTo(78, 24, 236, 10); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(28,51,51,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(28, 438); ctx.lineTo(150, 438); ctx.stroke();
    TX.label(ctx, 'ОПЕРАТОР', 28, 456, { size: 12, weight: 600, color: '#6b6458', spacing: 1.6 });
    ctx.strokeStyle = '#c94e22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(298, 446, 38, 0, Math.PI * 2); ctx.stroke();
    ctx.save(); ctx.translate(298, 446); ctx.rotate(-0.22);
    TX.label(ctx, 'СМЕНА', 0, -9, { size: 16, weight: 800, color: '#c94e22', align: 'center', family: "'Unbounded', sans-serif" });
    TX.label(ctx, 'B · 47', 0, 14, { size: 16, weight: 800, color: '#c94e22', align: 'center', family: "'Unbounded', sans-serif" });
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.07)'; ctx.fillRect(0, 0, w, 12);
  });
}

function makeApron() {
  return TX.makeTexture(512, 1024, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#d8622f'; ctx.lineWidth = 20;
    ctx.beginPath(); ctx.moveTo(168, 266); ctx.quadraticCurveTo(206, 110, 246, 42); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(344, 266); ctx.quadraticCurveTo(306, 110, 266, 42); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(246, 44); ctx.quadraticCurveTo(256, 12, 266, 44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(86, 406); ctx.quadraticCurveTo(42, 388, 8, 360); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(426, 406); ctx.quadraticCurveTo(470, 392, 504, 372); ctx.stroke();
    // cloth silhouette
    ctx.beginPath();
    ctx.moveTo(154, 262); ctx.quadraticCurveTo(256, 246, 358, 262); ctx.quadraticCurveTo(360, 330, 382, 372);
    ctx.quadraticCurveTo(436, 396, 442, 452); ctx.quadraticCurveTo(466, 700, 472, 972);
    ctx.quadraticCurveTo(472, 1004, 436, 1004); ctx.lineTo(76, 1004); ctx.quadraticCurveTo(40, 1004, 40, 972);
    ctx.quadraticCurveTo(46, 700, 70, 452); ctx.quadraticCurveTo(76, 396, 130, 372); ctx.quadraticCurveTo(152, 330, 154, 262);
    ctx.closePath();
    const cloth = ctx.createLinearGradient(40, 0, 472, 0);
    cloth.addColorStop(0, '#d9cfba'); cloth.addColorStop(0.18, '#ece3d1'); cloth.addColorStop(0.55, '#f1e9d8'); cloth.addColorStop(0.82, '#e2d8c4'); cloth.addColorStop(1, '#cbc0aa');
    ctx.fillStyle = cloth; ctx.fill();
    ctx.strokeStyle = '#b3a68e'; ctx.lineWidth = 4; ctx.stroke();
    // weave + folds
    ctx.save(); ctx.globalAlpha = 0.06; ctx.strokeStyle = '#5c5244'; ctx.lineWidth = 1;
    for (let y = 280; y < 1000; y += 7) { ctx.beginPath(); ctx.moveTo(48, y); ctx.lineTo(464, y); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(110,96,72,0.22)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(168, 470); ctx.quadraticCurveTo(156, 690, 150, 960); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(352, 480); ctx.quadraticCurveTo(368, 700, 380, 962); ctx.stroke();
    // hem stitch
    ctx.setLineDash([10, 8]); ctx.strokeStyle = 'rgba(140,124,98,0.8)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(66, 980); ctx.lineTo(446, 980); ctx.stroke(); ctx.setLineDash([]);
    // chest emblem: sprout + lettering
    ctx.strokeStyle = '#2f7d5c'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(256, 362); ctx.quadraticCurveTo(252, 332, 256, 304); ctx.stroke();
    ctx.fillStyle = '#3c9a6d';
    ctx.save(); ctx.translate(232, 324); ctx.rotate(-0.6); ctx.beginPath(); ctx.ellipse(0, 0, 24, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(282, 316); ctx.rotate(0.55); ctx.beginPath(); ctx.ellipse(0, 0, 23, 10.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#ff7a3a'; ctx.beginPath(); ctx.arc(258, 292, 7, 0, Math.PI * 2); ctx.fill();
    TX.label(ctx, 'MINIPLANT', 256, 402, { size: 22, weight: 800, color: '#2c5a5c', align: 'center', spacing: 3, family: "'Unbounded', sans-serif" });
    TX.label(ctx, 'ARES-04 · БОТАНИЧЕСКИЙ СЕКТОР', 256, 428, { size: 11, weight: 600, color: '#8a7c66', align: 'center', spacing: 1.4 });
    // big pocket with teal band and orange stitching
    ctx.fillStyle = '#d7ccb5'; TX.rr(ctx, 146, 640, 220, 142, 16); ctx.fill();
    ctx.strokeStyle = '#b3a68e'; ctx.lineWidth = 3; TX.rr(ctx, 146, 640, 220, 142, 16); ctx.stroke();
    ctx.save(); TX.rr(ctx, 146, 640, 220, 142, 16); ctx.clip();
    ctx.fillStyle = '#2c7f86'; ctx.fillRect(146, 640, 220, 30); ctx.fillStyle = '#ff7a3a'; ctx.fillRect(146, 670, 220, 5);
    ctx.restore();
    ctx.setLineDash([7, 6]); ctx.strokeStyle = '#ffb08a'; ctx.lineWidth = 2; TX.rr(ctx, 154, 650, 204, 124, 11); ctx.stroke(); ctx.setLineDash([]);
    TX.label(ctx, 'MINIPLANT', 256, 662, { size: 14, weight: 800, color: '#f3ecdc', align: 'center', spacing: 2.4, family: "'Unbounded', sans-serif" });
    TX.label(ctx, 'ОТДЕЛ БИОРЕГЕНЕРАЦИИ', 256, 716, { size: 13, weight: 700, color: '#5c5244', align: 'center', spacing: 1.2 });
    TX.label(ctx, 'СМЕНА B · SOL 47', 256, 742, { size: 12, weight: 600, color: '#7c705d', align: 'center', spacing: 1.4 });
    ctx.strokeStyle = '#8f826d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(172, 678); ctx.lineTo(172, 762); ctx.stroke();
    // little embroidered leaf near the hem + soft stain
    ctx.fillStyle = '#3c9a6d'; ctx.save(); ctx.translate(404, 866); ctx.rotate(-0.5); ctx.beginPath(); ctx.ellipse(0, 0, 20, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(0.9); ctx.beginPath(); ctx.ellipse(0, 0, 16, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = 'rgba(120,86,48,0.10)'; ctx.beginPath(); ctx.ellipse(104, 912, 36, 22, 0.3, 0, Math.PI * 2); ctx.fill();
    const rng = TX.mulberry32(77);
    for (let i = 0; i < 160; i += 1) { ctx.fillStyle = rng() > 0.5 ? '#ffffff' : '#5c5244'; ctx.globalAlpha = 0.04 + rng() * 0.05; ctx.beginPath(); ctx.arc(50 + rng() * 412, 270 + rng() * 720, 0.6 + rng() * 1.8, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  });
}

function makeIdBadge() {
  return TX.makeTexture(256, 384, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    TX.rr(ctx, 4, 4, w - 8, h - 8, 18); ctx.fillStyle = '#f3ecdc'; ctx.fill();
    ctx.strokeStyle = '#bdb29c'; ctx.lineWidth = 4; ctx.stroke();
    ctx.save(); TX.rr(ctx, 4, 4, w - 8, h - 8, 18); ctx.clip();
    ctx.fillStyle = '#173f45'; ctx.fillRect(4, 4, w - 8, 62); ctx.fillStyle = '#2c7f86'; ctx.fillRect(4, 66, w - 8, 6); ctx.fillStyle = '#ff7a3a'; ctx.fillRect(4, 72, w - 8, 4);
    ctx.restore();
    TX.label(ctx, 'MINIPLANT', 22, 36, { size: 18, weight: 800, color: '#f3ecdc', spacing: 1.5, family: "'Unbounded', sans-serif" });
    TX.label(ctx, 'ID · 047', 234, 36, { size: 14, weight: 700, color: '#8fe7ff', align: 'right' });
    ctx.fillStyle = '#c9d9d2'; TX.rr(ctx, 20, 96, 98, 122, 10); ctx.fill();
    ctx.fillStyle = '#2c7f86'; ctx.beginPath(); ctx.ellipse(69, 206, 42, 32, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e3c3a4'; ctx.beginPath(); ctx.arc(69, 146, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a3330'; ctx.beginPath(); ctx.arc(69, 134, 25, Math.PI, Math.PI * 2); ctx.fill();
    TX.label(ctx, 'ВОЛКОВ', 136, 118, { size: 19, weight: 800, color: '#17302f', family: "'Unbounded', sans-serif" });
    TX.label(ctx, 'АНТОН', 136, 144, { size: 17, weight: 700, color: '#17302f' });
    TX.label(ctx, 'ОПЕРАТОР', 136, 176, { size: 12, weight: 700, color: '#c94e22', spacing: 1.4 });
    TX.label(ctx, 'БИОКОНТУРА', 136, 194, { size: 12, weight: 700, color: '#c94e22', spacing: 1.4 });
    TX.label(ctx, 'ДОПУСК: A/B/C · СМЕНА B', 22, 250, { size: 11, weight: 600, color: '#5c6b66', spacing: 1.0 });
    let bx = 22; for (let i = 0; i < 36; i += 1) { const bw = 1 + ((i * 5) % 4); ctx.fillStyle = '#17302f'; ctx.fillRect(bx, 268, bw, 44); bx += bw + 2; }
    TX.label(ctx, 'ARES-04 · 2087-047', 22, 332, { size: 11, weight: 600, color: '#5c6b66', spacing: 1.2 });
    ctx.fillStyle = '#ff7a3a'; ctx.fillRect(4, 350, w - 8, 12);
  });
}

function makeExtLabel() {
  return TX.makeTexture(320, 400, (ctx, w, h) => {
    ctx.fillStyle = '#f3ecdc'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c94e22'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#ff7a3a'; ctx.fillRect(8, 8, w - 16, 62);
    TX.label(ctx, 'CO₂ · 2.0 КГ', w / 2, 44, { size: 24, weight: 800, color: '#1b1410', align: 'center', spacing: 1.5, family: "'Unbounded', sans-serif" });
    ctx.fillStyle = '#c94e22';
    ctx.beginPath(); ctx.moveTo(160, 96); ctx.bezierCurveTo(204, 138, 196, 176, 160, 178); ctx.bezierCurveTo(124, 176, 116, 138, 160, 96); ctx.fill();
    ctx.fillStyle = '#ffcf7a'; ctx.beginPath(); ctx.moveTo(160, 134); ctx.bezierCurveTo(180, 154, 176, 170, 160, 172); ctx.bezierCurveTo(144, 170, 140, 154, 160, 134); ctx.fill();
    TX.label(ctx, 'ОГНЕТУШИТЕЛЬ', w / 2, 224, { size: 28, weight: 800, color: '#1b1a18', align: 'center', spacing: 0.5, family: "'Unbounded', sans-serif" });
    ctx.fillStyle = '#ff7a3a'; ctx.fillRect(42, 248, w - 84, 4);
    TX.label(ctx, 'УГЛЕКИСЛОТНЫЙ · CO₂', w / 2, 280, { size: 16, weight: 700, color: '#5a3a2a', align: 'center', spacing: 1.2 });
    TX.label(ctx, 'ПК-04 · ARES-04', w / 2, 312, { size: 15, weight: 600, color: '#6b6458', align: 'center', spacing: 1.6 });
    TX.label(ctx, 'СОРБЦИЯ 2 КГ · 10 СЕК', w / 2, 342, { size: 13, weight: 600, color: '#6b6458', align: 'center', spacing: 1.2 });
    TX.label(ctx, 'ПЕРЕЗАРЯДКА: ОТДЕЛ БИО-4', w / 2, 370, { size: 11, weight: 600, color: '#8a8272', align: 'center', spacing: 1.0 });
  });
}

// ---------------------------------------------------------------------------
// buildWallDecor — everything on the left wall except the humidifier.
// world coordinates: wall plane x = WALL, floor y = 0, z 0.5 .. 4.8.
// ---------------------------------------------------------------------------
export function buildWallDecor(mats) {
  const group = new THREE.Group();
  group.name = 'wall-decor';
  const k = createKit(mats, 'wall');

  // ===== 1. BIO-4 protocol poster (z 1.88..2.80, y 2.78..3.91) =====
  k.rbox(0.014, 1.13, 0.87, 0.006, mats.metalDark, [WALL + 0.012, 3.34, 2.34]);
  k.box(0.036, 0.05, 0.92, mats.metalDark, [WALL + 0.03, 3.88, 2.34]);
  k.box(0.036, 0.05, 0.92, mats.metalDark, [WALL + 0.03, 2.8, 2.34]);
  k.box(0.036, 1.08, 0.05, mats.metalDark, [WALL + 0.03, 3.34, 1.907]);
  k.box(0.036, 1.08, 0.05, mats.metalDark, [WALL + 0.03, 3.34, 2.773]);
  k.box(0.02, 0.012, 0.86, mats.metalOrange, [WALL + 0.036, 2.8, 2.34]);
  for (const y of [2.802, 3.878]) for (const z of [1.907, 2.773]) {
    k.cyl(0.012, 0.012, 0.014, mats.metalLight, [WALL + 0.052, y, z], { rot: [0, 0, Math.PI / 2], segments: 10 });
  }
  addPlate(group, makeBioPoster(), 0.82, 1.08, [WALL + 0.026, 3.34, 2.34], [0, Math.PI / 2, 0], { roughness: 0.78, glow: 0.07, name: 'poster-bio4' });

  // ===== 2. little shelf with jars, test tubes and paper roll (z 1.11..1.85, y 3.32) =====
  k.box(0.02, 0.05, 0.68, mats.metalDark, [WALL + 0.01, 3.3, 1.48]);
  k.rbox(0.2, 0.032, 0.74, 0.01, mats.cork, [WALL + 0.115, 3.32, 1.48]);
  k.box(0.3, 0.024, 0.02, mats.metalOrange, [WALL + 0.11, 3.306, 1.845]);
  for (const zb of [1.235, 1.725]) {
    k.box(0.018, 0.15, 0.035, mats.metalDark, [WALL + 0.012, 3.235, zb]);
    k.box(0.16, 0.016, 0.03, mats.metalDark, [WALL + 0.085, 3.295, zb]);
    k.box(0.2, 0.018, 0.02, mats.metalDark, [WALL + 0.085, 3.24, zb], { rot: [0, 0, 0.64] });
  }
  // paper-towel roll lying along z with a loose sheet
  k.cyl(0.038, 0.038, 0.14, mats.paper, [WALL + 0.12, 3.376, 1.232], { rot: [Math.PI / 2, 0, 0], segments: 20 });
  k.torus(0.021, 0.005, mats.cork, [WALL + 0.12, 3.376, 1.305], { radialSeg: 6, tubularSeg: 16 });
  k.torus(0.01, 0.004, mats.cork, [WALL + 0.12, 3.376, 1.305], { radialSeg: 6, tubularSeg: 12 });
  k.box(0.09, 0.004, 0.07, mats.paper, [WALL + 0.13, 3.34, 1.33], { rot: [0, 0.2, 0] });
  // test tube rack
  k.rbox(0.07, 0.024, 0.155, 0.006, mats.cork, [WALL + 0.12, 3.35, 1.445]);
  k.box(0.014, 0.075, 0.014, mats.cork, [WALL + 0.095, 3.385, 1.375]);
  k.box(0.014, 0.075, 0.014, mats.cork, [WALL + 0.095, 3.385, 1.515]);
  k.box(0.06, 0.02, 0.155, mats.cork, [WALL + 0.12, 3.42, 1.445]);
  [[1.402, mats.liquidTeal], [1.445, mats.liquidAmber], [1.488, mats.liquidTeal]].forEach(([tz, liq]) => {
    k.cyl(0.014, 0.014, 0.13, mats.glass, [WALL + 0.12, 3.41, tz], { segments: 14 });
    k.cyl(0.011, 0.011, 0.055, liq, [WALL + 0.12, 3.373, tz], { segments: 12 });
    k.cyl(0.013, 0.013, 0.018, mats.cork, [WALL + 0.12, 3.482, tz], { segments: 12 });
  });
  // jar 1 — amber seeds
  k.cyl(0.046, 0.044, 0.115, mats.glass, [WALL + 0.12, 3.3935, 1.6], { segments: 20 });
  k.cyl(0.038, 0.036, 0.07, mats.liquidAmber, [WALL + 0.12, 3.371, 1.6], { segments: 18 });
  for (const [dy, dz] of [[0.042, 0.012], [0.046, -0.01], [0.05, 0.0], [0.04, -0.018]]) k.sphere(0.007, mats.cork, [WALL + 0.12, 3.36 + dy, 1.6 + dz], { widthSeg: 7, heightSeg: 5 });
  k.cyl(0.048, 0.048, 0.02, mats.brass, [WALL + 0.12, 3.462, 1.6], { segments: 20 });
  k.sphere(0.012, mats.brass, [WALL + 0.12, 3.48, 1.6]);
  // jar 2 — teal sample
  k.cyl(0.038, 0.036, 0.095, mats.glass, [WALL + 0.12, 3.3835, 1.725], { segments: 20 });
  k.cyl(0.031, 0.03, 0.06, mats.liquidTeal, [WALL + 0.12, 3.366, 1.725], { segments: 18 });
  k.cyl(0.04, 0.04, 0.018, mats.plasticOrange, [WALL + 0.12, 3.44, 1.725], { segments: 20 });

  // ===== 3. clipboard with shift checklist hanging under the shelf =====
  k.rbox(0.022, 0.44, 0.33, 0.012, mats.cork, [WALL + 0.03, 2.52, 1.46], { rot: [-0.04, 0, 0] });
  k.box(0.007, 0.365, 0.275, mats.paper, [WALL + 0.043, 2.5, 1.463], { rot: [-0.04, 0, 0] });
  k.rbox(0.03, 0.052, 0.11, 0.01, mats.metalLight, [WALL + 0.05, 2.72, 1.46], { rot: [-0.04, 0, 0] });
  k.box(0.012, 0.032, 0.07, mats.metalLight, [WALL + 0.062, 2.736, 1.46], { rot: [-0.04, 0, 0] });
  k.sphere(0.014, mats.metalDark, [WALL + 0.065, 2.722, 1.46]);
  k.cyl(0.015, 0.015, 0.07, mats.metalLight, [WALL + 0.045, 2.86, 1.46], { rot: [0, 0, Math.PI / 2], segments: 12 });
  k.sphere(0.024, mats.metalLight, [WALL + 0.086, 2.86, 1.46]);
  k.pipe([[WALL + 0.07, 2.862, 1.46], [WALL + 0.064, 2.805, 1.455], [WALL + 0.054, 2.758, 1.46]], 0.008, mats.rope, { segments: 10, radialSegments: 6 });
  addPlate(group, makeChecklist(), 0.265, 0.35, [WALL + 0.0485, 2.5, 1.464], [-0.04, Math.PI / 2, 0], { glow: 0.05, name: 'checklist' });

  // ===== 4. lanyard + operator ID badge on a peg (z 3.88) =====
  k.cyl(0.014, 0.014, 0.07, mats.metalLight, [WALL + 0.04, 2.52, 3.88], { rot: [0, 0, Math.PI / 2], segments: 12 });
  k.sphere(0.023, mats.metalLight, [WALL + 0.08, 2.52, 3.88]);
  k.pipe([[WALL + 0.068, 2.515, 3.88], [WALL + 0.055, 2.43, 3.852], [WALL + 0.048, 2.315, 3.85]], 0.006, mats.plasticOrange, { segments: 12, radialSegments: 6 });
  k.pipe([[WALL + 0.068, 2.515, 3.88], [WALL + 0.055, 2.43, 3.908], [WALL + 0.048, 2.315, 3.91]], 0.006, mats.plasticOrange, { segments: 12, radialSegments: 6 });
  k.rbox(0.014, 0.128, 0.088, 0.008, mats.plasticDark, [WALL + 0.044, 2.245, 3.88]);
  k.cyl(0.012, 0.012, 0.02, mats.metalLight, [WALL + 0.054, 2.305, 3.88], { rot: [0, 0, Math.PI / 2], segments: 10 });
  addPlate(group, makeIdBadge(), 0.072, 0.108, [WALL + 0.0535, 2.242, 3.88], [0, Math.PI / 2, 0], { glow: 0.05, roughness: 0.55, name: 'id-badge' });

  // ===== 5. apron on a peg (z 4.24, y 1.62..2.51) =====
  k.rbox(0.02, 0.1, 0.075, 0.012, mats.cork, [WALL + 0.012, 2.52, 4.24]);
  k.cyl(0.014, 0.014, 0.08, mats.metalLight, [WALL + 0.055, 2.52, 4.24], { rot: [0, 0, Math.PI / 2], segments: 12 });
  k.sphere(0.026, mats.metalLight, [WALL + 0.1, 2.52, 4.24]);
  addPlate(group, makeApron(), 0.44, 0.88, [WALL + 0.038, 2.09, 4.24], [0, Math.PI / 2, 0], { alphaTest: 0.45, doubleSide: true, glow: 0.035, roughness: 0.93, name: 'apron' });

  // ===== 6. orange CO2 fire extinguisher on the wall bracket (z 4.64) =====
  const ex = WALL + 0.108;
  k.rbox(0.025, 0.36, 0.17, 0.01, mats.metalDark, [WALL + 0.014, 0.86, 4.64]);
  k.cyl(0.078, 0.078, 0.03, mats.metalDark, [ex, 0.64, 4.64], { segments: 24 });
  k.sphere(0.075, mats.plasticOrange, [ex, 0.66, 4.64], { scale: [1, 0.62, 1], widthSeg: 24, heightSeg: 14 });
  k.cyl(0.075, 0.075, 0.41, mats.plasticOrange, [ex, 0.86, 4.64], { segments: 24 });
  k.sphere(0.075, mats.plasticOrange, [ex, 1.06, 4.64], { scale: [1, 0.58, 1], widthSeg: 24, heightSeg: 14 });
  k.cyl(0.028, 0.032, 0.06, mats.metalDark, [ex, 1.115, 4.64], { segments: 16 });
  k.rbox(0.062, 0.06, 0.075, 0.014, mats.brass, [ex, 1.155, 4.64]);
  k.box(0.15, 0.016, 0.03, mats.metalDark, [ex + 0.045, 1.198, 4.64], { rot: [0, 0, 0.16] });
  k.box(0.13, 0.014, 0.03, mats.metalDark, [ex + 0.035, 1.172, 4.64]);
  k.cyl(0.012, 0.012, 0.06, mats.metalLight, [ex + 0.05, 1.192, 4.64], { rot: [0.16, 0, 0], segments: 10 });
  k.cyl(0.03, 0.03, 0.02, mats.metalCream, [ex + 0.04, 1.118, 4.668], { rot: [0, 0, Math.PI / 2], segments: 18 });
  k.box(0.008, 0.024, 0.004, mats.plasticDark, [ex + 0.052, 1.118, 4.67], { rot: [0.6, 0, 0] });
  for (const yy of [0.74, 0.99]) {
    k.torus(0.079, 0.011, mats.metalDark, [ex, yy, 4.64], { rot: [Math.PI / 2, 0, 0], radialSeg: 8, tubularSeg: 26 });
    k.box(0.03, 0.022, 0.07, mats.metalDark, [WALL + 0.03, yy, 4.64]);
    k.cyl(0.008, 0.008, 0.012, mats.metalLight, [WALL + 0.018, yy, 4.64], { rot: [0, 0, Math.PI / 2], segments: 8 });
  }
  k.pipe([[ex + 0.05, 1.16, 4.69], [ex + 0.085, 1.12, 4.725], [ex + 0.09, 0.98, 4.74], [ex + 0.07, 0.91, 4.73]], 0.012, mats.rubber, { segments: 18, radialSegments: 8 });
  k.cyl(0.022, 0.032, 0.08, mats.plasticDark, [ex + 0.07, 0.862, 4.73], { rot: [0.12, 0, 0.08], segments: 14 });
  k.cyl(0.017, 0.017, 0.02, mats.brass, [ex + 0.066, 0.902, 4.73], { rot: [0.12, 0, 0.08], segments: 12 });

  // ===== 7. smoke detector + CCTV camera =====
  k.cyl(0.075, 0.075, 0.016, mats.metalCream, [WALL + 0.014, 4.3, 2.56], { rot: [0, 0, Math.PI / 2], segments: 24 });
  k.cyl(0.086, 0.086, 0.03, mats.plasticWhite, [WALL + 0.037, 4.3, 2.56], { rot: [0, 0, Math.PI / 2], segments: 28 });
  k.cyl(0.062, 0.062, 0.014, mats.plasticCream, [WALL + 0.058, 4.3, 2.56], { rot: [0, 0, Math.PI / 2], segments: 24 });
  k.torus(0.071, 0.006, mats.plasticDark, [WALL + 0.058, 4.3, 2.56], { rot: [0, Math.PI / 2, 0], radialSeg: 6, tubularSeg: 24 });
  k.sphere(0.008, mats.ledGreen, [WALL + 0.066, 4.268, 2.595]);
  // camera on an articulated arm, looking down into the room
  k.rbox(0.02, 0.13, 0.1, 0.012, mats.metalDark, [WALL + 0.014, 4.14, 0.82]);
  for (const y of [4.095, 4.185]) k.cyl(0.008, 0.008, 0.012, mats.metalLight, [WALL + 0.028, y, 0.82], { rot: [0, 0, Math.PI / 2], segments: 8 });
  k.pipe([[WALL + 0.022, 4.14, 0.82], [WALL + 0.075, 4.152, 0.82], [WALL + 0.125, 4.095, 0.82], [WALL + 0.152, 4.022, 0.82]], 0.016, mats.metalLight, { segments: 20, radialSegments: 9 });
  k.sphere(0.029, mats.metalDark, [WALL + 0.154, 4.02, 0.82]);
  k.rbox(0.15, 0.08, 0.09, 0.024, mats.plasticWhite, [WALL + 0.238, 3.974, 0.82], { rot: [0, 0, -0.38] });
  k.rbox(0.15, 0.012, 0.105, 0.005, mats.plasticWhite, [WALL + 0.241, 4.014, 0.82], { rot: [0, 0, -0.38] });
  k.box(0.04, 0.02, 0.092, mats.plasticOrange, [WALL + 0.19, 3.97, 0.82], { rot: [0, 0, -0.38] });
  k.cyl(0.027, 0.033, 0.03, mats.metalDark, [WALL + 0.311, 3.944, 0.82], { rot: [0, 0, -Math.PI / 2 - 0.38], segments: 18 });
  k.cyl(0.022, 0.022, 0.006, mats.glassDark, [WALL + 0.329, 3.936, 0.82], { rot: [0, 0, -Math.PI / 2 - 0.38], segments: 18 });
  k.sphere(0.007, mats.ledRed, [WALL + 0.3, 4.005, 0.862]);

  k.flush(group);

  // small labels
  addDecal(group, { w: 320, h: 160, title: 'СЕМЕНА', sub: 'SOL 47 · 40 ШТ', accent: '#ff7a3a', bg: '#f1eadb', fg: '#1b2f2c', muted: '#57625e', titleSize: 56, align: 'center' }, 0.062, 0.031, { pos: [WALL + 0.167, 3.393, 1.6], rot: [0, Math.PI / 2, 0], glow: 0.02 });
  addPlate(group, makeExtLabel(), 0.09, 0.1125, [WALL + 0.187, 0.88, 4.64], [0, Math.PI / 2, 0], { glow: 0.03, roughness: 0.62, name: 'extinguisher-label' });
  return group;
}