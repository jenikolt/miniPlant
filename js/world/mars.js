// MINIPLANT — Martian exterior: sky & terrain orchestration, sun/shadow rig, six-wheeled
// pressurised rover, solar array, comms mast, cargo, flag, ARES-04 sign, landing lights
// and wind-blown dust. Deterministic, asset-free, not interactive.
//
// API: export function createMars(ctx) -> { group, update(dt, time, state) }

import * as THREE from 'three';
import {
  TAU, clamp, lerp, add, group, box, rbox, cyl, sphere, torus, plane, pipe, capsule, decal, contactShadow, merge,
} from '../core/geometry.js';
import { makeTexture, mulberry32 } from '../core/textures.js';
import {
  GROUND_Y, SUN_POS, SITE, terrainHeightAt, buildTerrain, buildSky, buildHorizon, buildRocks, buildPadMarkings, buildTracks,
} from './mars-terrain.js';

const UBOX = new THREE.BoxGeometry(1, 1, 1);
const UCYL = new THREE.CylinderGeometry(1, 1, 1, 12);
const UCYL8 = new THREE.CylinderGeometry(1, 1, 1, 8);

// ---------------------------------------------------------------------------
// Small construction helpers (merged bolts / brackets keep draw calls low)
// ---------------------------------------------------------------------------
function mergeParts(parts) {
  const geos = parts.map((p) => {
    const g = p[0].clone();
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(p[1], p[2], p[3]),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(p[4] || 0, p[5] || 0, p[6] || 0)),
      new THREE.Vector3(p[7] ?? 1, p[8] ?? 1, p[9] ?? 1),
    );
    g.applyMatrix4(m);
    return g;
  });
  const out = merge(geos);
  geos.forEach((g) => g.dispose());
  return out;
}
function mergedMesh(parent, parts, mat, name) {
  const mesh = new THREE.Mesh(mergeParts(parts), mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  if (name) mesh.name = name;
  parent.add(mesh);
  return mesh;
}
function rod(parent, a, b, r, mat, cast = true) {
  const va = new THREE.Vector3(a[0], a[1], a[2]), vb = new THREE.Vector3(b[0], b[1], b[2]);
  const d = vb.clone().sub(va), len = d.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 7), mat);
  mesh.position.copy(va).addScaledVector(d, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  mesh.castShadow = cast; mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function plate(parent, text, w, h, pos, rot = [0, 0, 0], o = {}) {
  return decal(parent, text, w, h, { pos, rot, bg: '#efe6d6', fg: '#1a1714', accent: '#ff7a3a', titleSize: 60, ...o });
}
function blinkEnv(mat) {
  const b = mat.userData && mat.userData.blink;
  if (!b) return 1;
  return clamp((mat.emissiveIntensity - b.min) / Math.max(0.001, b.base - b.min), 0, 1);
}

function makePanelTexture() {
  return makeTexture(512, 384, (c, w, h) => {
    c.fillStyle = '#0b141f'; c.fillRect(0, 0, w, h);
    const cols = 6, rows = 4, m = 20, gx = (w - m * 2) / cols, gy = (h - m * 2) / rows;
    for (let r = 0; r < rows; r += 1) {
      for (let q = 0; q < cols; q += 1) {
        const x = m + q * gx, y = m + r * gy;
        const gr = c.createLinearGradient(x, y, x + gx, y + gy);
        gr.addColorStop(0, '#1a3d68'); gr.addColorStop(0.45, '#23528c'); gr.addColorStop(1, '#102a4c');
        c.fillStyle = gr; c.fillRect(x + 2.5, y + 2.5, gx - 5, gy - 5);
        c.strokeStyle = 'rgba(155,205,238,0.26)'; c.lineWidth = 1;
        for (let k = 1; k < 5; k += 1) { c.beginPath(); c.moveTo(x + 2.5, y + (k * gy) / 5); c.lineTo(x + gx - 2.5, y + (k * gy) / 5); c.stroke(); }
        c.strokeStyle = 'rgba(225,238,248,0.36)'; c.lineWidth = 1.4;
        for (let k = 1; k < 3; k += 1) { c.beginPath(); c.moveTo(x + (k * gx) / 3, y + 2.5); c.lineTo(x + (k * gx) / 3, y + gy - 2.5); c.stroke(); }
      }
    }
    c.strokeStyle = '#aab3b2'; c.lineWidth = 9; c.strokeRect(4.5, 4.5, w - 9, h - 9);
    c.strokeStyle = 'rgba(18,24,26,0.8)'; c.lineWidth = 3; c.strokeRect(11, 11, w - 22, h - 22);
    const dg = c.createLinearGradient(0, h * 0.5, 0, h);
    dg.addColorStop(0, 'rgba(190,120,78,0)'); dg.addColorStop(1, 'rgba(190,120,78,0.4)');
    c.fillStyle = dg; c.fillRect(0, 0, w, h);
    const rng = mulberry32(88);
    for (let i = 0; i < 700; i += 1) {
      c.fillStyle = 'rgba(205,140,95,' + (0.05 + rng() * 0.22) + ')';
      c.beginPath(); c.arc(rng() * w, rng() * h, 0.6 + rng() * 1.8, 0, TAU); c.fill();
    }
    for (const [bx, by] of [[16, 16], [w - 16, 16], [16, h - 16], [w - 16, h - 16]]) {
      c.fillStyle = '#c9cfcb'; c.beginPath(); c.arc(bx, by, 4.5, 0, TAU); c.fill();
      c.fillStyle = '#3c4443'; c.beginPath(); c.arc(bx, by, 2, 0, TAU); c.fill();
    }
  }, { anisotropy: 8 });
}

function makeFlagTexture() {
  return makeTexture(640, 384, (c, w, h) => {
    c.fillStyle = '#e9e1d0'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ff7a3a'; c.fillRect(0, 0, w, h * 0.19);
    c.fillStyle = '#1b1714'; c.fillRect(0, h * 0.83, w, h * 0.17);
    for (let i = 0; i < 30; i += 1) {
      c.fillStyle = i % 2 ? 'rgba(255,190,110,0.55)' : 'rgba(255,122,58,0.55)';
      c.fillRect(28 + i * 19, h * 0.87, 10, h * 0.1);
    }
    c.save(); c.translate(w * 0.165, h * 0.5);
    c.strokeStyle = '#ff7a3a'; c.lineWidth = 9; c.beginPath();
    for (let i = 0; i < 6; i += 1) { const a = (i / 6) * TAU + Math.PI / 6; const x = Math.cos(a) * 52, y = Math.sin(a) * 52; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
    c.closePath(); c.stroke();
    c.fillStyle = '#3f9b6b'; c.beginPath(); c.ellipse(8, -2, 26, 14, -0.7, 0, TAU); c.fill();
    c.fillStyle = '#1b1714'; c.beginPath(); c.arc(-12, 16, 4.5, 0, TAU); c.fill();
    c.restore();
    c.fillStyle = '#1b1714'; c.font = "800 60px 'Unbounded', 'Manrope', sans-serif"; c.textBaseline = 'middle'; c.fillText('ARES-04', w * 0.34, h * 0.45);
    c.fillStyle = '#6a5848'; c.font = "600 21px 'JetBrains Mono', monospace"; c.fillText('MINIPLANT · РАВНИНА УТОПИЯ', w * 0.345, h * 0.65);
    const rng = mulberry32(31);
    for (let i = 0; i < 240; i += 1) { c.fillStyle = 'rgba(120,80,50,' + (0.03 + rng() * 0.08) + ')'; c.fillRect(rng() * w, rng() * h, 2 + rng() * 14, 1 + rng() * 2); }
  }, { anisotropy: 4 });
}

// ---------------------------------------------------------------------------
// Rover — six-wheeled pressurised lab on a rocker-bogie chassis
// ---------------------------------------------------------------------------
function buildRover(M, foil, panelMat, lampMat, lampRed, glowLamp) {
  const g = group(null, 'rover');
  g.position.set(SITE.rover.x, terrainHeightAt(SITE.rover.x, SITE.rover.z), SITE.rover.z);
  g.rotation.y = SITE.rover.yaw;
  contactShadow(g, 4.1, 3.0, [0, 0, -0.1], 0.42, 0);
  const C18 = new THREE.CylinderGeometry(1, 1, 1, 20);

  // wheels, hubs, rocker-bogie suspension
  const WHEEL_Z = [1.05, -0.08, -1.2];
  const susp = [];
  for (const zc of WHEEL_Z) {
    for (const sx of [-1, 1]) {
      const tireParts = [[C18, 0, 0, 0, 0, 0, Math.PI / 2, 0.4, 0.3, 0.4]];
      for (let i = 0; i < 16; i += 1) {
        const a = (i / 16) * TAU;
        tireParts.push([UBOX, 0, Math.cos(a) * 0.392, Math.sin(a) * 0.392, a, 0, 0, 0.33, 0.085, 0.13]);
      }
      const tire = mergedMesh(g, tireParts, M.rubber, 'tire');
      tire.position.set(sx * 0.87, 0.4, zc);
      const hubParts = [[C18, 0, 0, 0, 0, 0, Math.PI / 2, 0.18, 0.33, 0.18], [UCYL, sx * 0.175, 0, 0, 0, 0, Math.PI / 2, 0.11, 0.05, 0.11]];
      for (let b = 0; b < 6; b += 1) { const a = (b / 6) * TAU; hubParts.push([UCYL8, sx * 0.2, Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0, 0, Math.PI / 2, 0.022, 0.04, 0.022]); }
      const hub = mergedMesh(g, hubParts, M.metalDark, 'hub');
      hub.position.copy(tire.position);
      const cap = mergedMesh(g, [[C18, sx * 0.19, 0, 0, 0, 0, Math.PI / 2, 0.085, 0.04, 0.085]], M.metalOrange, 'hub-cap');
      cap.position.copy(tire.position);
      susp.push([UBOX, sx * 0.74, 0.42, zc, 0, 0, 0, 0.1, 0.22, 0.26]);
      susp.push([UBOX, sx * 0.62, 0.75, zc, 0, 0, sx * -0.53, 0.36, 0.06, 0.09]);
      susp.push([UBOX, sx * 0.63, 0.55, zc, 0, 0, sx * -0.69, 0.34, 0.06, 0.09]);
    }
    susp.push([UBOX, 0.5, 0.74, -0.05, 0, 0, 0, 0.075, 0.1, 2.6]);
    susp.push([UBOX, -0.5, 0.74, -0.05, 0, 0, 0, 0.075, 0.1, 2.6]);
  }
  mergedMesh(g, susp, M.metalDark, 'suspension');

  const body = group(g, 'rover-body', [0, 0, 0]);

  // chassis frame, fenders, bumpers, sidesteps
  mergedMesh(body, [
    [UBOX, 0, 0.76, 0, 0, 0, 0, 1.0, 0.16, 2.72], [UBOX, 0, 0.9, 0, 0, 0, 0, 1.3, 0.05, 2.3],
    [UBOX, 0.5, 0.86, 0, 0, 0, 0, 0.07, 0.14, 2.98], [UBOX, -0.5, 0.86, 0, 0, 0, 0, 0.07, 0.14, 2.98],
    [UBOX, 0.88, 0.925, 1.05, 0, 0, 0, 0.37, 0.055, 0.95], [UBOX, -0.88, 0.925, 1.05, 0, 0, 0, 0.37, 0.055, 0.95],
    [UBOX, 0.88, 0.925, -0.65, 0, 0, 0, 0.37, 0.055, 1.72], [UBOX, -0.88, 0.925, -0.65, 0, 0, 0, 0.37, 0.055, 1.72],
    [UBOX, 0, 0.72, 1.46, 0, 0, 0, 1.36, 0.2, 0.16], [UBOX, 0, 0.72, -1.46, 0, 0, 0, 1.36, 0.2, 0.14],
    [UBOX, 0.98, 0.875, -0.05, 0, 0, 0, 0.14, 0.06, 1.5], [UBOX, -0.98, 0.875, -0.05, 0, 0, 0, 0.14, 0.06, 1.5],
  ], M.metalDark, 'rover-frame');
  mergedMesh(body, [
    [UBOX, 0, 0.735, 1.55, 0, 0, 0, 1.12, 0.09, 0.045], [UBOX, 0, 0.745, -1.545, 0, 0, 0, 1.12, 0.09, 0.04],
    [UBOX, 0, 1.02, 1.2, 0, 0, 0, 0.06, 0.06, 0.3], [UBOX, 0, 1.02, -1.25, 0, 0, 0, 0.06, 0.06, 0.3],
  ], M.metalOrange, 'rover-bumpers');

  // pressurized cabin
  rbox(body, 1.36, 0.86, 2.0, 0.16, M.metalCream, [0, 1.42, -0.12]);
  rbox(body, 1.44, 0.2, 2.08, 0.07, M.metalOrange, [0, 1.0, -0.12]);
  rbox(body, 1.26, 0.44, 0.52, 0.12, M.metalCream, [0, 1.2, 0.9]);
  rbox(body, 1.3, 0.08, 1.9, 0.035, M.metalDark, [0, 1.88, -0.12]);
  rbox(body, 1.12, 0.58, 0.07, 0.03, M.metalBlack, [0, 1.64, 0.95], { rot: [-0.26, 0, 0] });
  rbox(body, 1.0, 0.47, 0.04, 0.02, M.glassDark, [0, 1.652, 0.99], { rot: [-0.26, 0, 0] });
  box(body, 0.045, 0.52, 0.055, M.metalBlack, [0, 1.65, 1.0], { rot: [-0.26, 0, 0] });
  for (const sx of [-1, 1]) for (const pz of [0.42, -0.2]) {
    torus(body, 0.155, 0.028, M.metalBlack, [sx * 0.695, 1.52, pz], { rot: [0, Math.PI / 2, 0], radialSeg: 8, tubularSeg: 24 });
    cyl(body, 0.14, 0.14, 0.04, M.glassDark, [sx * 0.678, 1.52, pz], { rot: [0, 0, Math.PI / 2], segments: 20, cast: false });
  }
  // hull rivets + roof bolts
  const bolts = [];
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i += 1) bolts.push([UCYL8, sx * 0.59, 1.925, -0.92 + i * 0.3, 0, 0, 0, 0.022, 0.028, 0.022]);
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i += 1) bolts.push([UCYL8, sx * 0.32, 0.79, 1.2 + i * 0.16 - 0.24, Math.PI / 2, 0, 0, 0.024, 0.03, 0.024]);
  mergedMesh(body, bolts, M.metalMid, 'rover-bolts');

  // roof rack + payload
  mergedMesh(body, [
    [UBOX, 0.56, 1.99, -0.2, 0, 0, 0, 0.055, 0.055, 1.66], [UBOX, -0.56, 1.99, -0.2, 0, 0, 0, 0.055, 0.055, 1.66],
    [UBOX, 0, 1.99, 0.6, 0, 0, 0, 1.16, 0.045, 0.05], [UBOX, 0, 1.99, -1.0, 0, 0, 0, 1.16, 0.045, 0.05],
    [UBOX, 0, 2.03, 0.0, 0, 0, 0, 0.06, 0.045, 1.6],
    [UBOX, 0.44, 1.94, 0.62, 0, 0, 0, 0.045, 0.16, 0.045], [UBOX, -0.44, 1.94, 0.62, 0, 0, 0, 0.045, 0.16, 0.045],
    [UBOX, 0.44, 1.94, -0.98, 0, 0, 0, 0.045, 0.16, 0.045], [UBOX, -0.44, 1.94, -0.98, 0, 0, 0, 0.045, 0.16, 0.045],
  ], M.metalDark, 'roof-rack');
  rbox(body, 0.5, 0.3, 0.66, 0.05, M.metalCream, [-0.27, 2.12, -0.55]);
  rbox(body, 0.52, 0.07, 0.68, 0.025, M.metalOrange, [-0.27, 2.25, -0.55]);
  mergedMesh(body, [[UBOX, -0.27, 2.12, -0.87, 0, 0, 0, 0.08, 0.33, 0.03], [UBOX, -0.27, 2.12, -0.23, 0, 0, 0, 0.08, 0.33, 0.03]], M.metalDark, 'cargo-straps');
  capsule(body, 0.115, 0.4, foil, [0.3, 2.1, -0.6], { rot: [Math.PI / 2, 0, 0], capSeg: 5, radialSeg: 12 });
  torus(body, 0.122, 0.014, M.metalDark, [0.3, 2.1, -0.45], { radialSeg: 6, tubularSeg: 18 });
  torus(body, 0.122, 0.014, M.metalDark, [0.3, 2.1, -0.75], { radialSeg: 6, tubularSeg: 18 });
  cyl(body, 0.07, 0.07, 0.44, M.brass, [0.0, 2.06, 0.3], { rot: [0, 0, Math.PI / 2], segments: 14 });
  cyl(body, 0.077, 0.077, 0.035, M.metalDark, [0.17, 2.06, 0.3], { rot: [0, 0, Math.PI / 2], segments: 14 });
  cyl(body, 0.077, 0.077, 0.035, M.metalDark, [-0.17, 2.06, 0.3], { rot: [0, 0, Math.PI / 2], segments: 14 });
  rbox(body, 0.78, 0.05, 0.52, 0.02, M.metalDark, [0.28, 2.02, 0.44], { rot: [0.42, 0, 0] });
  plane(body, 0.72, 0.46, panelMat, [0.28, 2.068, 0.44], { rot: [-Math.PI / 2 + 0.42, 0, 0], cast: false, receive: true });
  cyl(body, 0.055, 0.07, 0.07, M.metalDark, [0.52, 1.94, 0.84], { segments: 12 });
  sphere(body, 0.055, lampRed, [0.52, 2.02, 0.84], { widthSeg: 12, heightSeg: 8, cast: false });

  // antenna mast (sways gently)
  const antenna = group(body, 'rover-antenna', [-0.5, 1.92, -1.0]);
  cyl(antenna, 0.014, 0.024, 0.95, M.metalLight, [0, 0.475, 0], { segments: 8 });
  cyl(antenna, 0.007, 0.012, 0.8, M.metalLight, [0, 1.32, 0], { segments: 6 });
  sphere(antenna, 0.034, lampRed, [0, 1.74, 0], { widthSeg: 10, heightSeg: 8, cast: false });
  mergedMesh(antenna, [[UBOX, 0, 0.84, 0, 0, 0, 0, 0.28, 0.018, 0.018], [UBOX, 0, 0.66, 0, 0, 0, 0, 0.17, 0.015, 0.015], [UBOX, 0, 1.1, 0, 0, 0, 0, 0.11, 0.014, 0.014]], M.metalMid, 'antenna-arms');

  // lamps: headlights, roof bar, tail lights, side markers
  for (const sx of [-1, 1]) {
    cyl(body, 0.115, 0.115, 0.1, M.metalDark, [sx * 0.44, 0.99, 1.2], { rot: [Math.PI / 2, 0, 0], segments: 18 });
    cyl(body, 0.093, 0.093, 0.03, lampMat, [sx * 0.44, 0.99, 1.262], { rot: [Math.PI / 2, 0, 0], segments: 18, cast: false });
    torus(body, 0.116, 0.018, M.metalMid, [sx * 0.44, 0.99, 1.256], { radialSeg: 6, tubularSeg: 20 });
    torus(body, 0.065, 0.022, M.metalOrange, [sx * 0.43, 0.72, 1.56], { radialSeg: 6, tubularSeg: 16 });
    sphere(body, 0.032, lampMat, [sx * 0.6, 1.06, 1.18], { widthSeg: 8, heightSeg: 6, cast: false });
    sphere(body, 0.045, lampRed, [sx * 0.5, 1.1, -1.14], { widthSeg: 10, heightSeg: 8, cast: false });
    const gl = new THREE.Sprite(glowLamp);
    gl.position.set(sx * 0.44, 0.99, 1.34); gl.scale.set(0.72, 0.72, 1);
    body.add(gl);
  }
  for (let i = -1; i <= 1; i += 1) {
    box(body, 0.2, 0.05, 0.09, M.metalDark, [i * 0.24, 1.99, 0.78]);
    cyl(body, 0.05, 0.05, 0.035, lampMat, [i * 0.24, 2.02, 0.82], { rot: [Math.PI / 2, 0, 0], segments: 12, cast: false });
  }

  // front manipulator arm (stowed, sways delicately)
  const arm = group(body, 'rover-arm', [0.57, 1.1, 1.17]);
  cyl(arm, 0.1, 0.12, 0.16, M.metalDark, [0, 0, 0], { rot: [0, 0, Math.PI / 2], segments: 14 });
  box(arm, 0.08, 0.62, 0.09, M.metalLight, [0, 0.31, 0]);
  box(arm, 0.05, 0.52, 0.035, M.metalOrange, [0.048, 0.32, 0]);
  cyl(arm, 0.078, 0.078, 0.2, M.metalDark, [0, 0.63, 0], { rot: [0, 0, Math.PI / 2], segments: 14 });
  const forearm = group(arm, 'rover-forearm', [0, 0.63, 0]);
  forearm.rotation.x = 1.12;
  box(forearm, 0.068, 0.5, 0.08, M.metalCream, [0, 0.25, 0]);
  cyl(forearm, 0.056, 0.056, 0.16, M.metalDark, [0, 0.51, 0], { rot: [0, 0, Math.PI / 2], segments: 12 });
  for (const sx of [-1, 1]) box(forearm, 0.032, 0.16, 0.05, M.metalOrange, [sx * 0.062, 0.62, 0], { rot: [0, 0, sx * 0.38] });
  cyl(forearm, 0.03, 0.03, 0.17, M.metalLight, [0, 0.6, 0.005], { rot: [Math.PI / 2, 0, 0], segments: 10 });

  // rear ladder, tow hooks, hazard plates
  mergedMesh(body, [
    [UBOX, 0.3, 1.22, -1.155, 0, 0, 0, 0.035, 0.92, 0.035], [UBOX, -0.3, 1.22, -1.155, 0, 0, 0, 0.035, 0.92, 0.035],
    [UBOX, 0, 0.86, -1.16, 0, 0, 0, 0.63, 0.03, 0.03], [UBOX, 0, 1.16, -1.16, 0, 0, 0, 0.63, 0.03, 0.03], [UBOX, 0, 1.46, -1.16, 0, 0, 0, 0.63, 0.03, 0.03],
  ], M.metalLight, 'rover-ladder');
  plate(body, { title: 'ARES-04', sub: 'ROVER 07', accent: '#ff7a3a' }, 0.66, 0.2, [0.692, 1.44, -0.66], [0, Math.PI / 2, 0], { titleSize: 56 });
  plate(body, { title: 'ARES-04', sub: 'ROVER 07', accent: '#ff7a3a' }, 0.66, 0.2, [-0.692, 1.44, -0.66], [0, -Math.PI / 2, 0], { titleSize: 56 });
  plate(body, { title: '«ТОПОЛЬ»', sub: 'СОХРАНЯТЬ ДИСТАНЦИЮ 1.5 м', accent: '#1b1714', bg: '#f2ae3d', fg: '#1b1714', titleSize: 58 }, 0.78, 0.19, [0, 1.42, -1.123], [0, Math.PI, 0]);
  plate(body, { title: '07', sub: 'MP-04', accent: '#ff7a3a', bg: '#efe6d6' }, 0.34, 0.16, [-0.27, 2.12, -0.218], [0, 0, 0], { titleSize: 84 });

  return { group: g, body, arm, forearm, antenna };
}

// ---------------------------------------------------------------------------
// Solar farm — three tracking rows, junction cabinet, cables, sensor mast
// ---------------------------------------------------------------------------
function buildSolarFarm(M, panelMat, lampMat) {
  const g = group(null, 'solar-farm', [0, terrainHeightAt(12, -4), 0]);
  const { xs, zs, tilt, pw, pl, py } = SITE.solar;
  const zMid = (zs[0] + zs[zs.length - 1]) / 2, zLen = zs[zs.length - 1] - zs[0] + pl;
  const parts = [], bright = [];
  for (const x of xs) {
    for (const zc of zs) {
      add(g, new THREE.PlaneGeometry(pw, pl), panelMat, [x, py, zc], { rot: [-Math.PI / 2 + tilt, 0, 0], cast: true, receive: true, name: 'pv-panel' });
    }
    // torque tube + cross rails below the glass
    bright.push([UCYL, x, py - 0.075, zMid, Math.PI / 2, 0, 0, 0.055, zLen - 0.2, 0.055]);
    for (const zb of [-6.6, -4.05, -1.5]) {
      parts.push([UBOX, x, 0.035, zb, 0, 0, 0, 0.4, 0.07, 0.4]);
      parts.push([UBOX, x, (py - 0.05) / 2 + 0.02, zb, 0, 0, 0, 0.09, py - 0.05, 0.09]);
      for (const s of [-1, 1]) {
        const dy = py - 0.14, dz = 0.95 * s, len = Math.hypot(dy, dz);
        parts.push([UBOX, x, 0.06 + dy / 2, zb + dz / 2, Math.atan2(dz, dy), 0, 0, 0.06, len, 0.06]);
        parts.push([UCYL8, x, 0.06, zb + dz, 0, 0, 0, 0.05, 0.09, 0.05]);
      }
    }
    // tracker actuator on the near end
    parts.push([UCYL, x, py - 0.07, -0.93, Math.PI / 2, 0, 0, 0.075, 0.16, 0.075]);
    bright.push([UCYL, x, py - 0.32, -0.88, 0, 0, 0.5, 0.03, 0.62, 0.03]);
    contactShadow(g, 2.5, 6.4, [x, 0, zMid], 0.36, 0);
  }
  mergedMesh(g, parts, M.metalDark, 'pv-structure');
  mergedMesh(g, bright, M.metalLight, 'pv-rails');

  // cables: row tails converge into a ground conduit toward the cabinet
  const cableMat = M.rubber;
  for (const x of xs) {
    pipe(g, [[x, py - 0.1, -0.86], [x, 0.34, -0.72], [x, 0.07, -0.62], [x - 0.3, 0.05, -0.72], [10.45, 0.045, -0.86], [10.05, 0.06, -0.95]], 0.028, cableMat, { segments: 26, radialSegments: 6 });
  }
  pipe(g, [[9.95, 0.12, -1.16], [9.55, 0.06, -1.5], [9.2, 0.06, -2.1], [8.86, 0.08, -2.65], [8.72, 0.5, -2.9]], 0.045, cableMat, { segments: 26, radialSegments: 7 });

  // junction / inverter cabinet
  const cab = group(g, 'pv-cabinet', [SITE.cabinet.x, 0, SITE.cabinet.z]);
  box(cab, 0.94, 0.12, 0.6, M.metalDark, [0, 0.06, 0]);
  rbox(cab, 0.8, 1.0, 0.48, 0.05, M.metalCream, [0, 0.62, 0]);
  rbox(cab, 0.7, 0.84, 0.05, 0.025, M.metalDark, [0, 0.62, 0.245]);
  rbox(cab, 0.4, 0.16, 0.035, 0.015, M.metalOrange, [0, 1.02, 0.26]);
  for (let i = 0; i < 5; i += 1) box(cab, 0.42, 0.028, 0.03, M.metalBlack, [-0.06, 0.34 + i * 0.062, 0.276]);
  sphere(cab, 0.036, M.ledGreen, [0.25, 0.94, 0.28], { widthSeg: 10, heightSeg: 8, cast: false });
  sphere(cab, 0.03, M.ledAmber, [0.15, 0.94, 0.28], { widthSeg: 10, heightSeg: 8, cast: false });
  cyl(cab, 0.03, 0.03, 0.05, M.metalMid, [0.26, 0.72, 0.285], { rot: [Math.PI / 2, 0, 0], segments: 10 });
  plate(cab, { title: 'PV-04', sub: '4.8 kW · 96 V DC', footnote: 'ИНВЕРТОР · MPPT', accent: '#ff7a3a' }, 0.62, 0.2, [0, 0.8, 0.276], [0, 0, 0], { titleSize: 64 });
  plate(cab, { title: 'ОСТОРОЖНО · 600 В', sub: '', bg: '#f2ae3d', fg: '#1b1716', accent: '#1b1716', hazard: false, titleSize: 50 }, 0.64, 0.13, [0, 0.19, 0.277], [0, 0, 0]);
  pipe(cab, [[0.3, 0.2, 0.16], [0.36, 0.07, 0.32], [0.6, 0.05, 0.4]], 0.026, cableMat, { segments: 12, radialSegments: 6 });
  for (const bx of [-0.62, 0.62]) {
    cyl(cab, 0.055, 0.065, 0.72, M.metalYellow, [bx, 0.36, 0.52], { segments: 12 });
    cyl(cab, 0.057, 0.057, 0.1, M.metalBlack, [bx, 0.6, 0.52], { segments: 12 });
    sphere(cab, 0.058, M.metalBlack, [bx, 0.73, 0.52], { widthSeg: 10, heightSeg: 6 });
  }
  contactShadow(g, 1.9, 1.5, [SITE.cabinet.x, 0, SITE.cabinet.z + 0.1], 0.38, 0);

  // irradiance / wind sensor touching the skyline beside the array
  const sen = group(g, 'pv-sensor', [16.55, 0, -7.45]);
  cyl(sen, 0.024, 0.035, 2.2, M.metalMid, [0, 1.1, 0], { segments: 8 });
  box(sen, 0.44, 0.035, 0.035, M.metalMid, [0, 2.1, 0]);
  box(sen, 0.2, 0.05, 0.2, M.metalCream, [0.22, 2.16, 0], { rot: [0, 0, -0.35] });
  cyl(sen, 0.11, 0.13, 0.045, M.metalCream, [0.22, 2.2, 0], { rot: [0, 0, -0.35], segments: 16 });
  cyl(sen, 0.014, 0.014, 0.26, M.metalDark, [-0.24, 2.24, 0], { segments: 6 });
  sphere(sen, 0.045, M.metalOrange, [-0.24, 2.37, 0], { widthSeg: 10, heightSeg: 6 });
  return g;
}

// ---------------------------------------------------------------------------
// Comms mast — lattice foot, dish, anemometer, beacon, junction box, cables
// ---------------------------------------------------------------------------
function buildMast(M, dishMat, lampMat) {
  const g = group(null, 'comms-mast', [SITE.mast.x, terrainHeightAt(SITE.mast.x, SITE.mast.z), SITE.mast.z]);
  contactShadow(g, 2.9, 2.9, [0, 0, 0], 0.4, 0);
  cyl(g, 0.62, 0.72, 0.18, M.metalDark, [0, 0.09, 0], { segments: 8 });
  cyl(g, 0.44, 0.5, 0.07, M.metalMid, [0, 0.2, 0], { segments: 8 });
  const bolts = [];
  for (let i = 0; i < 6; i += 1) { const a = (i / 6) * TAU; bolts.push([UCYL8, Math.cos(a) * 0.5, 0.2, Math.sin(a) * 0.5, 0, 0, 0, 0.035, 0.05, 0.035]); }
  // anchor plates + guy wires
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * TAU + 0.5;
    const ax = Math.cos(a) * 1.3, az = Math.sin(a) * 1.3;
    box(g, 0.26, 0.06, 0.22, M.metalDark, [ax, 0.05, az], { rot: [0, -a, 0] });
    bolts.push([UCYL8, ax, 0.1, az, 0, 0, 0, 0.032, 0.06, 0.032]);
    rod(g, [ax, 0.1, az], [0.05 * Math.cos(a), 2.75, 0.05 * Math.sin(a)], 0.012, M.metalDark, false);
  }
  mergedMesh(g, bolts, M.metalLight, 'mast-bolts');
  // segmented mast with hazard bands and collars
  cyl(g, 0.09, 0.11, 2.2, M.metalMid, [0, 1.2, 0], { segments: 14 });
  cyl(g, 0.07, 0.088, 1.7, M.metalMid, [0, 3.15, 0], { segments: 12 });
  cyl(g, 0.045, 0.068, 0.9, M.metalLight, [0, 4.4, 0], { segments: 10 });
  for (let i = 0; i < 4; i += 1) cyl(g, 0.113, 0.113, 0.17, i % 2 ? M.metalCream : M.metalOrange, [0, 0.62 + i * 0.18, 0], { segments: 14 });
  for (const yy of [2.32, 3.98, 4.2]) cyl(g, 0.105, 0.105, 0.07, M.metalDark, [0, yy, 0], { segments: 14 });
  // equipment shelves, omni antenna, warning plates
  rbox(g, 0.34, 0.24, 0.2, 0.035, M.metalCream, [0.24, 2.2, 0.06]);
  cyl(g, 0.016, 0.016, 0.55, M.metalLight, [-0.2, 2.72, 0], { segments: 6 });
  sphere(g, 0.036, M.metalOrange, [-0.2, 3.0, 0], { widthSeg: 8, heightSeg: 6 });
  plate(g, { title: 'COMMS-04', sub: 'X-BAND · 8.4 ГГц', accent: '#ff7a3a' }, 0.5, 0.16, [-0.086, 1.52, 0.02], [0, -Math.PI / 2, 0], { titleSize: 60 });
  plate(g, { title: 'НЕ ПОДХОДИТЬ', sub: 'РАДИОЧАСТОТНОЕ ИЗЛУЧЕНИЕ', bg: '#f2ae3d', fg: '#1b1716', accent: '#1b1716', titleSize: 52 }, 0.62, 0.15, [0.24, 2.2, 0.166], [0, 0, 0]);

  // dish assembly (slight sway) — bowl aimed up-left into the sky
  const head = group(g, 'mast-head', [0.46, 3.78, -0.12]);
  rod(g, [0.06, 3.7, -0.02], [0.44, 3.82, -0.1], 0.035, M.metalDark);
  box(g, 0.16, 0.22, 0.16, M.metalDark, [0.08, 3.78, -0.02]);
  const lathe = [];
  for (const [r, y] of [[0.06, 0], [0.2, 0.025], [0.36, 0.07], [0.5, 0.16], [0.6, 0.27], [0.68, 0.4]]) lathe.push(new THREE.Vector2(r, y));
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(lathe, 30), dishMat);
  bowl.castShadow = true; bowl.receiveShadow = true; bowl.name = 'dish-bowl';
  head.add(bowl);
  torus(head, 0.68, 0.024, M.metalMid, [0, 0.4, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 6, tubularSeg: 36 });
  cyl(head, 0.075, 0.06, 0.3, M.metalDark, [0, 0.06, 0], { segments: 12 });
  cyl(head, 0.05, 0.035, 0.15, M.metalDark, [0, 0.72, 0], { rot: [Math.PI, 0, 0], segments: 10 });
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * TAU + 0.4;
    rod(head, [Math.cos(a) * 0.62, 0.36, Math.sin(a) * 0.62], [0, 0.74, 0], 0.012, M.metalLight, false);
  }
  torus(head, 0.3, 0.035, M.metalOrange, [0, 0.06, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 6, tubularSeg: 28 });
  const dishDir = new THREE.Vector3(-0.45, 0.74, -0.5).normalize();
  head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dishDir);

  // anemometer (spins slowly)
  const anem = group(g, 'anemometer', [0, 4.86, 0]);
  cyl(anem, 0.02, 0.02, 0.3, M.metalLight, [0, 0.15, 0], { segments: 8 });
  const spin = group(anem, 'anemometer-rotor', [0, 0.3, 0]);
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * TAU;
    const dx = Math.cos(a), dz = Math.sin(a);
    rod(spin, [0, 0, 0], [dx * 0.24, 0, dz * 0.24], 0.012, M.metalLight, false);
    sphere(spin, 0.05, M.metalCream, [dx * 0.27, -0.01, dz * 0.27], { widthSeg: 10, heightSeg: 7 });
  }
  // beacon on top
  cyl(g, 0.05, 0.07, 0.14, M.metalDark, [0, 4.95, 0], { segments: 12 });
  sphere(g, 0.078, M.ledRed, [0, 5.07, 0], { widthSeg: 14, heightSeg: 10, cast: false });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.tex.glow, color: 0xff6048, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  glow.position.set(0, 5.07, 0); glow.scale.set(1.25, 1.25, 1);
  g.add(glow);

  // junction box at the foot + cable to the greenhouse plinth
  const jb = group(g, 'mast-junction', [0.92, 0, 0.42]);
  rbox(jb, 0.36, 0.52, 0.26, 0.04, M.metalCream, [0, 0.3, 0], { rot: [0, -0.4, 0] });
  box(jb, 0.42, 0.07, 0.3, M.metalDark, [0, 0.035, 0], { rot: [0, -0.4, 0] });
  sphere(jb, 0.03, M.ledGreen, [0.1, 0.5, 0.13], { widthSeg: 8, heightSeg: 6, cast: false });
  plate(jb, { title: 'COMMS', sub: 'PWR · 24 В', accent: '#ff7a3a' }, 0.3, 0.11, [0.0, 0.36, 0.125], [0, -0.4, 0], { titleSize: 62 });
  pipe(g, [[0.92, 0.12, 0.56], [1.05, 0.05, 0.95], [1.25, 0.05, 2.0], [1.62, 0.05, 3.0], [1.95, 0.08, 3.55]], 0.036, M.rubber, { segments: 30, radialSegments: 6 });
  pipe(g, [[0.85, 0.4, 0.4], [0.6, 0.1, 0.3], [0.16, 0.08, 0.14]], 0.03, M.rubber, { segments: 14, radialSegments: 6 });
  return { group: g, head, spin, glowMat: glow.material, dishDir };
}

// ---------------------------------------------------------------------------
// Cargo crates, LZ pods, canisters
// ---------------------------------------------------------------------------
function buildCargo(M, lampMat) {
  const g = group(null, 'cargo');
  const gy = (x, z) => terrainHeightAt(x, z);
  const crate = (x, z, yaw, w, h, d, top = null, title = 'ГРУЗ · 04') => {
    const c = group(g, 'crate', [x, gy(x, z), z]);
    c.rotation.y = yaw;
    rbox(c, w, h, d, 0.04, M.metalCream, [0, h / 2 + 0.05, 0]);
    rbox(c, w + 0.035, 0.06, d + 0.035, 0.02, M.metalOrange, [0, h + 0.07, 0]);
    mergedMesh(c, [
      [UBOX, -w / 2, h / 2 + 0.05, -d / 2, 0, 0, 0, 0.055, h + 0.04, 0.055], [UBOX, w / 2, h / 2 + 0.05, -d / 2, 0, 0, 0, 0.055, h + 0.04, 0.055],
      [UBOX, -w / 2, h / 2 + 0.05, d / 2, 0, 0, 0, 0.055, h + 0.04, 0.055], [UBOX, w / 2, h / 2 + 0.05, d / 2, 0, 0, 0, 0.055, h + 0.04, 0.055],
      [UBOX, 0, 0.045, 0, 0, 0, 0, w + 0.04, 0.07, d + 0.04],
      [UBOX, 0, h * 0.55 + 0.05, d / 2 + 0.004, 0, 0, 0, w + 0.02, 0.045, 0.022],
      [UBOX, 0, h * 0.55 + 0.05, -d / 2 - 0.004, 0, 0, 0, w + 0.02, 0.045, 0.022],
    ], M.metalDark, 'crate-frame');
    plate(c, { title: 'ARES-04', sub: title, accent: '#ff7a3a' }, Math.min(w * 0.74, 0.52), 0.17, [0, h * 0.64, d / 2 + 0.012], [0, 0, 0], { titleSize: 66 });
    plate(c, { title: 'ВЕРХ', sub: '', bg: '#f2ae3d', fg: '#1b1716', accent: '#1b1716', titleSize: 70 }, w * 0.4, 0.11, [0, h * 0.3, d / 2 + 0.012], [0, 0, 0]);
    if (top) {
      rbox(c, w * 0.72, 0.2, d * 0.8, 0.03, M.metalTeal, [0.03, h + 0.22, -0.02], { rot: [0, 0.18, 0] });
      box(c, w * 0.74, 0.045, 0.05, M.metalDark, [0.03, h + 0.23, -0.02], { rot: [0, 0.18, 0] });
    }
    return c;
  };
  for (const [x, z, yaw, w, h, d] of SITE.cargoNear) crate(x, z, yaw, w, h, d, null, 'ПОЛЕВОЙ НАБОР');
  crate(10.05, -10.15, 0.16, 0.7, 0.6, 0.62, true, 'БАТАРЕИ · LiFePO4');
  crate(10.12, -9.42, -0.1, 0.56, 0.42, 0.5, null, 'ЗАПЧАСТИ · NFT');
  box(g, 1.5, 0.075, 1.0, M.cardBoard, [10.38, gy(10.38, -9.9) + 0.06, -9.86], { rot: [0, 0.08, 0] });
  for (const dz of [-0.38, 0, 0.38]) box(g, 1.44, 0.07, 0.1, M.metalDark, [10.38, gy(10.38, -9.9) + 0.03, -9.86 + dz], { rot: [0, 0.08, 0] });

  // pressurised sample-return pod lying in the LZ ring
  const pod = group(g, 'cargo-pod', [11.05, gy(11.05, -11.35), -11.35]);
  pod.rotation.y = 0.3;
  cyl(pod, 0.5, 0.5, 1.75, M.metalCream, [0, 0.62, 0], { rot: [0, 0, Math.PI / 2], segments: 26 });
  sphere(pod, 0.5, M.metalOrange, [0.875, 0.62, 0], { scale: [0.62, 1, 1], widthSeg: 22, heightSeg: 14 });
  cyl(pod, 0.45, 0.52, 0.16, M.metalDark, [-0.9, 0.62, 0], { rot: [0, 0, Math.PI / 2], segments: 22 });
  for (const rx of [-0.62, -0.22, 0.2, 0.6]) torus(pod, 0.512, 0.03, M.metalDark, [rx, 0.62, 0], { rot: [0, Math.PI / 2, 0], radialSeg: 6, tubularSeg: 26 });
  mergedMesh(pod, [
    [UBOX, -0.55, 0.16, 0.34, 0, 0, 0, 0.16, 0.34, 0.14], [UBOX, -0.55, 0.16, -0.34, 0, 0, 0, 0.16, 0.34, 0.14],
    [UBOX, 0.5, 0.16, 0.34, 0, 0, 0, 0.16, 0.34, 0.14], [UBOX, 0.5, 0.16, -0.34, 0, 0, 0, 0.16, 0.34, 0.14],
    [UBOX, 0, 0.04, 0.36, 0, 0, 0, 1.55, 0.08, 0.14], [UBOX, 0, 0.04, -0.36, 0, 0, 0, 1.55, 0.08, 0.14],
  ], M.metalDark, 'pod-cradle');
  cyl(pod, 0.21, 0.21, 0.05, M.metalTeal, [0.02, 0.62, 0.49], { rot: [Math.PI / 2, 0, 0], segments: 22 });
  torus(pod, 0.21, 0.03, M.metalDark, [0.02, 0.62, 0.515], { radialSeg: 6, tubularSeg: 24 });
  plate(pod, { title: 'SAMPLE · 04', sub: 'ВОЗВРАТ НА ЗЕМЛЮ', accent: '#ff7a3a' }, 0.6, 0.17, [0.02, 0.74, 0.523], [0, 0, 0], { titleSize: 58 });
  plate(pod, { title: 'ОПАСНО · ДАВЛЕНИЕ 1.2 атм', sub: '', bg: '#f2ae3d', fg: '#1b1716', accent: '#1b1716', titleSize: 44 }, 0.62, 0.11, [0.02, 0.44, 0.523], [0, 0, 0]);
  contactShadow(g, 2.6, 2.2, [11.1, gy(11.1, -11.3), -11.3], 0.4, 0.3);

  // upright coolant canister + valve
  const tank = group(g, 'cargo-tank', [12.05, gy(12.05, -10.05), -10.05]);
  cyl(tank, 0.34, 0.36, 1.12, M.metalCream, [0, 0.6, 0], { segments: 22 });
  for (const yy of [0.14, 0.62, 1.08]) cyl(tank, 0.37, 0.37, 0.07, yy === 0.62 ? M.metalOrange : M.metalDark, [0, yy, 0], { segments: 22 });
  cyl(tank, 0.09, 0.12, 0.14, M.metalDark, [0, 1.22, 0], { segments: 12 });
  torus(tank, 0.11, 0.022, M.metalOrange, [0, 1.3, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 6, tubularSeg: 20 });
  box(tank, 0.24, 0.045, 0.05, M.metalDark, [0.1, 1.32, 0], { rot: [0, 0, 0.4] });
  plate(tank, { title: 'H₂O · 04', sub: 'ТЕПЛОНОСИТЕЛЬ', accent: '#ff7a3a' }, 0.44, 0.18, [0, 0.68, 0.342], [0, 0, 0], { titleSize: 60 });
  contactShadow(g, 1.2, 1.2, [12.05, gy(12.05, -10.05), -10.05], 0.36, 0);
  return g;
}

// ---------------------------------------------------------------------------
// Flag, ARES-04 site sign and amber guide lights
// ---------------------------------------------------------------------------
function buildFlag(M) {
  const g = group(null, 'flag', [SITE.flag.x, terrainHeightAt(SITE.flag.x, SITE.flag.z), SITE.flag.z]);
  g.rotation.y = -0.24;
  contactShadow(g, 1.0, 1.0, [0, 0, 0], 0.36, 0);
  cyl(g, 0.17, 0.22, 0.08, M.metalDark, [0, 0.04, 0], { segments: 14 });
  for (let i = 0; i < 3; i += 1) { const a = (i / 3) * TAU + 0.3; cyl(g, 0.028, 0.036, 0.09, M.metalMid, [Math.cos(a) * 0.22, 0.055, Math.sin(a) * 0.22], { segments: 8 }); }
  cyl(g, 0.022, 0.034, 3.0, M.metalLight, [0, 1.55, 0], { segments: 10 });
  sphere(g, 0.052, M.metalOrange, [0, 3.1, 0], { widthSeg: 12, heightSeg: 8 });
  torus(g, 0.04, 0.014, M.metalDark, [0, 2.96, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 6, tubularSeg: 14 });
  torus(g, 0.04, 0.014, M.metalDark, [0, 2.46, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 6, tubularSeg: 14 });
  const W = 1.28, H = 0.78, SX = 16, SY = 9;
  const geo = new THREE.PlaneGeometry(W, H, SX, SY);
  geo.translate(W / 2 + 0.035, 0.03, 0);
  const base = geo.attributes.position.array.slice();
  const mat = new THREE.MeshStandardMaterial({ map: makeFlagTexture(), side: THREE.DoubleSide, roughness: 0.86, metalness: 0.0 });
  const cloth = new THREE.Mesh(geo, mat);
  cloth.position.set(0, 2.68, 0);
  cloth.castShadow = true; cloth.receiveShadow = true;
  cloth.name = 'flag-cloth';
  g.add(cloth);
  return {
    group: g,
    update(time) {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i += 1) {
        const x = base[i * 3], y = base[i * 3 + 1];
        const u = clamp((x - 0.035) / W, 0, 1);
        const env = Math.pow(u, 1.15);
        p.setZ(i, env * (0.13 * Math.sin(x * 4.6 - time * 3.2 + y * 0.9) + 0.045 * Math.sin(x * 8.4 - time * 5.3 + y * 2.0)));
        p.setY(i, y - env * (0.11 + 0.035 * Math.sin(x * 5.2 - time * 2.6)));
      }
      p.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}

function buildSign(M) {
  const g = group(null, 'ares-sign', [SITE.sign.x, terrainHeightAt(SITE.sign.x, SITE.sign.z), SITE.sign.z]);
  g.rotation.y = SITE.sign.yaw;
  contactShadow(g, 2.0, 0.9, [0, 0, 0], 0.34, 0);
  for (const sx of [-0.62, 0.62]) {
    cyl(g, 0.036, 0.048, 1.62, M.metalDark, [sx, 0.81, 0], { segments: 10 });
    box(g, 0.22, 0.06, 0.26, M.metalDark, [sx, 0.04, 0]);
    box(g, 0.14, 0.05, 0.14, M.metalOrange, [sx, 0.1, 0]);
  }
  rbox(g, 1.74, 0.7, 0.07, 0.035, M.metalDark, [0, 1.36, 0.035]);
  rbox(g, 1.78, 0.05, 0.12, 0.02, M.metalOrange, [0, 1.735, 0.035]);
  plate(g, { title: 'ARES-04', sub: 'ОРАНЖЕРЕЯ · СЕКТОР 04', footnote: 'РАВНИНА УТОПИЯ · 18.4° N 77.4° E', accent: '#ff7a3a' }, 1.64, 0.6, [0, 1.36, 0.078], [0, 0, 0], { titleSize: 88 });
  plate(g, { title: 'БИОРЕГЕНЕРАТИВНЫЙ КОМПЛЕКС · 24/7', sub: '', bg: '#1c1a17', fg: '#f2e8d6', accent: '#8fe6c0', titleSize: 40 }, 1.56, 0.13, [0, 0.93, 0.037], [0, 0, 0]);
  sphere(g, 0.036, M.ledGreen, [0.78, 1.72, 0.11], { widthSeg: 8, heightSeg: 6, cast: false });
  return g;
}

function buildLandingLights(M) {
  const root = group(null, 'landing-lights');
  const pts = SITE.lights.map(([x, z]) => new THREE.Vector3(x, terrainHeightAt(x, z), z));
  // skip any that would collide with the rover body silhouette
  const postGeo = mergeParts([
    [UCYL, 0, 0.03, 0, 0, 0, 0, 0.115, 0.06, 0.115],
    [UCYL, 0, 0.24, 0, 0, 0, 0, 0.036, 0.4, 0.036],
    [UCYL, 0, 0.45, 0, 0, 0, 0, 0.078, 0.075, 0.078],
    [UBOX, 0, 0.33, 0, 0, 0, 0.6, 0.1, 0.028, 0.028],
  ]);
  const posts = new THREE.InstancedMesh(postGeo, M.metalDark, pts.length);
  const lenses = new THREE.InstancedMesh(new THREE.SphereGeometry(0.058, 12, 8), M.ledAmber, pts.length);
  const d = new THREE.Object3D();
  pts.forEach((p, i) => {
    d.position.set(p.x, p.y, p.z); d.rotation.set(0, i * 1.7, 0); d.scale.set(1, 1, 1); d.updateMatrix(); posts.setMatrixAt(i, d.matrix);
    d.position.y = p.y + 0.52; d.updateMatrix(); lenses.setMatrixAt(i, d.matrix);
  });
  posts.castShadow = true; posts.receiveShadow = true; lenses.castShadow = false;
  root.add(posts, lenses);
  const gp = new Float32Array(pts.length * 3);
  pts.forEach((p, i) => { gp[i * 3] = p.x; gp[i * 3 + 1] = p.y + 0.52; gp[i * 3 + 2] = p.z; });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(gp, 3));
  const glowMat = new THREE.PointsMaterial({
    map: M.tex.glow, color: 0xffb054, size: 0.66, sizeAttenuation: true, transparent: true, opacity: 0.45,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  });
  const glow = new THREE.Points(geo, glowMat);
  glow.frustumCulled = false; glow.renderOrder = 6;
  root.add(glow);
  return { group: root, glowMat };
}

// ---------------------------------------------------------------------------
// Wind-blown dust — 150 additive motes in one draw call, animated in the shader
// ---------------------------------------------------------------------------
const DUST_VERT = [
  'attribute float aSeed; attribute float aSize;',
  'uniform float uTime;',
  'varying float vA;',
  'void main() {',
  '  vec3 p = position;',
  '  float t = uTime;',
  '  p.x += sin(t * 0.11 + aSeed * 23.0) * 3.4 + sin(t * 0.37 + aSeed * 9.0) * 0.7;',
  '  p.y += sin(t * 0.42 + aSeed * 31.0) * 0.35 + sin(t * 0.19 + aSeed * 5.0) * 0.3;',
  '  p.z += cos(t * 0.16 + aSeed * 17.0) * 2.2;',
  '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
  '  gl_Position = projectionMatrix * mv;',
  '  float d = max(1.0, -mv.z);',
  '  gl_PointSize = clamp(aSize * 520.0 / d, 1.0, 20.0);',
  '  float tw = 0.35 + 0.65 * (0.5 + 0.5 * sin(t * (0.6 + aSeed * 1.7) + aSeed * 40.0));',
  '  vA = tw * smoothstep(0.8, 3.0, d) * (1.0 - smoothstep(34.0, 48.0, d));',
  '}',
].join('\n');
const DUST_FRAG = [
  'uniform vec3 uColor; uniform float uOpacity; varying float vA;',
  'void main() {',
  '  float r = length(gl_PointCoord - 0.5);',
  '  float a = 1.0 - smoothstep(0.06, 0.5, r);',
  '  gl_FragColor = vec4(uColor, a * vA * uOpacity);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

function buildDust() {
  const N = 160;
  const rng = mulberry32(5512);
  const pos = new Float32Array(N * 3), seed = new Float32Array(N), size = new Float32Array(N);
  for (let i = 0; i < N; i += 1) {
    pos[i * 3] = -23 + rng() * 46;
    pos[i * 3 + 1] = -0.4 + Math.pow(rng(), 1.5) * 7.6;
    pos[i * 3 + 2] = -27 + rng() * 37;
    seed[i] = rng();
    size[i] = 0.07 + Math.pow(rng(), 2) * 0.26;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color('#ffd6ac') }, uOpacity: { value: 0.55 } },
    vertexShader: DUST_VERT, fragmentShader: DUST_FRAG,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const points = new THREE.Points(geo, mat);
  points.name = 'mars-dust';
  points.frustumCulled = false;
  points.renderOrder = 7;
  return { points, mat };
}

// ---------------------------------------------------------------------------
// Assembly + animation
// ---------------------------------------------------------------------------
export function createMars(ctx) {
  const M = ctx.materials, scene = ctx.scene;
  const root = group(ctx.scene, 'mars-exterior');
  scene.fog = new THREE.FogExp2(0xb87458, 0.0075);

  // --- backdrop ---------------------------------------------------------------
  const sky = buildSky(ctx); root.add(sky.group);
  root.add(buildTerrain());
  root.add(buildHorizon());
  root.add(buildRocks());
  root.add(buildPadMarkings());
  root.add(buildTracks());

  // --- local materials ----------------------------------------------------------
  const foil = new THREE.MeshStandardMaterial({ color: 0xd8b166, roughness: 0.3, metalness: 0.85, envMap: M.envMap, envMapIntensity: 0.9 });
  const panelMat = new THREE.MeshStandardMaterial({ map: makePanelTexture(), roughness: 0.28, metalness: 0.5, envMap: M.envMap, envMapIntensity: 0.85 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x2a2118, roughness: 0.32, metalness: 0.1, emissive: 0xffd29a, emissiveIntensity: 1.6 });
  const lampRed = new THREE.MeshStandardMaterial({ color: 0x1a0a08, roughness: 0.35, metalness: 0.1, emissive: 0xff5a3c, emissiveIntensity: 1.2 });
  const dishMat = M.metalCream.clone(); dishMat.side = THREE.DoubleSide;
  const glowLamp = new THREE.SpriteMaterial({ map: M.tex.glow, color: 0xffcf9a, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

  // --- light & shadow rig --------------------------------------------------------
  const sun = new THREE.DirectionalLight(0xffd0a0, 2.2);
  sun.position.set(SUN_POS[0], SUN_POS[1], SUN_POS[2]);
  sun.target.position.set(0, 0.6, -1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 2; sc.far = 85;
  sc.updateProjectionMatrix();
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; sun.shadow.radius = 2.4;
  root.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xffc7a4, 0x4a2518, 0.42);
  root.add(hemi);
  const fill = new THREE.DirectionalLight(0x9fbce0, 0.28);
  fill.position.set(17, 9, 20);
  root.add(fill);

  // --- hardware -------------------------------------------------------------------
  const rover = buildRover(M, foil, panelMat, lampMat, lampRed, glowLamp); root.add(rover.group);
  root.add(buildSolarFarm(M, panelMat, lampMat));
  const mast = buildMast(M, dishMat, lampMat); root.add(mast.group);
  root.add(buildCargo(M, lampMat));
  const flag = buildFlag(M); root.add(flag.group);
  root.add(buildSign(M));
  const lights = buildLandingLights(M); root.add(lights.group);
  const dust = buildDust(); root.add(dust.points);

  // --- animated colours (no per-frame allocation) --------------------------------
  const fogT = new THREE.Color();
  const FOG_DAY = new THREE.Color(0xb87458), FOG_NIGHT = new THREE.Color(0x262b46);
  const SUN_DAY = new THREE.Color(0xffd0a0), SUN_BLOOM = new THREE.Color(0xffc58c), SUN_NIGHT = new THREE.Color(0x9aa8ee);
  const SKY_DAY = new THREE.Color(0xffc7a4), SKY_NIGHT = new THREE.Color(0x6f7fb8);
  const GND_DAY = new THREE.Color(0x4a2518), GND_NIGHT = new THREE.Color(0x1a1a2e);
  const FILL_DAY = new THREE.Color(0x9fbce0), FILL_NIGHT = new THREE.Color(0x5b70b0);
  const DUST_DAY = new THREE.Color(0xffd6ac), DUST_NIGHT = new THREE.Color(0x9fb2ff);
  const sunColT = new THREE.Color(), skyT = new THREE.Color(), gndT = new THREE.Color(), fillT = new THREE.Color(), dustT = new THREE.Color();
  let nightMix = 0, warmMix = 0;

  function update(dt, time, state) {
    const mode = state && state.lightMode ? state.lightMode : 'veg';
    const k = 1 - Math.exp(-dt * 2.2);
    nightMix += ((mode === 'night' ? 1 : 0) - nightMix) * k;
    warmMix += ((mode === 'bloom' ? 1 : 0) - warmMix) * k;
    const t = nightMix;

    // sun, sky fill, hemisphere, fog
    sun.intensity = lerp(2.2, 0.46, t) * (1 + warmMix * 0.035 * (1 - t));
    sun.color.copy(sunColT.copy(SUN_DAY).lerp(SUN_BLOOM, warmMix * (1 - t)).lerp(SUN_NIGHT, t));
    hemi.intensity = lerp(0.42, 0.28, t);
    hemi.color.copy(skyT.copy(SKY_DAY).lerp(SKY_NIGHT, t));
    hemi.groundColor.copy(gndT.copy(GND_DAY).lerp(GND_NIGHT, t));
    fill.intensity = lerp(0.28, 0.2, t);
    fill.color.copy(fillT.copy(FILL_DAY).lerp(FILL_NIGHT, t));
    scene.fog.color.copy(fogT.copy(FOG_DAY).lerp(FOG_NIGHT, t));
    scene.fog.density = lerp(0.0075, 0.0082, t);
    sky.update(t, time, warmMix, scene.fog.color);

    // local lamps & practical lights
    const lamp = lerp(1.25, 3.2, t);
    lampMat.emissiveIntensity = lamp + Math.sin(time * 5.3) * 0.05 * (1 - t);
    lampRed.emissiveIntensity = lerp(1.0, 2.8, t) * (0.72 + 0.28 * Math.sin(time * 2.3));
    glowLamp.opacity = lerp(0.2, 0.52, t);

    // beacon / landing-light halos follow the shared blink materials
    mast.glowMat.opacity = 0.18 + 0.95 * blinkEnv(M.ledRed);
    lights.glowMat.opacity = (0.16 + 0.7 * blinkEnv(M.ledAmber)) * lerp(0.6, 1.0, t);

    // dust
    dust.mat.uniforms.uTime.value = time;
    dust.mat.uniforms.uColor.value.copy(dustT.copy(DUST_DAY).lerp(DUST_NIGHT, t));
    dust.mat.uniforms.uOpacity.value = lerp(0.55, 0.42, t);

    // delicate motion: rover body settle, arm, antenna, anemometer, flag
    const breathe = Math.sin(time * 1.25);
    rover.body.position.y = breathe * 0.006;
    rover.body.rotation.z = Math.sin(time * 0.82 + 0.4) * 0.004;
    rover.arm.rotation.x = 0.06 + Math.sin(time * 0.7) * 0.03;
    rover.arm.rotation.z = Math.sin(time * 0.47 + 1.1) * 0.022;
    rover.forearm.rotation.x = 1.12 + Math.sin(time * 0.58 + 0.7) * 0.045;
    rover.antenna.rotation.x = Math.sin(time * 1.15) * 0.05;
    rover.antenna.rotation.z = Math.sin(time * 0.86 + 1.2) * 0.055;
    mast.spin.rotation.y = time * 2.3 + Math.sin(time * 0.4) * 0.3;
    mast.head.rotation.z = Math.sin(time * 0.43) * 0.008;
    flag.update(time);
  }

  update(0, 0, ctx.state || { lightMode: 'veg' });

  return {
    group: root,
    update,
    // exposed for QA / other systems (optional, not part of the required contract)
    lights: { sun, hemi, fill },
    sky,
    terrainHeightAt,
    sites: SITE,
  };
}
