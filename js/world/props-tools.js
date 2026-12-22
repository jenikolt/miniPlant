// MINIPLANT — floor props toolkit.
// Material-batched geometry kit (one merged mesh per material) plus the tool cart,
// folding stepladder, mixing bucket and watering can. Everything here rests on y=0.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as G from '../core/geometry.js';
import * as TX from '../core/textures.js';

// ---------------------------------------------------------------------------
// createKit — collect primitives in local frames, bake one mesh per material.
//   k.box/rbox/cyl/cone/sphere/torus/capsule/pipe(...)  -> into current frame
//   k.at([x,y,z], yawOrEuler, () => { ... })            -> nested local frame
//   k.flush(parent)                                     -> merged meshes on parent
// ---------------------------------------------------------------------------
export function createKit(mats, name = 'props') {
  const matNames = new Map();
  for (const [key, val] of Object.entries(mats || {})) if (val && val.isMaterial) matNames.set(val, key);
  // every frame ever opened is kept in "frames" (so nested k.at() geometry is baked);
  // "stack" only tracks which frame is currently receiving primitives.
  const frames = [{ grp: new THREE.Group(), matrix: new THREE.Matrix4() }];
  const stack = [frames[0]];
  const cur = () => stack[stack.length - 1].grp;

  function at(pos, rot, fn) {
    if (typeof rot === 'function') { fn = rot; rot = 0; }
    const parent = stack[stack.length - 1].matrix;
    const euler = typeof rot === 'number' ? new THREE.Euler(0, rot || 0, 0) : new THREE.Euler(rot[0] || 0, rot[1] || 0, rot[2] || 0);
    const local = new THREE.Matrix4().compose(
      new THREE.Vector3(pos[0] || 0, pos[1] || 0, pos[2] || 0),
      new THREE.Quaternion().setFromEuler(euler),
      new THREE.Vector3(1, 1, 1),
    );
    const frame = { grp: new THREE.Group(), matrix: parent.clone().multiply(local) };
    frames.push(frame);
    stack.push(frame);
    try { fn(api); } finally { stack.pop(); }
  }

  const api = {
    at,
    box: (w, h, d, mat, pos, opts) => G.box(cur(), w, h, d, mat, pos, opts),
    rbox: (w, h, d, r, mat, pos, opts) => G.rbox(cur(), w, h, d, r, mat, pos, opts),
    cyl: (rt, rb, h, mat, pos, opts) => G.cyl(cur(), rt, rb, h, mat, pos, opts),
    cone: (r, h, mat, pos, opts) => G.cone(cur(), r, h, mat, pos, opts),
    sphere: (r, mat, pos, opts) => G.sphere(cur(), r, mat, pos, opts),
    torus: (r, tube, mat, pos, opts) => G.torus(cur(), r, tube, mat, pos, opts),
    capsule: (r, len, mat, pos, opts) => G.capsule(cur(), r, len, mat, pos, opts),
    pipe: (points, radius, mat, opts) => G.pipe(cur(), points, radius, mat, opts),
    geo: (geometry, mat, pos, opts) => G.add(cur(), geometry, mat, pos, opts),
    flush(parent, opts = {}) {
      const buckets = new Map();
      for (const fr of frames) {
        for (const m of fr.grp.children) {
          if (!m.isMesh) continue;
          m.updateMatrix();
          // RoundedBoxGeometry is non-indexed while Box/Cylinder/Torus/Pipe are indexed:
          // normalise everything to non-indexed before merging.
          const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
          g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(fr.matrix, m.matrix));
          for (const key of Object.keys(g.attributes)) {
            if (key !== 'position' && key !== 'normal' && key !== 'uv') g.deleteAttribute(key);
          }
          if (!buckets.has(m.material)) buckets.set(m.material, []);
          buckets.get(m.material).push(g);
          m.geometry.dispose();
        }
        fr.grp.clear();
      }
      let count = 0;
      for (const [mat, geos] of buckets) {
        const merged = geos.length > 1 ? mergeGeometries(geos, false) : geos[0];
        if (geos.length > 1) geos.forEach((g) => g.dispose());
        if (!merged) { console.warn('props kit: merge failed', name, matNames.get(mat)); continue; }
        const mesh = new THREE.Mesh(merged, mat);
        mesh.name = name + ':' + (matNames.get(mat) || 'mat');
        mesh.castShadow = mat.transparent ? false : (opts.cast !== undefined ? opts.cast : true);
        mesh.receiveShadow = opts.receive !== undefined ? opts.receive : true;
        parent.add(mesh);
        count += 1;
      }
      return count;
    },
  };
  return api;
}

// Wrapper over core G.decal: always passes an explicit boolean for "transparent"
// (core leaves it undefined for non-sticker plates, which makes three print a warning).
export function addDecal(parent, spec, w, h, opts = {}) {
  return G.decal(parent, spec, w, h, { transparent: false, ...opts });
}

// Small textured plane with its own material (posters, screens, printed stickers).
export function addPlate(parent, tex, w, h, pos = [0, 0, 0], rot = [0, 0, 0], opts = {}) {
  const mat = new THREE.MeshStandardMaterial({
    map: tex, roughness: opts.roughness ?? 0.72, metalness: opts.metalness ?? 0.02,
    transparent: !!opts.transparent, alphaTest: opts.alphaTest || 0,
    depthWrite: opts.depthWrite !== undefined ? opts.depthWrite : true,
    side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    emissive: 0xffffff, emissiveMap: opts.emissiveMap || tex, emissiveIntensity: opts.glow ?? 0.04,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  if (mat.alphaTest > 0) mat.transparent = true;
  return G.add(parent, new THREE.PlaneGeometry(w, h), mat, pos, {
    rot, cast: false, receive: !!opts.receive, renderOrder: 2, name: opts.name || 'plate',
  });
}

// ---------------------------------------------------------------------------
// Canvas ink: handwritten field notes + measuring strip for the mixing bucket
// ---------------------------------------------------------------------------
function makeNotebookSheet() {
  return TX.makeTexture(512, 360, (ctx, w, h) => {
    ctx.fillStyle = '#f3ecdc'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(44,127,134,0.20)'; ctx.lineWidth = 1;
    for (let y = 46; y < h - 14; y += 26) { ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(w - 16, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(201,78,34,0.35)'; ctx.beginPath(); ctx.moveTo(44, 10); ctx.lineTo(44, h - 10); ctx.stroke();
    TX.label(ctx, 'СМЕНА 47 · ЗАМЕТКИ', 56, 30, { size: 19, weight: 800, color: '#1b3a3a', family: "'Unbounded', sans-serif" });
    ctx.fillStyle = '#ff7a3a'; ctx.fillRect(56, 42, 96, 4);
    const rows = [
      ['06:00', 'полив DWC · 12 мин · EC 1.82', '#1f2a29', true],
      ['09:30', 'туман +10% · RH 84%', '#1f2a29', true],
      ['12:00', 'pH 6.12 · долив A/B 0.4 л', '#1f2a29', true],
      ['15:00', 'осмотр томатов · пасынковать', '#c94e22', false],
      ['18:00', 'свет → ВЕГ · журнал закрыть', '#1f2a29', false],
    ];
    rows.forEach((r, i) => {
      const y = 78 + i * 36;
      TX.label(ctx, r[0], 56, y, { size: 15, weight: 700, color: '#2c7f86' });
      TX.label(ctx, r[1], 118, y, { size: 15, weight: 500, color: r[2] });
      ctx.strokeStyle = r[3] ? '#3c9a6d' : '#b9582f'; ctx.lineWidth = 2.4;
      if (r[3]) { ctx.beginPath(); ctx.moveTo(w - 66, y + 1); ctx.lineTo(w - 58, y + 8); ctx.lineTo(w - 42, y - 8); ctx.stroke(); }
      else { ctx.strokeRect(w - 64, y - 8, 16, 16); }
    });
    ctx.strokeStyle = '#2f7d5c'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(w - 96, 68); ctx.quadraticCurveTo(w - 58, 44, w - 34, 62); ctx.quadraticCurveTo(w - 62, 86, w - 96, 68); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w - 94, 69); ctx.quadraticCurveTo(w - 66, 64, w - 38, 62); ctx.stroke();
    TX.label(ctx, 'MINT / 04', w - 102, 96, { size: 12, weight: 700, color: '#2f7d5c', spacing: 1.2 });
  });
}

function makeMeasureStrip() {
  return TX.makeTexture(192, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const marks = [[0.92, '10'], [0.72, '8'], [0.52, '6'], [0.32, '4'], [0.12, '2']];
    ctx.strokeStyle = '#173f45'; ctx.fillStyle = '#173f45'; ctx.lineWidth = 4;
    for (const [t, name] of marks) {
      const y = 24 + t * (h - 48);
      ctx.beginPath(); ctx.moveTo(14, y); ctx.lineTo(74, y); ctx.stroke();
      TX.label(ctx, name, 84, y, { size: 30, weight: 800, color: '#173f45' });
      TX.label(ctx, 'л', 128, y + 1, { size: 18, weight: 600, color: '#3f6a6c' });
      for (let k = 1; k < 4; k += 1) {
        const yy = y + k * ((h - 48) * 0.05);
        ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(14, yy); ctx.lineTo(k === 2 ? 54 : 40, yy); ctx.stroke(); ctx.lineWidth = 4;
      }
    }
    TX.label(ctx, 'H2O', 14, h - 12, { size: 22, weight: 800, color: '#c94e22', spacing: 2 });
  });
}

function makeSeedPacket(bg, fg, accent, title, count) {
  const light = bg !== '#e76a35';
  return TX.makeTexture(256, 460, (ctx, w, h) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent; ctx.fillRect(0, 0, w, 88);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, 88, w, 6);
    TX.label(ctx, 'СЕМЕНА', w / 2, 35, { size: 19, weight: 800, color: light ? '#fff8ec' : '#16302f', align: 'center', spacing: 3, family: "'Unbounded', sans-serif" });
    TX.label(ctx, 'SOL 47 · АГРО', w / 2, 66, { size: 14, weight: 700, color: light ? '#ffe9cf' : 'rgba(255,248,236,0.9)', align: 'center', spacing: 2 });
    ctx.strokeStyle = fg; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(w / 2, 200); ctx.lineTo(w / 2, 152); ctx.stroke();
    ctx.fillStyle = accent === '#59c27a' ? '#3c9a6d' : accent;
    ctx.save(); ctx.translate(w / 2 - 20, 164); ctx.rotate(-0.55); ctx.beginPath(); ctx.ellipse(0, 0, 22, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(w / 2 + 20, 156); ctx.rotate(0.55); ctx.beginPath(); ctx.ellipse(0, 0, 20, 9.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; TX.rr(ctx, 30, 218, w - 60, 2, 1); ctx.fill();
    TX.label(ctx, title, w / 2, 284, { size: 38, weight: 800, color: fg, align: 'center', spacing: 1, family: "'Unbounded', sans-serif" });
    TX.label(ctx, count + ' ШТ', w / 2, 342, { size: 26, weight: 800, color: fg, align: 'center', spacing: 1.5 });
    TX.label(ctx, 'АГРО · ARES-04', w / 2, 390, { size: 13, weight: 600, color: fg, align: 'center', spacing: 1.4 });
    ctx.strokeStyle = accent === '#59c27a' ? '#3c9a6d' : accent; ctx.lineWidth = 4; TX.rr(ctx, 26, 412, w - 52, 30, 8); ctx.stroke();
    TX.label(ctx, 'НЕ ВСКРЫВАТЬ ДО ПОСЕВА', w / 2, 428, { size: 9, weight: 700, color: fg, align: 'center', spacing: 0.6 });
  });
}

// ---------------------------------------------------------------------------
// Tool cart — three tiers, teal trays with orange lips, push handle on +x.
// Local +z faces the room; placed at (-6.46, 0, 4.74).
// ---------------------------------------------------------------------------
export function buildToolCart(mats) {
  const group = new THREE.Group();
  group.name = 'prop-tool-cart';
  group.position.set(-6.46, 0, 4.74);
  group.rotation.y = 0.08;
  const hose = new THREE.MeshStandardMaterial({ color: 0x3d937c, roughness: 0.7, metalness: 0.02 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0xe8dfcc, roughness: 0.95, metalness: 0 });
  const k = createKit({ ...mats, hose, cloth }, 'cart');

  // --- chassis: posts, casters, three trays ---
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 0.405, z = sz * 0.235;
    k.box(0.03, 0.78, 0.03, mats.metalLight, [x, 0.505, z]);
    k.rbox(0.042, 0.028, 0.042, 0.011, mats.plasticOrange, [x, 0.9, z]);
    k.box(0.06, 0.032, 0.056, mats.metalDark, [x, 0.09, z]);
    k.cyl(0.052, 0.052, 0.034, mats.rubber, [x, 0.052, z], { rot: [0, 0, Math.PI / 2], segments: 20 });
    k.cyl(0.021, 0.021, 0.038, mats.metalLight, [x, 0.052, z], { rot: [0, 0, Math.PI / 2], segments: 12 });
    k.cyl(0.012, 0.012, 0.05, mats.metalDark, [x, 0.098, z], { segments: 8 });
    if (sz < 0) k.box(0.032, 0.012, 0.052, mats.plasticOrange, [x, 0.1, z - 0.052], { rot: [0.3, 0, 0] });
  }
  [0.26, 0.56, 0.86].forEach((level, i) => {
    k.rbox(0.88, 0.022, 0.54, 0.012, mats.plasticTeal, [0, level - 0.011, 0]);
    k.rbox(0.88, 0.05, 0.022, 0.008, mats.plasticTeal, [0, level + 0.014, 0.26]);
    k.rbox(0.88, 0.05, 0.022, 0.008, mats.plasticTeal, [0, level + 0.014, -0.26]);
    k.rbox(0.022, 0.05, 0.54, 0.008, mats.plasticTeal, [0.43, level + 0.014, 0]);
    k.rbox(0.022, 0.05, 0.54, 0.008, mats.plasticTeal, [-0.43, level + 0.014, 0]);
    k.box(0.84, 0.012, 0.008, mats.plasticOrange, [0, level + 0.036, 0.273]);
    k.box(0.84, 0.012, 0.008, mats.plasticOrange, [0, level + 0.036, -0.273]);
    k.box(0.014, 0.07, 0.34, mats.plasticDark, [0.448, level + 0.02, 0]);
    k.box(0.014, 0.07, 0.34, mats.plasticDark, [-0.448, level + 0.02, 0]);
    if (i === 0) k.box(0.76, 0.02, 0.02, mats.metalDark, [0, 0.2, 0.19]);
  });
  for (const z of [-0.18, 0.18]) {
    k.pipe([[0.405, 0.88, z], [0.452, 0.95, z], [0.46, 1.01, z], [0.46, 1.035, z]], 0.016, mats.metalLight, { segments: 14 });
    k.cyl(0.025, 0.025, 0.022, mats.plasticOrange, [0.46, 0.905, z], { rot: [0, 0, Math.PI / 2], segments: 14 });
  }
  k.pipe([[0.46, 1.035, -0.17], [0.46, 1.035, 0.17]], 0.016, mats.metalLight, { segments: 2 });
  k.capsule(0.022, 0.21, mats.rubber, [0.46, 1.035, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 12, capSeg: 5 });
  for (const z of [-0.118, 0.118]) k.torus(0.024, 0.007, mats.plasticOrange, [0.46, 1.035, z], { radialSeg: 8, tubularSeg: 16 });

  // --- TOP SHELF (y = 0.86): shears, spray bottle, seed packets, sample jar, notebook ---
  k.at([-0.2, 0.874, 0.09], 0.5, () => {
    k.rbox(0.115, 0.008, 0.026, 0.004, mats.metalLight, [-0.058, 0.004, -0.014], { rot: [0, 0.13, 0] });
    k.rbox(0.115, 0.008, 0.026, 0.004, mats.metalDark, [-0.058, 0.002, 0.014], { rot: [0, -0.13, 0] });
    k.cyl(0.015, 0.015, 0.02, mats.metalDark, [0, 0.006, 0], { segments: 14 });
    k.cyl(0.008, 0.008, 0.026, mats.brass, [0, 0.006, 0], { segments: 10 });
    k.pipe([[0.01, 0.009, -0.006], [0.055, 0.011, -0.032], [0.12, 0.012, -0.046], [0.165, 0.014, -0.036]], 0.012, mats.plasticOrange, { segments: 12, radialSegments: 8 });
    k.pipe([[0.01, 0.009, 0.008], [0.052, 0.011, 0.03], [0.105, 0.012, 0.043], [0.15, 0.014, 0.036]], 0.012, mats.plasticOrange, { segments: 12, radialSegments: 8 });
    k.torus(0.007, 0.003, mats.metalLight, [0.022, 0.014, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 6, tubularSeg: 10 });
  });
  k.cyl(0.044, 0.052, 0.18, mats.glassThick, [0, 0.95, -0.12], { segments: 20 });
  k.cyl(0.04, 0.046, 0.1, mats.liquidTeal, [0, 0.915, -0.12], { segments: 18 });
  k.cyl(0.004, 0.004, 0.16, mats.plasticCream, [0.004, 0.94, -0.12], { segments: 6 });
  k.cyl(0.03, 0.034, 0.04, mats.plasticOrange, [0, 1.06, -0.12], { segments: 18 });
  k.rbox(0.075, 0.05, 0.044, 0.014, mats.plasticOrange, [0.006, 1.1, -0.12]);
  k.cyl(0.011, 0.013, 0.03, mats.brass, [0.048, 1.104, -0.12], { rot: [0, 0, Math.PI / 2], segments: 12 });
  k.box(0.012, 0.07, 0.018, mats.plasticDark, [0.04, 1.055, -0.12], { rot: [0, 0, 0.28] });
  // seed packets in a cork holder
  k.rbox(0.245, 0.035, 0.062, 0.01, mats.cork, [0.235, 0.8775, -0.132]);
  k.box(0.235, 0.052, 0.012, mats.cork, [0.235, 0.902, -0.16]);
  const packets = [
    { x: 0.168, z: -0.118, bg: '#f1eadb', tex: makeSeedPacket('#f1eadb', '#1b2f2c', '#59c27a', 'БАЗИЛИК', '120') },
    { x: 0.236, z: -0.126, bg: '#e76a35', tex: makeSeedPacket('#e76a35', '#fff4e2', '#ffe2a8', 'МЯТА', '80') },
    { x: 0.304, z: -0.118, bg: '#f1eadb', tex: makeSeedPacket('#f1eadb', '#1b2f2c', '#2c7f86', 'САЛАТ', '200') },
  ];
  for (const p of packets) k.rbox(0.062, 0.135, 0.012, 0.004, p.bg === '#e76a35' ? mats.plasticOrange : mats.paper, [p.x, 0.955, p.z]);
  // amber sample jar
  k.cyl(0.046, 0.042, 0.115, mats.glass, [0.34, 0.9175, 0.095], { segments: 20 });
  k.cyl(0.037, 0.034, 0.075, mats.liquidAmber, [0.34, 0.9, 0.095], { segments: 18 });
  k.cyl(0.048, 0.048, 0.018, mats.brass, [0.34, 0.984, 0.095], { segments: 20 });
  k.sphere(0.012, mats.brass, [0.34, 1.0, 0.095]);
  // field notebook, pen and elastic band
  k.at([-0.22, 0.86, -0.155], 0.1, () => {
    k.rbox(0.24, 0.01, 0.175, 0.004, mats.cork, [0, 0.006, 0]);
    k.rbox(0.228, 0.016, 0.162, 0.003, mats.paper, [0.004, 0.018, 0]);
    k.box(0.012, 0.019, 0.176, mats.plasticOrange, [0.1, 0.019, 0]);
    k.pipe([[-0.085, 0.028, -0.024], [0.01, 0.029, 0.004], [0.085, 0.03, 0.014]], 0.006, mats.plasticOrange, { segments: 10, radialSegments: 6 });
    k.cone(0.006, 0.018, mats.metalCream, [0.096, 0.03, 0.015], { rot: [0, 0, -Math.PI / 2], segments: 8 });
  });
  addPlate(group, makeNotebookSheet(), 0.205, 0.145, [-0.216, 0.8868, -0.1546], [-Math.PI / 2, 0.1, 0], { glow: 0.02 });

  // --- MIDDLE SHELF (y = 0.56): coiled hose, gloves, folded cloth, rooting gel ---
  for (const [r, y, dz] of [[0.094, 0.588, 0.0], [0.086, 0.628, 0.028], [0.09, 0.668, 0.0]]) {
    k.torus(r, 0.022, hose, [-0.24, y, dz], { rot: [Math.PI / 2, 0, 0], radialSeg: 9, tubularSeg: 30 });
  }
  k.torus(0.113, 0.007, mats.plasticOrange, [-0.24, 0.63, 0.012], { rot: [Math.PI / 2, 0, 0], radialSeg: 8, tubularSeg: 28 });
  k.pipe([[-0.16, 0.596, 0.075], [-0.125, 0.598, 0.112], [-0.085, 0.6, 0.1]], 0.019, hose, { segments: 10, radialSegments: 9 });
  k.cyl(0.025, 0.025, 0.052, mats.brass, [-0.062, 0.6, 0.1], { rot: [0, 0, Math.PI / 2], segments: 16 });
  k.cyl(0.017, 0.017, 0.014, mats.plasticOrange, [-0.03, 0.6, 0.1], { rot: [0, 0, Math.PI / 2], segments: 12 });
  const glove = (x, z, yaw, y) => k.at([x, y, z], yaw, () => {
    k.rbox(0.1, 0.024, 0.085, 0.011, cloth, [-0.005, 0.014, 0]);
    k.rbox(0.06, 0.026, 0.082, 0.011, mats.plasticOrange, [-0.086, 0.015, 0]);
    [-0.031, -0.011, 0.009, 0.029].forEach((fz, i) => {
      const len = i === 2 ? 0.05 : 0.042;
      k.capsule(0.0105, len, cloth, [0.062 + (i === 1 || i === 2 ? 0.006 : 0), 0.013, fz], { rot: [0, 0, Math.PI / 2], radialSeg: 10, capSeg: 4 });
    });
    k.capsule(0.0115, 0.032, cloth, [0.012, 0.014, -0.056], { rot: [0, 0.55, -Math.PI / 2], radialSeg: 10, capSeg: 4 });
  });
  glove(0.075, -0.01, 0.28, 0.56);
  glove(0.15, 0.06, -0.45, 0.566);
  k.at([0.26, 0.56, 0.155], -0.3, () => {
    k.rbox(0.16, 0.03, 0.115, 0.012, cloth, [0, 0.016, 0]);
    k.box(0.162, 0.031, 0.024, mats.plasticTeal, [0, 0.016, 0.026]);
    k.box(0.162, 0.031, 0.006, mats.plasticOrange, [0, 0.016, -0.026]);
  });
  k.cyl(0.018, 0.018, 0.08, mats.glass, [0.36, 0.604, -0.12], { segments: 14 });
  k.cyl(0.013, 0.013, 0.05, mats.liquidAmber, [0.36, 0.59, -0.12], { segments: 12 });
  k.cyl(0.015, 0.015, 0.028, mats.plasticDark, [0.36, 0.656, -0.12], { segments: 12 });

  // --- BOTTOM SHELF (y = 0.26): perlite bag, soil bag, nutrient canister ---
  k.rbox(0.34, 0.215, 0.23, 0.06, mats.paper, [-0.18, 0.368, -0.01], { rot: [0, 0.06, 0.03], segments: 5 });
  k.rbox(0.32, 0.035, 0.062, 0.014, mats.paper, [-0.18, 0.487, -0.01], { rot: [0, 0.06, 0.03] });
  k.box(0.055, 0.038, 0.066, mats.plasticOrange, [-0.18, 0.487, -0.01], { rot: [0, 0.06, 0.03] });
  k.rbox(0.2, 0.15, 0.13, 0.04, mats.cardBoard, [0.02, 0.34, 0.02], { rot: [0, -0.4, 0.1] });
  k.box(0.204, 0.042, 0.134, mats.paper, [0.02, 0.345, 0.02], { rot: [0, -0.4, 0.1] });
  k.rbox(0.155, 0.19, 0.12, 0.03, mats.plasticTeal, [0.28, 0.355, 0.01], { rot: [0, -0.12, 0] });
  k.rbox(0.11, 0.045, 0.09, 0.02, mats.plasticTeal, [0.295, 0.462, 0.01], { rot: [0, -0.12, 0] });
  k.cyl(0.027, 0.027, 0.032, mats.plasticOrange, [0.306, 0.495, 0.01], { rot: [0, 0, -0.12], segments: 18 });
  k.pipe([[0.215, 0.455, 0.01], [0.198, 0.495, 0.01], [0.228, 0.51, 0.01], [0.262, 0.478, 0.01]], 0.013, mats.plasticTeal, { segments: 14, radialSegments: 8 });
  k.box(0.07, 0.02, 0.072, mats.plasticOrange, [0.272, 0.454, 0.01], { rot: [0, -0.12, 0] });

  k.flush(group);
  for (const p of packets) addPlate(group, p.tex, 0.054, 0.097, [p.x, 0.955, p.z + 0.0072], [0, 0, 0], { glow: 0.035, roughness: 0.62 });
  addDecal(group, { w: 1024, h: 116, title: 'ИНСТРУМЕНТ · ИНВ. 04-17', accent: '#ff7a3a', bg: '#f1eadb', fg: '#17302f', titleSize: 50, align: 'center' }, 0.30, 0.034, { pos: [0, 0.872, 0.2718], glow: 0.03 });
  addDecal(group, { w: 420, h: 300, title: 'ПЕРЛИТ', sub: 'СУБСТРАТ · 5 Л', footnote: 'АГРОПЕРЛИТ · ARES-04', accent: '#ff7a3a', bg: '#f1eadb', fg: '#1b2f2c', muted: '#57625e', titleSize: 72, align: 'center' }, 0.235, 0.115, { pos: [-0.176, 0.378, 0.111], rot: [0.02, 0.06, 0], glow: 0.03 });
  G.contactShadow(group, 1.04, 0.7, [0.02, 0, 0.0], 0.46);
  return group;
}

// ---------------------------------------------------------------------------
// Folding three-step stepladder — aluminium, orange nosing, hinge knobs.
// Local: climber faces -z (towards the rack). Placed at (-7.12, 0, 0.86).
// ---------------------------------------------------------------------------
export function buildLadder(mats) {
  const group = new THREE.Group();
  group.name = 'prop-step-ladder';
  group.position.set(-7.12, 0, 0.86);
  group.rotation.y = 0.22;
  const k = createKit(mats, 'ladder');
  // front (climbing) rails: bottom z=-0.27 -> hinge z=0.0
  for (const sx of [-1, 1]) {
    k.rbox(0.042, 0.873, 0.024, 0.008, mats.metalLight, [sx * 0.2, 0.445, -0.135], { rot: [0.3147, 0, 0] });
    k.rbox(0.052, 0.045, 0.07, 0.012, mats.plasticOrange, [sx * 0.2, 0.036, -0.288], { rot: [0.3147, 0, 0] });
    // rear support rails
    k.rbox(0.036, 0.873, 0.022, 0.007, mats.metalLight, [sx * 0.21, 0.445, 0.155], { rot: [-0.3147, 0, 0] });
    k.rbox(0.048, 0.045, 0.065, 0.012, mats.plasticOrange, [sx * 0.21, 0.036, 0.308], { rot: [-0.3147, 0, 0] });
    // hinge plates + orange knobs
    k.rbox(0.014, 0.1, 0.085, 0.022, mats.metalDark, [sx * 0.224, 0.845, 0.01]);
    k.cyl(0.022, 0.022, 0.022, mats.plasticOrange, [sx * 0.236, 0.845, 0.01], { rot: [0, 0, Math.PI / 2], segments: 16 });
    k.cyl(0.01, 0.01, 0.03, mats.metalLight, [sx * 0.238, 0.845, 0.01], { rot: [0, 0, Math.PI / 2], segments: 10 });
    // rivets along front rail
    for (const yy of [0.12, 0.38, 0.6]) {
      const zz = -0.27 + 0.314 * yy;
      k.cyl(0.008, 0.008, 0.014, mats.metalDark, [sx * 0.222, yy, zz], { rot: [0, 0, Math.PI / 2], segments: 8 });
    }
  }
  // top platform
  k.rbox(0.49, 0.036, 0.18, 0.014, mats.metalDark, [0, 0.874, 0.01]);
  k.rbox(0.42, 0.012, 0.11, 0.006, mats.plasticOrange, [0, 0.897, 0.012]);
  k.box(0.49, 0.02, 0.022, mats.metalLight, [0, 0.856, -0.078]);
  // treads
  for (const y of [0.27, 0.49, 0.7]) {
    const zl = -0.27 + 0.314 * y;
    k.rbox(0.42, 0.026, 0.11, 0.008, mats.metalDark, [0, y, zl + 0.043]);
    k.box(0.43, 0.03, 0.018, mats.plasticOrange, [0, y + 0.002, zl - 0.012]);
    for (let r = 0; r < 4; r += 1) k.box(0.4, 0.009, 0.009, mats.metalLight, [0, y + 0.017, zl + 0.022 + r * 0.022]);
  }
  // rear stretchers + folding spreaders
  k.box(0.45, 0.026, 0.02, mats.metalLight, [0, 0.36, 0.177]);
  k.box(0.45, 0.024, 0.02, mats.metalLight, [0, 0.62, 0.095]);
  for (const sx of [-1, 1]) {
    k.box(0.014, 0.022, 0.31, mats.metalDark, [sx * 0.216, 0.445, 0.002], { rot: [-0.177, 0, 0] });
    k.sphere(0.018, mats.plasticOrange, [sx * 0.228, 0.472, 0.145]);
    k.sphere(0.015, mats.plasticOrange, [sx * 0.228, 0.42, -0.138]);
    k.box(0.03, 0.03, 0.03, mats.metalDark, [sx * 0.208, 0.55, 0.122]);
  }
  // rubber feet pads
  for (const sx of [-1, 1]) {
    k.box(0.05, 0.012, 0.05, mats.rubber, [sx * 0.2, 0.006, -0.288], { rot: [0, 0.3, 0] });
    k.box(0.05, 0.012, 0.05, mats.rubber, [sx * 0.21, 0.006, 0.308], { rot: [0, -0.3, 0] });
  }
  k.flush(group);
  addDecal(group, { w: 720, h: 150, title: 'AL · 3 СТУПЕНИ · 150 КГ', accent: '#ff7a3a', bg: '#f1eadb', fg: '#1c2a28', titleSize: 50, align: 'center' }, 0.22, 0.042, { pos: [0, 0.875, 0.0985], glow: 0.03 });
  G.contactShadow(group, 0.66, 0.8, [0, 0, 0.01], 0.38);
  return group;
}

// ---------------------------------------------------------------------------
// 20 L graduated mixing bucket with lid and wire bail. Placed at (-4.52, 0, 4.78).
// ---------------------------------------------------------------------------
export function buildMixingBucket(mats) {
  const group = new THREE.Group();
  group.name = 'prop-mixing-bucket';
  group.position.set(-4.52, 0, 4.78);
  group.rotation.y = -0.3;
  const k = createKit(mats, 'bucket');
  k.cyl(0.168, 0.16, 0.024, mats.plasticDark, [0, 0.012, 0], { segments: 28 });
  k.cyl(0.205, 0.165, 0.33, mats.plasticWhite, [0, 0.177, 0], { segments: 28 });
  k.torus(0.184, 0.007, mats.plasticWhite, [0, 0.13, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 8, tubularSeg: 30 });
  k.torus(0.199, 0.008, mats.plasticWhite, [0, 0.292, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 8, tubularSeg: 30 });
  k.cyl(0.214, 0.208, 0.03, mats.plasticOrange, [0, 0.348, 0], { segments: 28 });
  k.torus(0.214, 0.01, mats.metalLight, [0, 0.363, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 8, tubularSeg: 30 });
  // lid with ribs and knob
  k.cyl(0.204, 0.214, 0.03, mats.plasticOrange, [0, 0.381, 0], { segments: 28 });
  k.cyl(0.12, 0.145, 0.022, mats.plasticOrange, [0, 0.405, 0], { segments: 24 });
  k.cyl(0.036, 0.046, 0.03, mats.plasticDark, [0, 0.428, 0], { segments: 16 });
  k.torus(0.04, 0.008, mats.metalLight, [0, 0.43, 0], { rot: [Math.PI / 2, 0, 0], radialSeg: 8, tubularSeg: 18 });
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3 + 0.3;
    k.box(0.018, 0.011, 0.07, mats.plasticOrange, [Math.sin(a) * 0.17, 0.401, Math.cos(a) * 0.17], { rot: [0, a, 0] });
  }
  // wire bail hanging at the front
  for (const sx of [-1, 1]) {
    k.cyl(0.02, 0.02, 0.022, mats.metalLight, [sx * 0.207, 0.342, 0], { rot: [0, 0, Math.PI / 2], segments: 10 });
    k.pipe([[sx * 0.214, 0.34, 0.0], [sx * 0.232, 0.255, 0.07], [sx * 0.212, 0.155, 0.075]], 0.008, mats.metalLight, { segments: 14, radialSegments: 7 });
  }
  k.cyl(0.014, 0.014, 0.3, mats.rubber, [0, 0.155, 0.075], { rot: [0, 0, Math.PI / 2], segments: 12 });
  k.flush(group);
  addPlate(group, makeMeasureStrip(), 0.066, 0.19, [-0.104, 0.212, 0.161], [0.12, -0.58, 0], { transparent: true, alphaTest: 0.3, depthWrite: false, glow: 0.02 });
  addDecal(group, { w: 640, h: 330, title: 'РАСТВОР · 20 Л', sub: 'МЕРНЫЙ БАК · A+B', footnote: 'ARES-04 · H2O', accent: '#ff7a3a', bg: '#f1eadb', fg: '#1b2f2c', muted: '#57625e', titleSize: 52, align: 'center' }, 0.155, 0.08, { pos: [0.04, 0.252, 0.193], rot: [0.12, 0.2, 0], glow: 0.03 });
  G.contactShadow(group, 0.64, 0.64, [0, 0, 0], 0.4);
  return group;
}

// ---------------------------------------------------------------------------
// Long-spout orange watering can. Placed at (-5.6, 0, 4.95), spout towards the raft.
// ---------------------------------------------------------------------------
export function buildWateringCan(mats) {
  const group = new THREE.Group();
  group.name = 'prop-watering-can';
  group.position.set(-5.59, 0, 4.92);
  group.rotation.y = 0.35;
  const k = createKit(mats, 'can');
  k.cyl(0.105, 0.108, 0.024, mats.plasticDark, [0, 0.012, 0], { segments: 26 });
  k.cyl(0.098, 0.112, 0.24, mats.plasticOrange, [0, 0.14, 0], { segments: 26 });
  k.cyl(0.086, 0.094, 0.012, mats.plasticOrange, [0, 0.258, 0], { segments: 26 });
  k.cyl(0.101, 0.101, 0.014, mats.plasticDark, [0, 0.268, 0], { segments: 26 });
  k.cyl(0.108, 0.113, 0.048, mats.plasticCream, [0, 0.155, 0], { segments: 26 });
  k.cyl(0.114, 0.114, 0.007, mats.brass, [0, 0.181, 0], { segments: 26 });
  k.cyl(0.114, 0.114, 0.007, mats.brass, [0, 0.129, 0], { segments: 26 });
  // long spout + brass rose
  k.pipe([[0.085, 0.085, 0], [0.185, 0.098, 0], [0.295, 0.168, 0], [0.395, 0.252, 0]], 0.022, mats.plasticOrange, { segments: 22, radialSegments: 10 });
  k.cyl(0.042, 0.042, 0.02, mats.brass, [0.408, 0.262, 0], { rot: [0, 0, -0.75], segments: 18 });
  k.cyl(0.064, 0.03, 0.06, mats.brass, [0.462, 0.306, 0], { rot: [0, 0, -0.75], segments: 22 });
  k.cyl(0.06, 0.06, 0.008, mats.plasticDark, [0.479, 0.322, 0], { rot: [0, 0, -0.75], segments: 22 });
  const ax0 = 0.485, ay0 = 0.331;
  for (const [u, v] of [[0, 0], [0.024, 0], [-0.024, 0], [0, 0.024], [0, -0.024], [0.018, 0.018], [-0.018, 0.018], [0.018, -0.018], [-0.018, -0.018]]) {
    k.sphere(0.0045, mats.plasticDark, [ax0 - 0.7317 * v, ay0 + 0.6816 * v, u], { widthSeg: 6, heightSeg: 5 });
  }
  // top carry handle
  k.pipe([[-0.07, 0.268, 0], [-0.088, 0.34, 0], [-0.055, 0.392, 0], [0.02, 0.398, 0], [0.062, 0.36, 0], [0.07, 0.272, 0]], 0.015, mats.metalLight, { segments: 24, radialSegments: 9 });
  k.capsule(0.019, 0.07, mats.rubber, [-0.005, 0.395, 0], { rot: [0, 0, Math.PI / 2], radialSeg: 10, capSeg: 4 });
  // rear loop handle
  k.pipe([[-0.07, 0.24, 0], [-0.165, 0.255, 0], [-0.205, 0.19, 0], [-0.16, 0.115, 0], [-0.095, 0.1, 0]], 0.016, mats.plasticOrange, { segments: 20, radialSegments: 9 });
  k.capsule(0.018, 0.07, mats.rubber, [-0.195, 0.19, 0], { rot: [0, 0, 0.18], radialSeg: 10, capSeg: 4 });
  k.flush(group);
  addDecal(group, { w: 640, h: 205, title: 'H2O · 1.5 Л', accent: '#2c7f86', bg: '#f1eadb', fg: '#17302f', titleSize: 64, align: 'center', style: 'sticker' }, 0.104, 0.0335, { pos: [0, 0.155, 0.115], glow: 0.03 });
  G.contactShadow(group, 0.52, 0.58, [-0.05, 0, 0.0], 0.4);
  return group;
}

// ---------------------------------------------------------------------------
// Window-sill console under the back-left window: shelf, meteo radio, Mars model,
// sample jars, books, sprout tray, mug, seeds + floor crate and terracotta pots.
// ---------------------------------------------------------------------------
function drawMeteo(canvas, temp, rh, co2) {
  const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  ctx.fillStyle = '#04170f'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(99,255,150,0.08)'; ctx.fillRect(0, 0, w, 34);
  for (let y = 0; y < h; y += 4) { ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(0, y, w, 1); }
  TX.label(ctx, 'SOL 47 · ' + temp.toFixed(1) + '°C', 16, 42, { size: 30, weight: 800, color: '#9dffb8' });
  TX.label(ctx, 'RH ' + Math.round(rh) + '%  CO₂ ' + Math.round(co2), 16, 86, { size: 22, weight: 700, color: '#63ff96' });
  for (let i = 0; i < 4; i += 1) { ctx.fillStyle = '#63ff96'; ctx.fillRect(w - 42 + i * 8, 88 - i * 6, 5, 8 + i * 6); }
  TX.label(ctx, 'ARES-04 · LINK', w - 16, 22, { size: 14, weight: 600, color: 'rgba(157,255,184,0.65)', align: 'right', spacing: 1.2 });
}

function makeMarsTexture() {
  return TX.makeTexture(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#d88660'); g.addColorStop(0.22, '#c8653f'); g.addColorStop(0.55, '#b34e30'); g.addColorStop(0.82, '#9c3f28'); g.addColorStop(1, '#c47352');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const rng = TX.mulberry32(2087);
    for (let i = 0; i < 26; i += 1) {
      const x = rng() * w, y = 36 + rng() * (h - 72), rx = 14 + rng() * 54, ry = 8 + rng() * 26;
      const grd = ctx.createRadialGradient(x, y, 2, x, y, rx);
      grd.addColorStop(0, 'rgba(92,40,26,0.62)'); grd.addColorStop(0.65, 'rgba(104,48,30,0.34)'); grd.addColorStop(1, 'rgba(104,48,30,0)');
      ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y);
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(x, y, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    for (let i = 0; i < 22; i += 1) {
      const x = rng() * w, y = 40 + rng() * (h - 80), r = 10 + rng() * 34;
      const grd = ctx.createRadialGradient(x, y, 1, x, y, r);
      grd.addColorStop(0, 'rgba(238,164,112,0.34)'); grd.addColorStop(1, 'rgba(238,164,112,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(72,28,20,0.6)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(176, 150); ctx.quadraticCurveTo(232, 162, 302, 150); ctx.stroke();
    ctx.strokeStyle = 'rgba(72,28,20,0.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(196, 160); ctx.quadraticCurveTo(246, 170, 286, 162); ctx.stroke();
    for (const [cy, sy] of [[0, 1.1], [h, 0.82]]) {
      const grd = ctx.createRadialGradient(w / 2, cy, 4, w / 2, cy, 140);
      grd.addColorStop(0, 'rgba(255,246,236,0.95)'); grd.addColorStop(0.55, 'rgba(255,238,222,0.7)'); grd.addColorStop(1, 'rgba(255,238,222,0)');
      ctx.save(); ctx.translate(w / 2, cy); ctx.scale(1, sy * 0.42); ctx.translate(-w / 2, -cy);
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(w / 2, cy, 140, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    for (let i = 0; i < 70; i += 1) {
      const x = rng() * w, y = 30 + rng() * (h - 60), r = 1 + rng() * 4;
      ctx.fillStyle = 'rgba(70,28,18,0.35)'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,210,170,0.22)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.55, 0, Math.PI * 2); ctx.fill();
    }
  });
}

export function buildWindowsill(mats) {
  const group = new THREE.Group();
  group.name = 'windowsill-console';
  const leafGreen = new THREE.MeshStandardMaterial({ color: 0x62b86c, roughness: 0.62, metalness: 0 });
  const terra = new THREE.MeshStandardMaterial({ color: 0xb56a48, roughness: 0.86, metalness: 0.02 });
  const marsMat = new THREE.MeshStandardMaterial({ map: makeMarsTexture(), roughness: 0.86, metalness: 0.03 });
  const k = createKit({ ...mats, leafGreen, terra, marsMat }, 'sill');
  const SY = 1.10;

  // ===== shelf board, trim, brackets =====
  k.rbox(3.42, 0.05, 0.38, 0.014, mats.cork, [-4.15, SY - 0.025, -4.8]);
  k.box(3.42, 0.022, 0.018, mats.metalDark, [-4.15, SY - 0.012, -4.611]);
  k.box(3.32, 0.007, 0.008, mats.plasticOrange, [-4.15, SY - 0.036, -4.606]);
  k.box(3.38, 0.06, 0.016, mats.metalDark, [-4.15, SY - 0.055, -4.981]);
  for (const x of [-5.62, -4.55, -3.5, -2.66]) {
    k.box(0.045, 0.24, 0.016, mats.metalDark, [x, 0.945, -4.982]);
    k.box(0.03, 0.36, 0.02, mats.metalDark, [x, 0.97, -4.835], { rot: [0.985, 0, 0] });
    k.cyl(0.01, 0.01, 0.012, mats.metalLight, [x, 1.04, -4.972], { rot: [Math.PI / 2, 0, 0], segments: 8 });
    k.cyl(0.01, 0.01, 0.012, mats.metalLight, [x, 0.855, -4.972], { rot: [Math.PI / 2, 0, 0], segments: 8 });
  }

  // ===== 1. AERO-METEO radio station (x -5.64..-5.20) =====
  k.rbox(0.44, 0.29, 0.2, 0.035, mats.plasticWhite, [-5.42, SY + 0.145, -4.81], { segments: 5 });
  k.rbox(0.4, 0.2, 0.018, 0.022, mats.plasticTeal, [-5.42, SY + 0.14, -4.705]);
  k.rbox(0.135, 0.17, 0.014, 0.012, mats.plasticDark, [-5.555, SY + 0.14, -4.696]);
  for (let i = 0; i < 6; i += 1) k.box(0.122, 0.008, 0.012, mats.metalCream, [-5.555, SY + 0.078 + i * 0.025, -4.689]);
  k.rbox(0.2, 0.095, 0.014, 0.012, mats.plasticDark, [-5.33, SY + 0.205, -4.696]);
  for (const [kx, kr] of [[-5.365, 0.021], [-5.255, 0.017]]) {
    k.cyl(kr, kr, 0.024, mats.brass, [kx, SY + 0.095, -4.686], { rot: [Math.PI / 2, 0, 0], segments: 18 });
    k.box(0.005, kr * 0.9, 0.006, mats.plasticOrange, [kx, SY + 0.095 + kr * 0.42, -4.672]);
  }
  k.sphere(0.008, mats.plasticOrange, [-5.42, SY + 0.218, -4.694]);
  // carry handle + top dial + antenna
  k.pipe([[-5.55, SY + 0.285, -4.81], [-5.55, SY + 0.33, -4.81], [-5.29, SY + 0.33, -4.81], [-5.29, SY + 0.285, -4.81]], 0.013, mats.metalLight, { segments: 18, radialSegments: 8 });
  k.capsule(0.017, 0.15, mats.rubber, [-5.42, SY + 0.33, -4.81], { rot: [0, 0, Math.PI / 2], radialSeg: 10, capSeg: 4 });
  k.cyl(0.024, 0.024, 0.024, mats.brass, [-5.285, SY + 0.298, -4.83], { segments: 16 });
  k.box(0.005, 0.022, 0.008, mats.plasticOrange, [-5.285, SY + 0.305, -4.822]);
  k.cyl(0.016, 0.021, 0.045, mats.brass, [-5.575, SY + 0.312, -4.87], { segments: 12 });
  k.pipe([[-5.575, SY + 0.33, -4.87], [-5.585, SY + 0.42, -4.878], [-5.61, SY + 0.55, -4.89], [-5.63, SY + 0.635, -4.9]], 0.006, mats.metalLight, { segments: 16, radialSegments: 7 });
  k.sphere(0.012, mats.plasticOrange, [-5.63, SY + 0.635, -4.9]);
  addDecal(group, { w: 1024, h: 96, title: 'AERO-METEO · МЕТЕОСТАНЦИЯ', accent: '#ff7a3a', bg: '#f1eadb', fg: '#17302f', titleSize: 44, align: 'center' }, 0.34, 0.032, { pos: [-5.42, SY + 0.267, -4.7075], glow: 0.03 });

  // ===== 2. Mars globe on a brass stand (x -4.98) =====
  k.cyl(0.052, 0.066, 0.03, mats.metalDark, [-4.98, SY + 0.015, -4.8], { segments: 24 });
  k.torus(0.054, 0.006, mats.brass, [-4.98, SY + 0.03, -4.8], { rot: [Math.PI / 2, 0, 0], radialSeg: 6, tubularSeg: 24 });
  k.cyl(0.008, 0.011, 0.085, mats.brass, [-4.98, SY + 0.07, -4.8], { segments: 12 });
  k.sphere(0.07, marsMat, [-4.98, SY + 0.185, -4.8], { widthSeg: 30, heightSeg: 20, rot: [0.32, 0.6, 0.25] });
  k.torus(0.09, 0.004, mats.brass, [-4.98, SY + 0.185, -4.8], { rot: [0.45, 0.3, 0.55], radialSeg: 6, tubularSeg: 32 });
  addDecal(group, { w: 512, h: 140, title: 'MARS · ARES-04', accent: '#ff7a3a', bg: '#f1eadb', fg: '#17302f', titleSize: 46, align: 'center' }, 0.1, 0.028, { pos: [-4.98, SY + 0.016, -4.7325], glow: 0.02 });

  // ===== 3. sample jars + a test tube lying in front =====
  k.cyl(0.042, 0.04, 0.13, mats.glass, [-4.7, SY + 0.065, -4.82], { segments: 20 });
  k.cyl(0.034, 0.033, 0.085, mats.liquidAmber, [-4.7, SY + 0.048, -4.82], { segments: 18 });
  for (const [dx, dz, dy] of [[0.012, 0.008, 0.09], [-0.01, -0.006, 0.094], [0.004, -0.012, 0.1], [-0.014, 0.012, 0.088]]) k.sphere(0.008, mats.cork, [-4.7 + dx, SY + dy, -4.82 + dz], { widthSeg: 7, heightSeg: 5 });
  k.cyl(0.045, 0.045, 0.018, mats.brass, [-4.7, SY + 0.139, -4.82], { segments: 20 });
  k.sphere(0.011, mats.brass, [-4.7, SY + 0.155, -4.82]);
  k.cyl(0.038, 0.036, 0.105, mats.glass, [-4.595, SY + 0.0525, -4.785], { segments: 20 });
  k.cyl(0.031, 0.03, 0.07, mats.liquidTeal, [-4.595, SY + 0.04, -4.785], { segments: 18 });
  k.cyl(0.04, 0.04, 0.016, mats.plasticOrange, [-4.595, SY + 0.113, -4.785], { segments: 20 });
  k.cyl(0.04, 0.038, 0.15, mats.glass, [-4.5, SY + 0.075, -4.84], { segments: 20 });
  k.cyl(0.032, 0.031, 0.105, mats.liquidBlue, [-4.5, SY + 0.06, -4.84], { segments: 18 });
  k.cyl(0.034, 0.034, 0.022, mats.cork, [-4.5, SY + 0.16, -4.84], { segments: 18 });
  k.cyl(0.035, 0.033, 0.09, mats.glass, [-4.41, SY + 0.045, -4.79], { segments: 20 });
  for (const [dx, dz, dy] of [[0.012, 0.008, 0.016], [-0.012, 0.006, 0.018], [0.002, -0.012, 0.02], [-0.008, -0.01, 0.022], [0.014, -0.008, 0.024]]) k.sphere(0.008, mats.cork, [-4.41 + dx, SY + dy, -4.79 + dz], { widthSeg: 7, heightSeg: 5 });
  k.cyl(0.036, 0.036, 0.02, mats.cork, [-4.41, SY + 0.1, -4.79], { segments: 18 });
  k.cyl(0.014, 0.014, 0.13, mats.glass, [-4.62, SY + 0.016, -4.69], { rot: [Math.PI / 2, 0, 0.5], segments: 14 });
  k.cyl(0.011, 0.011, 0.06, mats.liquidTeal, [-4.604, SY + 0.016, -4.696], { rot: [Math.PI / 2, 0, 0.5], segments: 12 });
  k.cyl(0.013, 0.013, 0.018, mats.cork, [-4.688, SY + 0.016, -4.685], { rot: [Math.PI / 2, 0, 0.5], segments: 12 });

  // ===== 4. stack of three books with spine titles + pencil =====
  const book = (cx, cy, cz, bw, bd, cover, yaw) => k.at([cx, cy, cz], [0, yaw, 0], () => {
    k.box(bw - 0.012, 0.03, bd - 0.016, mats.paper, [0, 0, 0]);
    k.rbox(bw, 0.009, bd, 0.003, cover, [0, 0.0185, 0]);
    k.rbox(bw, 0.009, bd, 0.003, cover, [0, -0.0185, 0]);
    k.box(bw, 0.046, 0.014, cover, [0, 0, bd / 2 - 0.007]);
  });
  book(-3.88, SY + 0.024, -4.79, 0.3, 0.21, mats.plasticTeal, 0.05);
  book(-3.85, SY + 0.07, -4.8, 0.27, 0.195, mats.plasticOrange, -0.09);
  book(-3.89, SY + 0.113, -4.78, 0.24, 0.175, mats.metalDark, 0.12);
  k.pipe([[-3.98, SY + 0.14, -4.8], [-3.9, SY + 0.14, -4.786], [-3.8, SY + 0.14, -4.77]], 0.006, mats.plasticOrange, { segments: 8, radialSegments: 7 });
  k.cone(0.006, 0.02, mats.metalCream, [-3.792, SY + 0.14, -4.7685], { rot: [0, 0.167, -Math.PI / 2], segments: 8 });

  // ===== 5. sprout specimen tray + loupe (x -3.38) =====
  k.rbox(0.32, 0.03, 0.2, 0.012, mats.metalCream, [-3.38, SY + 0.015, -4.8]);
  k.box(0.29, 0.012, 0.17, mats.plasticTeal, [-3.38, SY + 0.028, -4.8]);
  const dish = (cx, cz, r, agarMat, sprouts) => {
    k.cyl(r, r, 0.018, mats.glass, [cx, SY + 0.043, cz], { segments: 20 });
    k.cyl(r - 0.005, r - 0.005, 0.007, agarMat, [cx, SY + 0.037, cz], { segments: 18 });
    for (const [dx, dz, hh, la] of sprouts) {
      k.pipe([[cx + dx, SY + 0.04, cz + dz], [cx + dx * 1.2, SY + 0.04 + hh * 0.6, cz + dz * 1.2], [cx + dx * 1.4, SY + 0.04 + hh, cz + dz * 1.4]], 0.004, leafGreen, { segments: 8, radialSegments: 6 });
      k.sphere(0.016, leafGreen, [cx + dx * 1.4 - 0.012, SY + 0.045 + hh, cz + dz * 1.4], { scale: [1, 0.3, 0.6], rot: [0, la, 0.35], widthSeg: 9, heightSeg: 5 });
      k.sphere(0.016, leafGreen, [cx + dx * 1.4 + 0.012, SY + 0.045 + hh, cz + dz * 1.4], { scale: [1, 0.3, 0.6], rot: [0, la, -0.35], widthSeg: 9, heightSeg: 5 });
    }
  };
  dish(-3.455, -4.835, 0.043, mats.liquidAmber, [[0.0, 0.0, 0.06, 0.4], [0.016, 0.012, 0.04, 1.3]]);
  dish(-3.36, -4.78, 0.04, mats.liquidTeal, [[-0.008, 0.006, 0.05, 0.9], [0.012, -0.008, 0.065, 2.0]]);
  dish(-3.3, -4.848, 0.034, mats.liquidAmber, []);
  k.torus(0.026, 0.006, mats.brass, [-3.275, SY + 0.036, -4.7], { rot: [Math.PI / 2 - 0.16, 0, 0.35], radialSeg: 8, tubularSeg: 22 });
  k.cyl(0.021, 0.021, 0.006, mats.glass, [-3.275, SY + 0.031, -4.7], { rot: [Math.PI / 2 - 0.16, 0, 0.35], segments: 18 });
  k.pipe([[-3.297, SY + 0.03, -4.686], [-3.24, SY + 0.032, -4.668], [-3.185, SY + 0.034, -4.652]], 0.008, mats.cork, { segments: 10, radialSegments: 8 });

  // ===== 6. ceramic mug with wooden ties and a pencil (x -2.94) =====
  k.cyl(0.044, 0.039, 0.105, mats.plasticWhite, [-2.94, SY + 0.0525, -4.8], { segments: 22 });
  k.cyl(0.0455, 0.044, 0.028, mats.plasticTeal, [-2.94, SY + 0.035, -4.8], { segments: 22 });
  k.cyl(0.038, 0.038, 0.008, mats.plasticDark, [-2.94, SY + 0.101, -4.8], { segments: 20 });
  k.pipe([[-2.896, SY + 0.085, -4.8], [-2.86, SY + 0.07, -4.8], [-2.86, SY + 0.035, -4.8], [-2.896, SY + 0.02, -4.8]], 0.009, mats.plasticWhite, { segments: 14, radialSegments: 8 });
  k.cyl(0.004, 0.004, 0.25, mats.cork, [-2.957, SY + 0.2, -4.79], { rot: [0.1, 0, 0.13], segments: 6 });
  k.cyl(0.004, 0.004, 0.22, mats.cork, [-2.925, SY + 0.185, -4.815], { rot: [-0.1, 0, -0.08], segments: 6 });
  k.cyl(0.005, 0.005, 0.24, mats.plasticOrange, [-2.94, SY + 0.2, -4.772], { rot: [-0.14, 0, 0.04], segments: 7 });
  k.cone(0.006, 0.024, mats.metalCream, [-2.946, SY + 0.332, -4.753], { rot: [-0.14, 0, 0.04], segments: 8 });
  k.cyl(0.0035, 0.0035, 0.2, mats.metalLight, [-2.932, SY + 0.18, -4.79], { rot: [0.06, 0, -0.2], segments: 6 });

  // ===== 7. seed envelopes + round seed tin (x -2.7 .. -2.49) =====
  k.rbox(0.112, 0.012, 0.155, 0.003, mats.paper, [-2.7, SY + 0.007, -4.79], { rot: [0, 0.18, 0] });
  k.rbox(0.112, 0.012, 0.155, 0.003, mats.cardBoard, [-2.635, SY + 0.02, -4.785], { rot: [0, -0.24, 0] });
  k.cyl(0.036, 0.036, 0.085, mats.plasticTeal, [-2.52, SY + 0.0425, -4.85], { segments: 20 });
  k.cyl(0.038, 0.038, 0.016, mats.brass, [-2.52, SY + 0.092, -4.85], { segments: 20 });
  k.sphere(0.01, mats.brass, [-2.52, SY + 0.105, -4.85]);

  // ===== 8. floor under the sill: crate with rolled filters, terracotta pots + basil =====
  k.rbox(0.56, 0.28, 0.38, 0.025, mats.plasticTeal, [-4.86, 0.14, -4.74]);
  k.box(0.52, 0.012, 0.34, mats.plasticDark, [-4.86, 0.278, -4.74]);
  for (const [rx, ry, rz, len, mat] of [[-4.86, 0.328, -4.845, 0.46, 'paper'], [-4.86, 0.328, -4.705, 0.44, 'cardBoard'], [-4.86, 0.422, -4.775, 0.42, 'paper']]) {
    k.cyl(0.052, 0.052, len, mats[mat], [rx, ry, rz], { rot: [0, 0, Math.PI / 2], segments: 20 });
    k.cyl(0.024, 0.024, len + 0.012, mats.cardBoard, [rx, ry, rz], { rot: [0, 0, Math.PI / 2], segments: 14 });
    k.cyl(0.0535, 0.0535, 0.022, mats.plasticOrange, [rx + 0.1, ry, rz], { rot: [0, 0, Math.PI / 2], segments: 20 });
  }
  k.box(0.13, 0.036, 0.014, mats.plasticDark, [-4.86, 0.2, -4.545]);
  // terracotta pots
  k.cyl(0.125, 0.125, 0.012, terra, [-5.58, 0.006, -4.77], { segments: 26 });
  k.cyl(0.105, 0.075, 0.11, terra, [-5.58, 0.067, -4.77], { segments: 26 });
  k.cyl(0.116, 0.11, 0.03, terra, [-5.58, 0.117, -4.77], { segments: 26 });
  k.cyl(0.093, 0.093, 0.012, mats.plasticDark, [-5.58, 0.132, -4.77], { segments: 22 });
  k.pipe([[-5.58, 0.136, -4.77], [-5.575, 0.21, -4.765], [-5.568, 0.27, -4.77]], 0.005, leafGreen, { segments: 10, radialSegments: 6 });
  for (let i = 0; i < 9; i += 1) {
    const a = i * 2.1, rr = 0.028 + (i % 3) * 0.012, hh = 0.19 + (i % 4) * 0.032;
    k.sphere(0.034, leafGreen, [-5.575 + Math.cos(a) * rr, hh, -4.768 + Math.sin(a) * rr], { scale: [1, 0.28, 0.62], rot: [0.2 * Math.sin(a), a, 0.35 * Math.cos(a)], widthSeg: 10, heightSeg: 6 });
  }
  k.cyl(0.078, 0.055, 0.085, terra, [-5.8, 0.0425, -4.87], { segments: 22 });
  k.cyl(0.086, 0.082, 0.024, terra, [-5.8, 0.085, -4.87], { segments: 22 });
  k.cyl(0.07, 0.07, 0.008, mats.plasticDark, [-5.8, 0.083, -4.87], { segments: 18 });

  k.flush(group);

  // ===== paper, labels, live meteo screen =====
  addDecal(group, { w: 400, h: 520, title: 'БАЗИЛИК', sub: 'СЕМЕНА · 120', footnote: 'SOL 47 · АГРО', accent: '#59c27a', bg: '#f4eddf', fg: '#1b2f2c', muted: '#57625e', titleSize: 56, align: 'center' }, 0.098, 0.13, { pos: [-2.699, SY + 0.0138, -4.788], rot: [-Math.PI / 2, 0.18, 0], glow: 0.03 });
  addDecal(group, { w: 400, h: 520, title: 'МЯТА', sub: 'СЕМЕНА · 80', footnote: 'SOL 47 · АГРО', accent: '#ff7a3a', bg: '#f4eddf', fg: '#1b2f2c', muted: '#57625e', titleSize: 60, align: 'center' }, 0.098, 0.13, { pos: [-2.635, SY + 0.0268, -4.784], rot: [-Math.PI / 2, -0.24, 0], glow: 0.03 });
  addDecal(group, { w: 768, h: 160, title: 'ГИДРОПОНИКА МАРСА', accent: '#ff7a3a', bg: '#f1eadb', fg: '#17302f', titleSize: 46, align: 'center' }, 0.25, 0.035, { pos: [-3.8747, SY + 0.024, -4.6832], rot: [0, 0.05, 0], glow: 0.03 });
  addDecal(group, { w: 768, h: 160, title: 'СПРАВОЧНИК АГРОНОМА', accent: '#ffb45e', bg: '#163f45', fg: '#f4ede2', titleSize: 40, align: 'center' }, 0.23, 0.032, { pos: [-3.8589, SY + 0.07, -4.701], rot: [0, -0.09, 0], glow: 0.04 });
  addDecal(group, { w: 768, h: 150, title: 'ЖУРНАЛ СМЕНЫ · SOL 47', accent: '#2c7f86', bg: '#e9dfca', fg: '#1b2a28', titleSize: 38, align: 'center' }, 0.2, 0.028, { pos: [-3.8794, SY + 0.113, -4.6911], rot: [0, 0.12, 0], glow: 0.03 });
  addDecal(group, { w: 768, h: 200, title: 'РАСХОДНИКИ · ФИЛЬТРЫ', sub: 'СМЕННЫЙ ЗАПАС · SOL 47', accent: '#ffb45e', bg: '#f1eadb', fg: '#17302f', titleSize: 48, align: 'center' }, 0.28, 0.07, { pos: [-4.86, 0.13, -4.546], glow: 0.03 });

  const meteoCanvas = document.createElement('canvas');
  meteoCanvas.width = 384; meteoCanvas.height = 128;
  drawMeteo(meteoCanvas, 22.6, 68.4, 842);
  const metoTex = new THREE.CanvasTexture(meteoCanvas);
  metoTex.colorSpace = THREE.SRGBColorSpace; metoTex.anisotropy = 8;
  const meteoMat = new THREE.MeshStandardMaterial({ map: metoTex, emissive: 0xffffff, emissiveMap: metoTex, emissiveIntensity: 1.0, roughness: 0.35, metalness: 0.1 });
  G.add(group, new THREE.PlaneGeometry(0.185, 0.062), meteoMat, [-5.33, SY + 0.205, -4.6902], { cast: false, receive: false, renderOrder: 3, name: 'meteo-screen' });

  G.contactShadow(group, 0.54, 0.3, [-5.42, SY - 0.0095, -4.81], 0.34);
  G.contactShadow(group, 0.4, 0.3, [-3.86, SY - 0.0095, -4.79], 0.34);
  G.contactShadow(group, 0.74, 0.5, [-4.86, 0, -4.74], 0.42);
  G.contactShadow(group, 0.44, 0.44, [-5.58, 0, -4.77], 0.38);

  let since = 9, lastKey = '';
  function update(dt, time, state) {
    const d = Math.min(0.05, Math.max(0, dt || 0));
    since += d;
    if (since > 0.35) {
      since = 0;
      const env = state && state.env ? state.env : { temp: 22.6, humidity: 68.4, co2: 842 };
      const key = env.temp.toFixed(1) + '|' + Math.round(env.humidity) + '|' + Math.round(env.co2);
      if (key !== lastKey) { lastKey = key; drawMeteo(meteoCanvas, env.temp, env.humidity, env.co2); metoTex.needsUpdate = true; }
    }
    meteoMat.emissiveIntensity = 0.95 + 0.11 * Math.sin((time || 0) * 1.7) + ((state && state.mistBoost) ? 0.08 : 0);
  }
  return { group, update };
}