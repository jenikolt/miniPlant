// MINIPLANT — interior props entry point.
// createProps(ctx) returns { group, update, interactive }.
// Owns: rugs, operator stool, storage boxes, work boots, plant-tag caddy, sensor tripod,
// and assembles the wall installation (props-wall.js) + floor toolkit/sill (props-tools.js).
// The AERO-MIST humidifier group is tagged interactiveId='mist' and returned as `interactive`.

import * as THREE from 'three';
import * as G from '../core/geometry.js';
import * as TX from '../core/textures.js';
import { CONSOLE } from '../layout.js';
import {
  createKit, addPlate, addDecal, buildToolCart, buildLadder, buildMixingBucket, buildWateringCan, buildWindowsill,
} from './props-tools.js';
import { buildHumidifier, buildWallDecor } from './props-wall.js';

// ===========================================================================
// Floor mats — printed canvas textures on thin rubber slabs
// ===========================================================================
function makeStandMatTex() {
  return TX.makeTexture(1024, 300, (ctx, w, h) => {
    const rng = TX.mulberry32(31);
    ctx.fillStyle = '#1c2221'; ctx.fillRect(0, 0, w, h);
    for (let x = 34; x < w - 34; x += 18) {
      ctx.fillStyle = 'rgba(255,255,255,0.045)'; ctx.fillRect(x, 26, 7, h - 52);
      ctx.fillStyle = 'rgba(0,0,0,0.34)'; ctx.fillRect(x + 7, 26, 4, h - 52);
    }
    ctx.strokeStyle = '#ff7a3a'; ctx.lineWidth = 12; ctx.strokeRect(11, 11, w - 22, h - 22);
    ctx.strokeStyle = 'rgba(241,234,219,0.75)'; ctx.lineWidth = 2.5; ctx.strokeRect(26, 26, w - 52, h - 52);
    for (const bx of [40, w - 116]) {
      ctx.fillStyle = 'rgba(255,122,58,0.92)'; TX.rr(ctx, bx, 100, 76, 100, 10); ctx.fill();
      ctx.fillStyle = '#1c2221';
      for (let k = 0; k < 3; k += 1) {
        ctx.beginPath(); ctx.moveTo(bx + 14, 118 + k * 26); ctx.lineTo(bx + 38, 134 + k * 26); ctx.lineTo(bx + 14, 150 + k * 26); ctx.lineTo(bx + 26, 134 + k * 26); ctx.closePath(); ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(12,16,15,0.72)'; TX.rr(ctx, 150, 40, 724, 220, 22); ctx.fill();
    ctx.strokeStyle = 'rgba(169,242,200,0.35)'; ctx.lineWidth = 2; TX.rr(ctx, 150, 40, 724, 220, 22); ctx.stroke();
    TX.label(ctx, 'STAND ZONE', w / 2, 134, { size: 78, weight: 800, color: '#f4ede2', align: 'center', spacing: 6, family: "'Unbounded', sans-serif" });
    TX.label(ctx, 'ОПЕРАТОР · НЕ БЛОКИРОВАТЬ ПРОХОД', w / 2, 190, { size: 19, weight: 700, color: '#a9f2c8', align: 'center', spacing: 3 });
    TX.label(ctx, 'MINIPLANT · ARES-04 · SOL 47', w / 2, 224, { size: 15, weight: 600, color: 'rgba(244,237,226,0.6)', align: 'center', spacing: 3 });
    ctx.strokeStyle = '#ffb45e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const sx of [1, -1]) {
      const gx = w / 2 + sx * 380;
      ctx.beginPath(); ctx.moveTo(gx, 94); ctx.lineTo(gx, 72); ctx.stroke();
      ctx.fillStyle = '#ffb45e';
      ctx.beginPath(); ctx.ellipse(gx - 10, 72, 11, 5.5, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(gx + 10, 68, 11, 5.5, 0.5, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 260; i += 1) { ctx.fillStyle = rng() > 0.45 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.arc(rng() * w, rng() * h, 0.5 + rng() * 2.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 9; i += 1) { const x = 120 + rng() * 780, y = 60 + rng() * 180; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 30 + rng() * 70, y + (rng() - 0.5) * 10); ctx.stroke(); }
  });
}

function makePassageTex() {
  return TX.makeTexture(256, 1152, (ctx, w, h) => {
    const rng = TX.mulberry32(52);
    ctx.fillStyle = '#1b2120'; ctx.fillRect(0, 0, w, h);
    for (let y = 34; y < h - 34; y += 17) { ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(30, y, w - 60, 6); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(30, y + 6, w - 60, 4); }
    // hazard band along the left (wall-side) edge
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 27, h); ctx.clip();
    ctx.fillStyle = '#f2ae3d'; ctx.fillRect(0, 0, 27, h); ctx.fillStyle = '#17191a';
    for (let y = -40; y < h + 40; y += 52) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(27, y - 22); ctx.lineTo(27, y - 4); ctx.lineTo(0, y + 18); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(241,234,219,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(37, 26); ctx.lineTo(37, h - 26); ctx.moveTo(w - 14, 26); ctx.lineTo(w - 14, h - 26); ctx.stroke();
    ctx.fillStyle = '#ff7a3a'; ctx.fillRect(30, 14, w - 44, 8); ctx.fillRect(30, h - 22, w - 44, 8);
    ctx.fillStyle = 'rgba(12,16,15,0.7)'; TX.rr(ctx, 44, 44, w - 62, 158, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(169,242,200,0.32)'; ctx.lineWidth = 2; TX.rr(ctx, 44, 44, w - 62, 158, 14); ctx.stroke();
    TX.label(ctx, 'ЛЕВЫЙ ПРОХОД', 141, 80, { size: 18, weight: 800, color: '#f4ede2', align: 'center', spacing: 2, family: "'Unbounded', sans-serif" });
    TX.label(ctx, 'A-04 · СЕКТОР DWC', 141, 114, { size: 14, weight: 600, color: '#a9f2c8', align: 'center', spacing: 2 });
    TX.label(ctx, 'НЕ ЗАГОРАЖИВАТЬ', 141, 146, { size: 14, weight: 700, color: '#ffb45e', align: 'center', spacing: 1.8 });
    TX.label(ctx, 'KEEP CLEAR · 0.9 М', 141, 174, { size: 12, weight: 500, color: 'rgba(244,237,226,0.55)', align: 'center', spacing: 1.8 });
    TX.label(ctx, 'К DWC', 140, 520, { size: 50, weight: 800, color: '#f4ede2', align: 'center', spacing: 1, family: "'Unbounded', sans-serif" });
    ctx.strokeStyle = '#ff7a3a'; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(76, 606); ctx.lineTo(196, 606); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(172, 582); ctx.lineTo(202, 606); ctx.lineTo(172, 630); ctx.stroke();
    TX.label(ctx, 'РАСТВОРНЫЙ КОНТУР', 141, 670, { size: 15, weight: 600, color: '#a9f2c8', align: 'center', spacing: 2 });
    TX.label(ctx, '12 ШАГОВ · 4 М', 141, 694, { size: 12, weight: 500, color: 'rgba(244,237,226,0.5)', align: 'center', spacing: 2 });
    for (let i = 0; i < 4; i += 1) {
      const fy = 806 + i * 74, off = i % 2 === 0 ? -1 : 1;
      ctx.save(); ctx.translate(140 + off * 22, fy); ctx.rotate(off * 0.08); ctx.fillStyle = 'rgba(169,242,200,0.16)';
      TX.rr(ctx, -34, -16, 24, 46, 11); ctx.fill(); TX.rr(ctx, 10, -22, 24, 50, 11); ctx.fill();
      ctx.fillStyle = 'rgba(169,242,200,0.10)'; TX.rr(ctx, -34, 34, 24, 18, 8); ctx.fill(); TX.rr(ctx, 10, 32, 24, 18, 8); ctx.fill();
      ctx.restore();
    }
    TX.label(ctx, 'MINIPLANT · ARES-04', 141, h - 44, { size: 12, weight: 600, color: 'rgba(244,237,226,0.5)', align: 'center', spacing: 2 });
    for (let i = 0; i < 260; i += 1) { ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.26)'; ctx.beginPath(); ctx.arc(32 + rng() * (w - 44), rng() * h, 0.5 + rng() * 2.2, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 2;
    for (let i = 0; i < 22; i += 1) { const x = 56 + rng() * 160, y = 240 + rng() * 820; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rng() - 0.5) * 26, y + 12 + rng() * 34); ctx.stroke(); }
  });
}

function makeDoseMatTex() {
  return TX.makeTexture(320, 380, (ctx, w, h) => {
    ctx.fillStyle = '#1b2220'; ctx.fillRect(0, 0, w, h);
    for (let y = 26; y < h - 26; y += 14) { ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(22, y, w - 44, 5); ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(22, y + 5, w - 44, 3); }
    ctx.strokeStyle = '#2c7f86'; ctx.lineWidth = 9; TX.rr(ctx, 9, 9, w - 18, h - 18, 20); ctx.stroke();
    ctx.strokeStyle = 'rgba(241,234,219,0.6)'; ctx.lineWidth = 2; TX.rr(ctx, 22, 22, w - 44, h - 44, 14); ctx.stroke();
    ctx.fillStyle = 'rgba(10,14,13,0.74)'; TX.rr(ctx, 36, 36, w - 72, h - 72, 16); ctx.fill();
    ctx.fillStyle = '#8fe7ff';
    ctx.beginPath(); ctx.moveTo(160, 62); ctx.bezierCurveTo(198, 104, 192, 138, 160, 138); ctx.bezierCurveTo(128, 138, 122, 104, 160, 62); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(152, 114, 12, 0.4, 1.9); ctx.stroke();
    ctx.fillStyle = '#ffb45e'; ctx.beginPath(); ctx.arc(192, 114, 7, 0, Math.PI * 2); ctx.fill();
    TX.label(ctx, 'ЗАПРАВКА', 160, 184, { size: 40, weight: 800, color: '#f4ede2', align: 'center', spacing: 2, family: "'Unbounded', sans-serif" });
    ctx.fillStyle = '#ff7a3a'; ctx.fillRect(100, 202, 120, 4);
    TX.label(ctx, 'КОНЦЕНТРАТ A / B', 160, 230, { size: 17, weight: 700, color: '#a9f2c8', align: 'center', spacing: 2 });
    TX.label(ctx, 'ДОЗА 0.4 Л · pH−', 160, 258, { size: 15, weight: 600, color: 'rgba(244,237,226,0.75)', align: 'center', spacing: 1.6 });
    TX.label(ctx, 'DOSE ZONE', 160, 298, { size: 14, weight: 800, color: '#ffb45e', align: 'center', spacing: 4, family: "'Unbounded', sans-serif" });
    ctx.strokeStyle = '#8fe7ff'; ctx.lineWidth = 3;
    for (const [cx, cy, sx, sy] of [[42, 42, 1, 1], [w - 42, 42, -1, 1], [42, h - 42, 1, -1], [w - 42, h - 42, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx + sx * 16, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * 16); ctx.stroke();
    }
  });
}

function addRug(group, tex, w, d, x, z, opts = {}) {
  const h = opts.thickness ?? 0.018;
  const rimMat = new THREE.MeshStandardMaterial({ color: opts.rim ?? 0x151a19, roughness: 0.9, metalness: 0.02 });
  const base = G.rbox(group, w, h, d, 0.008, rimMat, [x, h / 2 + 0.001, z], { cast: false, receive: true });
  base.name = (opts.name || 'rug') + ':base';
  const topMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.93, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const top = G.add(group, new THREE.PlaneGeometry(w - 0.014, d - 0.014), topMat, [x, h + 0.0024, z], { rot: [-Math.PI / 2, 0, 0], cast: false, receive: true, renderOrder: 1 });
  top.name = (opts.name || 'rug') + ':top';
  return top;
}

// ===========================================================================
// Operator stool — 5-star base with casters, gas lift, teal cushion, low backrest
// ===========================================================================
function buildStool(mats) {
  const group = new THREE.Group();
  group.name = 'prop-operator-stool';
  group.position.set(CONSOLE.stool[0], 0.021, CONSOLE.stool[2]);
  group.rotation.y = 0.17;
  const fabricTeal = new THREE.MeshStandardMaterial({ color: 0x2e7d82, roughness: 0.93, metalness: 0 });
  const fabricCream = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.9, metalness: 0 });
  const k = createKit({ ...mats, fabricTeal, fabricCream }, 'stool');
  for (let i = 0; i < 5; i += 1) {
    const a = (i * Math.PI * 2) / 5 + 0.3;
    k.at([Math.cos(a) * 0.145, 0.115, Math.sin(a) * 0.145], -a, () => {
      k.rbox(0.28, 0.034, 0.052, 0.012, mats.metalLight, [0, 0, 0]);
      k.box(0.06, 0.06, 0.06, mats.metalDark, [0.125, 0.062, 0]);
      k.rbox(0.07, 0.026, 0.046, 0.008, mats.plasticOrange, [0.055, 0.026, 0]);
      k.cyl(0.046, 0.046, 0.036, mats.rubber, [0.125, -0.07, 0], { rot: [Math.PI / 2, 0, 0], segments: 20 });
      k.cyl(0.02, 0.02, 0.042, mats.metalLight, [0.125, -0.07, 0], { rot: [Math.PI / 2, 0, 0], segments: 12 });
      k.rbox(0.05, 0.012, 0.04, 0.008, mats.plasticOrange, [0.125, 0.036, 0]); // brake tab
    });
  }
  // hub, gas lift, shroud, footrest ring
  k.cyl(0.058, 0.066, 0.09, mats.metalDark, [0, 0.15, 0], { segments: 22 });
  k.torus(0.062, 0.008, mats.metalLight, [0, 0.192, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 8, tubularSeg: 24 });
  k.cyl(0.027, 0.03, 0.27, mats.metalLight, [0, 0.33, 0], { segments: 18 });
  k.cyl(0.038, 0.043, 0.17, mats.metalBlack, [0, 0.3, 0], { segments: 18 });
  k.torus(0.04, 0.008, mats.plasticOrange, [0, 0.392, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 8, tubularSeg: 20 });
  k.torus(0.16, 0.013, mats.metalLight, [0, 0.36, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 8, tubularSeg: 36 });
  for (const a of [0.5, 2.6, 4.7]) {
    k.box(0.15, 0.014, 0.022, mats.metalLight, [Math.cos(a) * 0.085, 0.36, Math.sin(a) * 0.085], { rot: [0, -a, 0] });
  }
  k.rbox(0.1, 0.016, 0.032, 0.008, mats.plasticOrange, [0, 0.376, -0.16]);
  // under-seat plate + cushion
  k.cyl(0.19, 0.202, 0.024, mats.metalDark, [0, 0.532, 0], { segments: 28 });
  k.cyl(0.238, 0.23, 0.085, fabricTeal, [0, 0.583, 0], { segments: 32 });
  k.torus(0.236, 0.014, fabricTeal, [0, 0.621, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 10, tubularSeg: 36 });
  k.torus(0.24, 0.009, mats.plasticOrange, [0, 0.578, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 8, tubularSeg: 36 });
  k.torus(0.228, 0.007, fabricCream, [0, 0.613, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 8, tubularSeg: 36 });
  k.sphere(0.016, fabricCream, [0, 0.634, 0], { scale: [1, 0.45, 1] });
  // low backrest on chrome uprights, facing the console (-z)
  for (const sx of [-1, 1]) {
    k.pipe([[sx * 0.15, 0.535, 0.09], [sx * 0.168, 0.66, 0.2], [sx * 0.166, 0.79, 0.215], [sx * 0.155, 0.868, 0.2]], 0.016, mats.metalLight, { segments: 24, radialSegments: 9 });
    k.rbox(0.03, 0.058, 0.056, 0.008, mats.plasticOrange, [sx * 0.172, 0.86, 0.198]);
  }
  k.rbox(0.34, 0.14, 0.05, 0.032, fabricTeal, [0, 0.862, 0.196], { rot: [-0.08, 0, 0] });
  k.box(0.28, 0.008, 0.009, fabricCream, [0, 0.862, 0.1695], { rot: [-0.08, 0, 0] });
  k.sphere(0.012, fabricCream, [-0.07, 0.86, 0.169], { scale: [1, 1, 0.5] });
  k.sphere(0.012, fabricCream, [0.07, 0.86, 0.169], { scale: [1, 1, 0.5] });
  k.flush(group);
  G.contactShadow(group, 0.74, 0.78, [0, -0.0095, 0.0], 0.44);
  return group;
}

// ===========================================================================
// Storage boxes between the console and the tomatoes (x 2.05..3.0, z -4.9..-3.86)
// ===========================================================================
function buildBoxes(mats) {
  const group = new THREE.Group();
  group.name = 'prop-storage-boxes';
  const tape = new THREE.MeshStandardMaterial({ color: 0xc9a66f, roughness: 0.62, metalness: 0.02 });
  const k = createKit({ ...mats, tape }, 'boxes');

  // --- bottom: big cardboard seed bank carton ---
  k.rbox(0.62, 0.36, 0.48, 0.02, mats.cardBoard, [2.38, 0.18, -4.62], { rot: [0, 0.1, 0] });
  k.box(0.085, 0.007, 0.505, tape, [2.38, 0.361, -4.62], { rot: [0, 0.1, 0] });
  k.box(0.085, 0.2, 0.007, tape, [2.409, 0.26, -4.374], { rot: [0, 0.1, 0] });
  for (const [ex, ez] of [[2.09, -4.74], [2.68, -4.48], [2.1, -4.5], [2.68, -4.76]]) {
    k.box(0.07, 0.07, 0.012, mats.paper, [ex, 0.052, ez + 0.24], { rot: [0, 0.1, 0] }); // worn corner tape
  }
  // --- middle: cream tote with teal lid, side handle cut-outs, orange latches ---
  k.rbox(0.5, 0.22, 0.38, 0.03, mats.plasticCream, [2.49, 0.47, -4.6], { rot: [0, -0.07, 0] });
  k.rbox(0.53, 0.045, 0.41, 0.018, mats.plasticTeal, [2.49, 0.5925, -4.6], { rot: [0, -0.07, 0] });
  k.rbox(0.012, 0.05, 0.15, 0.008, mats.plasticDark, [2.236, 0.48, -4.594], { rot: [0, -0.07, 0] });
  k.rbox(0.012, 0.05, 0.15, 0.008, mats.plasticDark, [2.744, 0.48, -4.606], { rot: [0, -0.07, 0] });
  for (const lx of [2.39, 2.6]) {
    k.rbox(0.045, 0.055, 0.02, 0.008, mats.plasticOrange, [lx, 0.583, -4.398 + (lx - 2.495) * -0.07], { rot: [0, -0.07, 0] });
  }
  // --- top: teal "fragile" bin with cream lid and two carry handles ---
  k.rbox(0.36, 0.15, 0.28, 0.025, mats.plasticTeal, [2.52, 0.69, -4.585], { rot: [0, 0.12, 0] });
  k.rbox(0.385, 0.035, 0.305, 0.012, mats.plasticCream, [2.52, 0.7825, -4.585], { rot: [0, 0.12, 0] });
  for (const [hz, tilt] of [[-4.535, 0.12], [-4.637, 0.12]]) {
    k.pipe([[2.43, 0.79, hz], [2.445, 0.845, hz], [2.48, 0.856, hz], [2.515, 0.845, hz], [2.53, 0.79, hz]], 0.009, mats.plasticDark, { segments: 16, radialSegments: 7 });
  }
  k.box(0.07, 0.01, 0.03, mats.plasticOrange, [2.52, 0.802, -4.438], { rot: [0, 0.12, 0] });
  // --- small carton on the floor beside the stack + twine spool on top ---
  k.rbox(0.25, 0.17, 0.21, 0.016, mats.cardBoard, [2.84, 0.085, -3.98], { rot: [0, 0.35, 0] });
  k.box(0.05, 0.005, 0.215, tape, [2.84, 0.172, -3.98], { rot: [0, 0.35, 0] });
  k.torus(0.036, 0.014, mats.rope, [2.84, 0.19, -3.98], { rot: [Math.PI / 2, 0, 0], radialSeg: 9, tubularSeg: 24 });
  k.torus(0.03, 0.009, mats.rope, [2.84, 0.202, -3.98], { rot: [Math.PI / 2, 0, 0], radialSeg: 8, tubularSeg: 20 });
  k.pipe([[2.87, 0.2, -3.955], [2.92, 0.185, -3.93], [2.95, 0.18, -3.9], [2.93, 0.176, -3.88]], 0.006, mats.rope, { segments: 14, radialSegments: 6 });
  k.flush(group);

  addDecal(group, { w: 640, h: 330, title: 'СЕМЕНА · SOL 47', sub: 'SEED BANK · 12 КУЛЬТУР', footnote: 'ARES-04 · ХРАНИТЬ В СУХОМ МЕСТЕ', accent: '#ff7a3a', bg: '#f1eadb', fg: '#1b2f2c', muted: '#57625e', titleSize: 56, align: 'center' }, 0.42, 0.215, { pos: [2.41, 0.2, -4.373], rot: [0, 0.1, 0], glow: 0.03 });
  addDecal(group, { w: 640, h: 300, title: 'ПИТАНИЕ A/B', sub: 'CONCENTRATE · 2 × 1 Л', footnote: 'ARES-04 · ДОЗИРОВКА 1:100', accent: '#ffb45e', bg: '#f1eadb', fg: '#1b2f2c', muted: '#57625e', titleSize: 62, align: 'center' }, 0.3, 0.14, { pos: [2.48, 0.472, -4.404], rot: [0, -0.07, 0], glow: 0.03 });
  addDecal(group, { w: 640, h: 330, title: 'ХРУПКОЕ', sub: 'FRAGILE · СТЕКЛО', footnote: 'ОСТОРОЖНО · НЕ КАНТОВАТЬ', accent: '#ff6a4a', bg: '#f6efe2', fg: '#a8371f', muted: '#8a5a48', titleSize: 74, align: 'center' }, 0.25, 0.125, { pos: [2.537, 0.688, -4.441], rot: [0, 0.12, 0], glow: 0.03 });
  addDecal(group, { w: 512, h: 260, title: 'ПРОБИРКИ', sub: 'GLASS · 24 ШТ', accent: '#2c7f86', bg: '#f1eadb', fg: '#1b2f2c', titleSize: 56, align: 'center' }, 0.17, 0.085, { pos: [2.877, 0.085, -3.879], rot: [0, 0.35, 0], glow: 0.03 });
  G.contactShadow(group, 0.88, 0.68, [2.43, 0, -4.58], 0.46);
  G.contactShadow(group, 0.38, 0.34, [2.83, 0, -3.99], 0.38);
  return group;
}

// ===========================================================================
// Work boots beside the console
// ===========================================================================
function buildBoots(mats) {
  const group = new THREE.Group();
  group.name = 'prop-work-boots';
  group.position.set(-2.24, 0, -3.27);
  group.rotation.y = 2.5;
  const rubber = new THREE.MeshStandardMaterial({ color: 0xe4d7b4, roughness: 0.55, metalness: 0.02 });
  const k = createKit({ ...mats, rubber }, 'boots');
  const boot = (px, pz, yaw) => k.at([px, 0, pz], yaw, () => {
    k.rbox(0.105, 0.028, 0.29, 0.012, mats.plasticDark, [0, 0.014, 0.02]);
    k.box(0.108, 0.012, 0.288, mats.plasticOrange, [0, 0.031, 0.02]);
    k.box(0.1, 0.02, 0.06, mats.plasticDark, [0, 0.03, -0.085]);
    k.rbox(0.096, 0.07, 0.2, 0.03, rubber, [0, 0.063, 0.055]);
    k.sphere(0.052, rubber, [0, 0.058, 0.15], { scale: [0.95, 0.72, 1.05], widthSeg: 16, heightSeg: 10 });
    k.cyl(0.06, 0.052, 0.19, rubber, [0, 0.175, -0.055], { segments: 22 });
    k.cyl(0.063, 0.065, 0.022, mats.plasticTeal, [0, 0.252, -0.055], { segments: 22 });
    k.torus(0.063, 0.009, mats.plasticOrange, [0, 0.264, -0.055], { rot: [Math.PI / 2, 0, 0], radialSeg: 8, tubularSeg: 22 });
    k.torus(0.023, 0.007, mats.plasticOrange, [0, 0.252, -0.11], { radialSeg: 6, tubularSeg: 14 });
    k.torus(0.052, 0.005, rubber, [0, 0.066, 0.138], { rot: [Math.PI / 2 - 0.18, 0, 0], radialSeg: 6, tubularSeg: 18 });
    k.rbox(0.05, 0.034, 0.014, 0.006, mats.plasticDark, [0, 0.07, -0.014]);
  });
  boot(-0.075, -0.02, 0.2);
  boot(0.075, 0.035, -0.16);
  k.flush(group);
  G.contactShadow(group, 0.55, 0.42, [0, 0, 0.03], 0.42);
  return group;
}

// ===========================================================================
// Plant-tag caddy: wooden tray with two cups of tying sticks, pencils and tags
// ===========================================================================
function buildCaddy(mats) {
  const group = new THREE.Group();
  group.name = 'prop-tag-caddy';
  group.position.set(2.7, 0, -3.62);
  group.rotation.y = 0.15;
  const k = createKit(mats, 'caddy');
  // tray
  k.rbox(0.34, 0.022, 0.24, 0.008, mats.cork, [0, 0.024, 0]);
  for (const sz of [-1, 1]) {
    k.rbox(0.34, 0.058, 0.018, 0.007, mats.cork, [0, 0.058, sz * 0.111]);
    k.box(0.3, 0.012, 0.02, mats.plasticOrange, [0, 0.088, sz * 0.111]);
  }
  for (const sx of [-1, 1]) k.rbox(0.018, 0.058, 0.222, 0.007, mats.cork, [sx * 0.161, 0.058, 0]);
  // ceramic cup: tying sticks + pencil
  k.cyl(0.043, 0.039, 0.105, mats.ceramic, [-0.075, 0.0855, 0.0], { segments: 22 });
  k.cyl(0.0445, 0.043, 0.026, mats.plasticTeal, [-0.075, 0.068, 0.0], { segments: 22 });
  k.cyl(0.037, 0.037, 0.008, mats.plasticDark, [-0.075, 0.134, 0.0], { segments: 18 });
  k.cyl(0.0045, 0.0045, 0.22, mats.cork, [-0.086, 0.2, 0.004], { rot: [0.08, 0, 0.13], segments: 6 });
  k.cyl(0.0045, 0.0045, 0.19, mats.cork, [-0.066, 0.19, -0.008], { rot: [-0.1, 0, -0.07], segments: 6 });
  k.cyl(0.005, 0.005, 0.21, mats.plasticOrange, [-0.072, 0.195, 0.012], { rot: [0.12, 0, 0.03], segments: 7 });
  // teal cup: plant tags sticking out
  k.cyl(0.039, 0.036, 0.095, mats.plasticTeal, [0.066, 0.0795, -0.02], { segments: 22 });
  k.torus(0.039, 0.006, mats.plasticOrange, [0.066, 0.127, -0.02], { rot: [Math.PI / 2, 0, 0], radialSeg: 6, tubularSeg: 20 });
  for (const [dx, dz, rz, rx] of [[-0.014, 0.002, 0.14, 0.05], [0.006, -0.008, -0.08, -0.1], [-0.002, 0.012, 0.03, 0.15], [0.016, 0.006, 0.2, 0.02]]) {
    k.at([0.066 + dx, 0.036, -0.02 + dz], [rx, 0, rz], () => {
      k.box(0.008, 0.15, 0.005, mats.paper, [0, 0.12, 0]);
      k.rbox(0.05, 0.042, 0.006, 0.004, mats.paper, [0, 0.212, 0]);
      k.box(0.03, 0.006, 0.007, mats.plasticOrange, [0, 0.216, 0]);
    });
  }
  // loose tags and a label card lying in the tray
  k.rbox(0.048, 0.005, 0.09, 0.002, mats.paper, [0.0, 0.038, 0.07], { rot: [0, 0.35, 0] });
  k.rbox(0.048, 0.005, 0.09, 0.002, mats.cardBoard, [-0.012, 0.043, 0.072], { rot: [0, 0.12, 0.04] });
  k.rbox(0.048, 0.005, 0.09, 0.002, mats.paper, [0.035, 0.041, 0.068], { rot: [0, -0.34, 0] });
  k.box(0.028, 0.006, 0.012, mats.plasticOrange, [0.036, 0.044, 0.1], { rot: [0, -0.34, 0] });
  k.flush(group);
  G.contactShadow(group, 0.46, 0.34, [0, 0, 0], 0.38);
  return group;
}

// ===========================================================================
// Sensor tripod with mini rain shield beside the raft (x -4.38, z 3.86)
// ===========================================================================
function buildSensorTripod(mats) {
  const group = new THREE.Group();
  group.name = 'prop-sensor-tripod';
  group.position.set(-4.38, 0, 3.86);
  group.rotation.y = 0.3;
  const k = createKit(mats, 'tripod');
  const hubY = 0.8;
  for (let i = 0; i < 3; i += 1) {
    const a = (i * Math.PI * 2) / 3 + 0.5;
    const fx = Math.cos(a) * 0.23, fz = Math.sin(a) * 0.23;
    k.pipe([[Math.cos(a) * 0.022, hubY - 0.03, Math.sin(a) * 0.022], [fx * 0.55, 0.42, fz * 0.55], [fx, 0.02, fz]], 0.012, mats.metalLight, { segments: 18, radialSegments: 8 });
    k.rbox(0.048, 0.03, 0.064, 0.012, mats.plasticOrange, [fx, 0.016, fz], { rot: [0, -a, 0] });
    k.pipe([[0.0, 0.47, 0], [fx * 0.5, 0.42, fz * 0.5]], 0.007, mats.metalDark, { segments: 6, radialSegments: 6 });
  }
  k.cyl(0.022, 0.026, 0.36, mats.metalDark, [0, hubY + 0.1, 0], { segments: 16 });
  k.cyl(0.034, 0.034, 0.052, mats.plasticOrange, [0, hubY - 0.005, 0], { segments: 16 });
  k.torus(0.036, 0.008, mats.metalLight, [0, hubY + 0.06, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 8, tubularSeg: 16 });
  // sensor head with louvres and status LED
  k.rbox(0.09, 0.07, 0.09, 0.02, mats.plasticWhite, [0, hubY + 0.3, 0], { segments: 4 });
  k.cyl(0.038, 0.045, 0.028, mats.metalDark, [0, hubY + 0.26, 0], { segments: 18 });
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + 0.4;
    k.box(0.05, 0.034, 0.008, mats.plasticDark, [Math.cos(a) * 0.046, hubY + 0.3, Math.sin(a) * 0.046], { rot: [0, -a, 0] });
  }
  k.sphere(0.009, mats.ledGreen, [0.03, hubY + 0.338, 0.03]);
  // mini rain shield (upside-down saucer) on a small mast
  k.cyl(0.012, 0.012, 0.045, mats.metalLight, [0, hubY + 0.37, 0], { segments: 10 });
  k.cyl(0.034, 0.168, 0.06, mats.plasticCream, [0, hubY + 0.415, 0], { segments: 26 });
  k.cyl(0.036, 0.036, 0.012, mats.plasticOrange, [0, hubY + 0.446, 0], { segments: 16 });
  k.sphere(0.016, mats.plasticOrange, [0, hubY + 0.468, 0]);
  // signal cable looping down to a floor coil
  k.pipe([[0.03, hubY + 0.25, 0.03], [0.055, 0.55, 0.06], [0.085, 0.22, 0.1], [0.1, 0.03, 0.14], [0.04, 0.026, 0.2], [-0.06, 0.026, 0.18], [-0.085, 0.026, 0.08]], 0.007, mats.plasticDark, { segments: 30, radialSegments: 7 });
  k.flush(group);
  G.contactShadow(group, 0.64, 0.64, [0, 0, 0], 0.42);
  return group;
}

// ===========================================================================
// Entry point
// ===========================================================================
export function createProps(ctx) {
  const mats = ctx.materials;
  const group = new THREE.Group();
  group.name = 'props';

  // --- printed floor mats (thin, y ≈ 0.018–0.022) ---
  addRug(group, makeStandMatTex(), 3.4, 1.0, 0, -3.45, { thickness: 0.02, rim: 0x171c1b, name: 'mat-stand' });
  addRug(group, makePassageTex(), 0.9, 4.05, -6.3, 2.375, { thickness: 0.018, rim: 0x141918, name: 'mat-passage' });
  addRug(group, makeDoseMatTex(), 0.8, 0.95, 7.05, -1.32, { thickness: 0.016, rim: 0x14201f, name: 'mat-dose' });

  // --- wall installation: interactive humidifier + wall decor ---
  const humidifier = buildHumidifier(mats);
  G.tagInteractive(humidifier.group, 'mist');
  const wallDecor = buildWallDecor(mats);

  // --- windowsill console + floor toolkit ---
  const sill = buildWindowsill(mats);
  const cart = buildToolCart(mats);
  const ladder = buildLadder(mats);
  const bucket = buildMixingBucket(mats);
  const wateringCan = buildWateringCan(mats);

  // --- centre pieces ---
  const stool = buildStool(mats);
  const boxes = buildBoxes(mats);
  const boots = buildBoots(mats);
  const caddy = buildCaddy(mats);
  const tripod = buildSensorTripod(mats);

  group.add(humidifier.group, wallDecor, sill.group, cart, ladder, bucket, wateringCan, stool, boxes, boots, caddy, tripod);

  // Everything except the animated humidifier and the live sill station is static.
  for (const g of [wallDecor, cart, ladder, bucket, wateringCan, stool, boxes, boots, caddy, tripod]) G.mergeStatics(g);

  // World modules attach themselves to ctx.scene (main.js does not add mod.group).
  if (ctx.scene) ctx.scene.add(group);
  group.updateMatrixWorld(true);

  const updaters = [humidifier.update, sill.update];
  function update(dt, time, state) {
    for (const fn of updaters) fn(dt, time, state);
  }
  update(0, 0, ctx.state);

  // main.js builds its raycast roots from an array (Array.isArray(mod.interactive)):
  // expose the tagged humidifier group as a one-item list.
  return { group, update, interactive: [humidifier.group] };
}