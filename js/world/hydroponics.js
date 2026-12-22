// MINIPLANT — hydroponic life-support: storage rack, DWC raft, NFT gutters, aeroponic tower,
// tomato trellis, agronomist console and the nutrient reservoir / pump station.
// Public API: createHydroponics(ctx) -> { group, update(dt, time, state), interactive, screens }.
// Geometry builders live in hydro-racks.js (growing beds) and hydro-systems.js (tower, trellis,
// console, reservoirs + pipe network). This file owns the shared kit, materials and ticking.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as G from '../core/geometry.js';
import { APP } from '../config.js';
import { formatClock } from '../state.js';
import { buildRack, buildRaft, buildGutters, buildTower } from './hydro-racks.js';
import { buildTrellis, buildConsole, buildReservoirs } from './hydro-systems.js';

const FALLBACK_STATE = {
  clock: 14 * 3600 + 32 * 60 + 8,
  lightMode: 'veg',
  pumpActive: false,
  env: { temp: 22.6, humidity: 68.4, co2: 842, ph: 6.12, ec: 1.82, water: 74.6, ppfd: 612, o2: 20.82 },
};

// Floor-level pipe junctions shared between the risers (hydro-racks.js) and the floor bus
// (hydro-systems.js). Coordinates are world-space [x, y, z] of the pipe centre line.
export const PIPE_ENDS = {
  rack: [-6.9, 0.058, -0.42],
  raft: [-3.5, 0.058, 0.88],
  tomato: [3.05, 0.058, -3.86],
  gutter: [7.92, 0.058, 3.3],
  tower: [7.92, 0.058, 0.12],
  return: [8.08, 0.058, 3.6],
};

// ---------------------------------------------------------------------------
// Local material palette (layered on top of ctx.materials)
// ---------------------------------------------------------------------------
function createLocalMaterials(M) {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const led = (key) => { const m = M[key].clone(); m.userData = {}; return m; };
  const liq = (key) => { const m = M[key].clone(); m.userData = {}; return m; };

  const L = {
    // food-grade plastics / moulded shells
    white: std({ color: 0xe4ddcf, roughness: 0.38, metalness: 0.02 }),
    tray: std({ color: 0xe6dfd1, roughness: 0.34, metalness: 0.02 }),
    cream: std({ color: 0xd4cab6, roughness: 0.48, metalness: 0.04 }),
    creamDeep: std({ color: 0xbfb5a1, roughness: 0.55, metalness: 0.06 }),
    // dark recesses, holes and wet channels
    socket: std({ color: 0x060a09, roughness: 0.88, metalness: 0.0 }),
    plug: std({ color: 0x1a271f, roughness: 0.92, metalness: 0.0 }),
    channel: std({ color: 0x0b1615, roughness: 0.3, metalness: 0.2 }),
    lidDark: std({ color: 0x182120, roughness: 0.5, metalness: 0.2 }),
    matte: std({ color: 0x111514, roughness: 0.66, metalness: 0.12 }),
    // instrument / desk metals
    graphite: std({ color: 0x222a29, roughness: 0.38, metalness: 0.52, map: M.tex.brushedDark }),
    graphiteMid: std({ color: 0x343d3c, roughness: 0.46, metalness: 0.46, map: M.tex.brushedDark }),
    keyDark: std({ color: 0x1c2323, roughness: 0.62, metalness: 0.08 }),
    keyCream: std({ color: 0xe9e2d3, roughness: 0.55, metalness: 0.03 }),
    // tubing
    tealPipe: std({ color: 0x2f98a0, roughness: 0.3, metalness: 0.28 }),
    tealDeep: std({ color: 0x1e5a60, roughness: 0.4, metalness: 0.32 }),
    darkPipe: std({ color: 0x25383a, roughness: 0.44, metalness: 0.38 }),
    wire: std({ color: 0x0c0f0e, roughness: 0.85, metalness: 0.0 }),
    paper: std({ color: 0xf1eadb, roughness: 0.86, metalness: 0.0, side: THREE.DoubleSide }),
    // animated liquids (clones so the pump can brighten them independently)
    liqAmber: liq('liquidAmber'),
    liqTeal: liq('liquidTeal'),
    liqBlue: liq('liquidBlue'),
    bubble: (() => { const m = M.bubble.clone(); m.userData = {}; return m; })(),
    // locally driven LEDs (clones; the shared ctx.materials.led* stay under lighting.js control)
    ledGreen: led('ledGreen'), ledAmber: led('ledAmber'), ledCyan: led('ledCyan'), ledMint: led('ledMint'),
    ledOrange: led('ledOrange'), ledRed: led('ledRed'), ledWhite: led('ledWhite'), ledBlue: led('ledBlue'),
    // flow pulses + floor chevrons
    pulse: new THREE.MeshBasicMaterial({ color: 0xc9fbff, toneMapped: false, transparent: true, opacity: 0.92, depthWrite: false }),
    arrow: std({ color: 0x3fb7b4, emissive: 0x1b7a78, emissiveIntensity: 0.55, roughness: 0.5, metalness: 0.1 }),
  };

  // Hazard tape clone with a per-material 1:1 repeat so short strips show full chevrons.
  L.hazard = M.hazard.clone();
  L.hazard.map = M.tex.hazard.clone();
  L.hazard.map.repeat.set(1, 1);
  L.hazard.map.needsUpdate = true;
  L.hazard.userData = {};
  return L;
}

// ---------------------------------------------------------------------------
// Kit: helpers shared by every builder (instanced details, decals, LEDs, arrows)
// ---------------------------------------------------------------------------
function createKit(ctx) {
  const M = ctx.materials;
  const L = createLocalMaterials(M);
  const TAU = Math.PI * 2;
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitRod = new THREE.CylinderGeometry(1, 1, 1, 12, 1);
  const boltGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.014, 6);
  const dotGeo = new THREE.SphereGeometry(0.012, 8, 6);
  const ledGeo = new THREE.SphereGeometry(0.012, 12, 8);

  // Instanced boxes: rows of [w, h, d, x, y, z, rx?, ry?, rz?].
  function bars(parent, mat, list, opts = {}) {
    const tr = list.map((b) => ({ pos: [b[3], b[4], b[5]], rot: [b[6] || 0, b[7] || 0, b[8] || 0], scale: [b[0], b[1], b[2]] }));
    return G.instanced(parent, unitBox, mat, tr, { cast: opts.cast ?? false, receive: opts.receive ?? false, name: opts.name || 'bars' });
  }
  // Instanced cylinders (axis Y before rotation): rows of [radius, height, x, y, z, rx?, ry?, rz?].
  function rods(parent, mat, list, opts = {}) {
    const tr = list.map((b) => ({ pos: [b[2], b[3], b[4]], rot: [b[5] || 0, b[6] || 0, b[7] || 0], scale: [b[0], b[1], b[0]] }));
    return G.instanced(parent, unitRod, mat, tr, { cast: opts.cast ?? false, receive: opts.receive ?? false, name: opts.name || 'rods' });
  }
  // Hex bolts: rows of [x, y, z, axis ('x'|'y'|'z'), scale?].
  function bolts(parent, list, mat = M.metalLight) {
    if (!list.length) return null;
    const tr = list.map((b) => ({
      pos: [b[0], b[1], b[2]],
      rot: b[3] === 'x' ? [0, 0, Math.PI / 2] : b[3] === 'y' ? [0, 0, 0] : [Math.PI / 2, 0, 0],
      scale: b[4] || 1,
    }));
    return G.instanced(parent, boltGeo, mat, tr, { cast: false, receive: false, name: 'bolts' });
  }
  // Small LED dots sharing one local material: rows of [x, y, z, scale?].
  function dots(parent, mat, list) {
    if (!list.length) return null;
    return G.instanced(parent, dotGeo, mat, list.map((d) => ({ pos: [d[0], d[1], d[2]], scale: d[3] || 1 })), { cast: false, receive: false, name: 'led-dots' });
  }
  // Single locally animated LED (uses the exact local material passed in).
  function led(parent, mat, pos, scale = 1) {
    return G.add(parent, ledGeo, mat, pos, { scale, cast: false, receive: false });
  }
  // Fresh local LED material clone (so each fixture can drive its own indicator).
  function ledMat(key) {
    const m = L[key].clone();
    m.userData = {};
    return m;
  }
  // Decal helper: sign(parent, 'TITLE', w, h, pos, rot, { sub, footnote, ... }).
  function sign(parent, title, w, h, pos, rot = [0, 0, 0], opts = {}) {
    const text = typeof title === 'string' ? { title, ...opts } : { ...title, ...opts };
    return G.decal(parent, text, w, h, { pos, rot, ...text });
  }
  // Floor grate tile with its own texture repeat: grate(parent, w, d, x, z, { y, rotY, tint }).
  function grate(parent, w, d, x, z, opts = {}) {
    const mat = M.grate.clone();
    mat.map = M.tex.grate.clone();
    mat.map.repeat.set(Math.max(1, w / 0.46), Math.max(1, d / 0.46));
    mat.map.needsUpdate = true;
    if (opts.tint) mat.color.set(opts.tint);
    return G.plane(parent, w, d, mat, [x, opts.y ?? 0.004, z], { rot: [-Math.PI / 2, 0, opts.rotY || 0], cast: false, receive: true });
  }
  // Painted flow chevron on the floor: arrow(parent, x, z, rotY, scale).
  function arrow(parent, x, z, rotY = 0, scale = 1, y = 0.0065) {
    const g = G.group(parent, 'flow-arrow', [x, y, z]);
    g.rotation.y = rotY;
    g.scale.setScalar(scale);
    G.box(g, 0.085, 0.006, 0.02, L.arrow, [0.02, 0, -0.026], { rotY: -0.58, cast: false, receive: false });
    G.box(g, 0.085, 0.006, 0.02, L.arrow, [0.02, 0, 0.026], { rotY: 0.58, cast: false, receive: false });
    return g;
  }

  return {
    ctx, M, L, TAU, sites: ctx.sites || [],
    pipeEnds: PIPE_ENDS,
    unitBox, unitRod,
    bars, rods, bolts, dots, led, ledMat, sign, grate, arrow,
    updates: [],
    screens: [],
    interactive: {},
    anim: {}, // shared animation handles (screens, liquid mats, LEDs...) filled by builders
  };
}

// ---------------------------------------------------------------------------
// Main assembly
// ---------------------------------------------------------------------------
// Collapses static opaque meshes that share a material into one draw call per
// container (console, pump station or zone group). Objects flagged
// userData.dynamic (liquids, impellers, LEDs, floating raft) stay separate.
function mergeStatics(root, containers) {
  root.updateMatrixWorld(true);
  const containerOf = (o) => {
    let p = o;
    while (p && p.parent && p.parent !== root) {
      if (containers.includes(p)) return p;
      p = p.parent;
    }
    return p || root;
  };
  const hasDynamicAncestor = (o) => {
    let p = o;
    while (p && p !== root) {
      if (p.userData && p.userData.dynamic) return true;
      p = p.parent;
    }
    return false;
  };
  const buckets = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    if (o.userData.dynamic || hasDynamicAncestor(o)) return;
    const mat = o.material;
    if (!mat || Array.isArray(mat) || mat.transparent) return;
    const geo = o.geometry;
    if (!geo || !geo.attributes || !geo.attributes.position || !geo.attributes.normal || !geo.attributes.uv) return;
    if (geo.attributes.position.count > 24000) return;
    const box = containerOf(o);
    const key = box.uuid + '|' + mat.uuid + '|' + (geo.index ? 'i' : 'n') + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0) + '|' + o.renderOrder;
    let b = buckets.get(key);
    if (!b) { b = { box, mat, cast: o.castShadow, receive: o.receiveShadow, order: o.renderOrder, geos: [], meshes: [] }; buckets.set(key, b); }
    const g = geo.clone();
    g.applyMatrix4(o.matrixWorld);
    b.geos.push(g);
    b.meshes.push(o);
  });
  for (const b of buckets.values()) {
    if (b.meshes.length < 2) { b.geos.forEach((g) => g.dispose()); continue; }
    let merged = null;
    try { merged = mergeGeometries(b.geos, false); } catch (e) { merged = null; }
    b.geos.forEach((g) => g.dispose());
    if (!merged) continue;
    for (const m of b.meshes) {
      if (m.parent) m.parent.remove(m);
      m.geometry.dispose();
    }
    const mesh = new THREE.Mesh(merged, b.mat);
    mesh.name = 'merged:' + (b.mat.name || b.mat.type);
    mesh.castShadow = b.cast;
    mesh.receiveShadow = b.receive;
    mesh.renderOrder = b.order;
    mesh.matrixAutoUpdate = false;
    b.box.add(mesh);
  }
}

// Tiny trim pieces (bolts, collars, ticks, short wires) are skipped in the shadow pass.
function trimShadowCasters(root) {
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.castShadow) return;
    const geo = o.geometry;
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    if (!geo.boundingSphere) return;
    const s = Math.max(Math.abs(o.scale.x), Math.abs(o.scale.y), Math.abs(o.scale.z), 1);
    if (geo.boundingSphere.radius * s < 0.085) o.castShadow = false;
  });
}

export function createHydroponics(ctx) {
  const kit = createKit(ctx);
  const root = new THREE.Group();
  root.name = 'hydroponics';
  if (ctx.scene) ctx.scene.add(root);

  // --- 1. Growing beds ------------------------------------------------------
  const rack = buildRack(kit);
  const raft = buildRaft(kit);
  const gutters = buildGutters(kit);
  root.add(rack, raft, gutters);

  // --- 2. Tower, trellis, console, reservoirs & pipe network -----------------
  const tower = buildTower(kit);
  const trellis = buildTrellis(kit);
  const consoleGroup = buildConsole(kit);
  const reservoirs = buildReservoirs(kit);
  root.add(tower, trellis, consoleGroup, reservoirs.group);

  // --- 3. Static batching + interactive tagging -------------------------------
  mergeStatics(root, [consoleGroup, reservoirs.pumpGroup]);
  trimShadowCasters(root);
  G.tagInteractive(consoleGroup, 'console');
  G.tagInteractive(reservoirs.pumpGroup, 'pump');
  kit.interactive.console = consoleGroup;
  kit.interactive.pump = reservoirs.pumpGroup;
  const interactive = [consoleGroup, reservoirs.pumpGroup];

  // --- 4. Screens & update loop ----------------------------------------------
  const screens = kit.screens;
  function drawScreens(state) {
    const st = state && state.env ? state : FALLBACK_STATE;
    const payload = { env: st.env, lightMode: st.lightMode || 'veg', clock: formatClock(st), sol: APP.sol };
    for (const scr of screens) scr.draw(payload);
  }

  let screenTimer = 0.25;
  let lastTime = 0;
  function update(dt, time, state) {
    const st = state || (ctx.state && ctx.state.env ? ctx.state : FALLBACK_STATE);
    const step = Math.min(Math.max(dt || 0, 0), 0.1);
    lastTime = time ?? lastTime + step;
    for (const fn of kit.updates) fn(step, lastTime, st);
    screenTimer -= step;
    if (screenTimer <= 0) {
      screenTimer = 0.8;
      drawScreens(st);
    }
  }

  // Initial screen content from the live state (if it is already available).
  drawScreens(ctx.state && ctx.state.env ? ctx.state : FALLBACK_STATE);

  if (ctx.scene) ctx.scene.updateMatrixWorld(true);

  return { group: root, update, interactive, screens };
}
