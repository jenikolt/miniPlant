// MINIPLANT — habitat shell: cutaway deck, panoramic window wall, left wall,
// structural trusses, low rails and the exterior belly that lands on Mars.

import * as THREE from 'three';
import * as G from '../core/geometry.js';
import { ROOM, WINDOW } from '../layout.js';

const WALL_TILE = 2.68; // one texture tile = 2 x 2 panels of 1.34 m

export function createHabitat(ctx) {
  const M = ctx.materials;
  const root = G.group(ctx.scene, 'habitat');
  const group = root;
  buildDeck(group, M);
  buildBackWall(group, M);
  buildLeftWall(group, M);
  buildCutawayFrame(group, M);
  buildUnderbelly(group, M);
  buildFloorDetails(group, M);
  const walls = group.children.filter((o) => o.name === 'back-wall' || o.name === 'left-wall');
  G.mergeStatics(group, walls);
  // Walls stop the pointer: hardware outside is only clickable through the glass.
  walls.forEach((w) => w.traverse((o) => { if (o.isMesh && !o.material.transparent) o.userData.occluder = true; }));
  const shell = buildShell(ctx.scene);
  return { group, walls, shell, update(dt, time, state) { shell.update(dt, state); } };
}

// ---------------------------------------------------------------------------
// Deck: inlaid tile floor, beveled dark slab, hazard edge and cut line
// ---------------------------------------------------------------------------
function buildDeck(root, M) {
  const deck = G.group(root, 'deck');

  // Floor plane. Texture repeats give ~1.1 m modular tiles.
  const floor = G.plane(deck, 17.28, 11.36, M.floor, [0.08, 0.006, 0.12], { rot: [-Math.PI / 2, 0, 0], cast: false, receive: true });
  floor.name = 'floor-tiles';

  // Dark structural slab under the tiles and exposed cutaway faces.
  G.rbox(deck, 17.66, 0.24, 11.5, 0.09, M.metalBlack, [0.06, -0.125, 0.15], { cast: true, receive: true });
  // Warm steel rim around the exposed front and open right side.
  G.rbox(deck, 17.56, 0.075, 0.16, 0.025, M.metalDark, [0.06, -0.035, 5.79], {});
  G.rbox(deck, 0.16, 0.075, 11.3, 0.025, M.metalDark, [8.68, -0.035, 0.13], {});
  // Hazard strips along both cut faces.
  G.box(deck, 15.9, 0.088, 0.03, M.hazard, [0.1, -0.126, 5.894], {});
  G.box(deck, 0.03, 0.088, 10.8, M.hazard, [8.79, -0.126, 0.16], {});
  // Orange accent line set into the floor near the open edges.
  G.box(deck, 16.7, 0.012, 0.035, M.metalOrange, [0.08, 0.012, 5.36], { cast: false });
  G.box(deck, 0.035, 0.012, 10.35, M.metalOrange, [8.25, 0.012, 0.1], { cast: false });

  // Production plate on the front cut face.
  G.decal(deck, 'MINIPLANT · ARES-04 · РАЗРЕЗ А–А', 4.6, 0.3, {
    pos: [-0.2, -0.09, 5.903], bg: '#191b19', fg: '#f1e9db', accent: '#ff7a3a',
    titleSize: 60, hazard: false, glow: 0.22,
  });
  // Small hazard badge on the deck near the entry gap.
  G.decal(deck, { title: 'ВЫХОД', sub: 'EVA HATCH · KEEP CLEAR' }, 0.86, 0.32, {
    pos: [7.98, 0.03, 4.98], rot: [-Math.PI / 2, 0, 0], bg: '#f2ae3d', fg: '#1a1714', accent: '#1a1714', titleSize: 52, style: 'sticker',
  });
}

// ---------------------------------------------------------------------------
// Rear wall with panoramic three-pane window to Mars
// ---------------------------------------------------------------------------
function buildBackWall(root, M) {
  const wall = G.group(root, 'back-wall');
  const zc = -5.38;
  const win = WINDOW;

  // Left and right structural pillars.
  G.worldUV(G.box(wall, 2.12, ROOM.height, 0.36, M.wall, [-7.34, 2.675, zc], {}), WALL_TILE);
  G.worldUV(G.box(wall, 2.48, ROOM.height, 0.36, M.wall, [7.48, 2.675, zc], {}), WALL_TILE);
  // Dado under the window and header above it.
  G.worldUV(G.box(wall, 12.56, win.y1, 0.36, M.wall, [0, win.y1 / 2, zc], {}), WALL_TILE);
  G.worldUV(G.box(wall, 12.56, ROOM.height - win.y2, 0.36, M.wall, [0, (ROOM.height + win.y2) / 2, zc], {}), WALL_TILE);

  // Baseboard and dado trim on the interior side.
  G.box(wall, 2.0, 0.16, 0.05, M.metalDark, [-7.33, 0.08, -5.175], {});
  G.box(wall, 2.32, 0.16, 0.05, M.metalDark, [7.44, 0.08, -5.175], {});
  G.box(wall, 12.4, 0.15, 0.05, M.metalDark, [0, 0.075, -5.175], {});
  // Dado panel inlays below the window.
  const panelXs = [-4.2, 0, 4.2];
  panelXs.forEach((x, i) => {
    G.rbox(wall, 3.82, 0.62, 0.035, 0.025, i === 1 ? M.metalCream : M.metalCream, [x, 0.6, -5.18], {});
    G.box(wall, 0.05, 0.62, 0.04, M.metalDark, [x - 1.94, 0.6, -5.175], {});
    G.box(wall, 0.05, 0.62, 0.04, M.metalDark, [x + 1.94, 0.6, -5.175], {});
  });
  // Vent louvres under the sill (left and right of the console).
  [-4.55, 4.55].forEach((x) => {
    G.rbox(wall, 1.15, 0.28, 0.04, 0.03, M.metalBlack, [x, 0.52, -5.155], {});
    for (let k = 0; k < 5; k += 1) {
      G.box(wall, 0.98, 0.022, 0.024, M.metalMid, [x, 0.435 + k * 0.043, -5.132], { rotX: -0.28 });
    }
  });

  // Window sill, frames and mullions.
  G.rbox(wall, 12.86, 0.14, 0.42, 0.045, M.metalDark, [0, win.y1 - 0.02, -5.1], {});
  G.rbox(wall, 12.9, 0.17, 0.32, 0.05, M.metalDark, [0, win.y2 + 0.075, -5.12], {});
  G.rbox(wall, 12.5, 0.12, 0.24, 0.04, M.metalBlack, [0, ROOM.height - 0.16, -5.16], {});
  // Orange line on the sill lip.
  G.box(wall, 12.3, 0.018, 0.018, M.metalOrange, [0, win.y1 + 0.03, -4.895], { cast: false });
  // Side jambs.
  [-1, 1].forEach((s) => {
    G.rbox(wall, 0.2, win.y2 - win.y1 + 0.2, 0.26, 0.05, M.metalDark, [s * (win.x2 + 0.03), (win.y1 + win.y2) / 2, -5.1], {});
    G.box(wall, 0.045, win.y2 - win.y1 + 0.05, 0.045, M.metalOrange, [s * (win.x2 + 0.03), (win.y1 + win.y2) / 2, -4.955], {});
  });
  // Mullions and their gaskets.
  win.mullions.forEach((x) => {
    G.rbox(wall, 0.115, win.y2 - win.y1 + 0.06, 0.21, 0.03, M.metalDark, [x, (win.y1 + win.y2) / 2, -5.11], {});
    G.box(wall, 0.036, win.y2 - win.y1 - 0.06, 0.04, M.metalOrange, [x, (win.y1 + win.y2) / 2, -4.985], {});
    for (let y = 1.62; y < win.y2; y += 0.9) {
      G.cyl(wall, 0.032, 0.032, 0.04, M.metalLight, [x, y, -4.972], { rot: [Math.PI / 2, 0, 0], segments: 10 });
    }
  });
  // Corner bolts on frame.
  const framePts = [[-6.18, 1.2], [-6.18, 4.26], [6.18, 1.2], [6.18, 4.26], [-2.15, 1.25], [-2.15, 4.22], [2.15, 1.25], [2.15, 4.22]];
  framePts.forEach(([x, y]) => G.cyl(wall, 0.034, 0.034, 0.035, M.metalLight, [x, y, -4.975], { rot: [Math.PI / 2, 0, 0], segments: 10 }));

  // Glazing — three big panes, no shadow casting so sunlight floods the room.
  const paneMat = M.glass;
  const panes = [
    [-6.17, -2.22, 3.95], [-2.08, 2.08, 4.16], [2.22, 6.17, 3.95],
  ];
  panes.forEach(([x1, x2, w], i) => {
    const p = G.plane(wall, w, win.y2 - win.y1 - 0.12, paneMat, [(x1 + x2) / 2, (win.y1 + win.y2) / 2, -5.35], { cast: false, receive: false, renderOrder: 5 });
    p.name = 'window-pane-' + i;
  });
  // Thin inner safety film reflections (very subtle).
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xfff0df, transparent: true, opacity: 0.035, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  panes.forEach(([, , w], i) => {
    const glint = G.plane(wall, w * 0.24, win.y2 - win.y1 - 0.2, glintMat, [((panes[i][0] + panes[i][1]) / 2) - w * 0.24, (win.y1 + win.y2) / 2, -5.33], { rot: [0, 0, -0.34], cast: false, receive: false, renderOrder: 6 });
    glint.material.side = THREE.DoubleSide;
  });

  // Header sign: backlit plate above the window.
  G.rbox(wall, 5.3, 0.62, 0.1, 0.06, M.metalBlack, [0, 4.72, -5.155], {});
  G.decal(wall, 'ОРАНЖЕРЕЯ «АРЕС-04»', 5.04, 0.5, {
    pos: [0, 4.72, -5.099], bg: '#131715', fg: '#f5eee1', accent: '#ff7a3a',
    sub: 'BIOREGENERATIVE LIFE SUPPORT · UTOPIA PLANITIA', titleSize: 78, glow: 0.22,
  });

  // Right pillar: O2 generation board.
  G.rbox(wall, 1.52, 1.2, 0.07, 0.06, M.metalBlack, [7.38, 3.52, -5.165], {});
  G.decal(wall, 'ГЕНЕРАЦИЯ O₂', 1.36, 0.45, {
    pos: [7.38, 3.78, -5.123], bg: '#151b18', fg: '#f3ecdf', accent: '#8fe7a9', sub: 'BIOREACTOR · 20.8%', titleSize: 38, glow: 0.2,
  });
  for (let k = 0; k < 5; k += 1) {
    G.rbox(wall, 0.1, 0.17, 0.06, 0.018, k < 4 ? M.ledGreen : M.metalDark, [6.86 + k * 0.155, 3.3, -5.117], { cast: false });
  }
  G.decal(wall, '22.4 °C', 0.6, 0.24, { pos: [7.56, 3.26, -5.12], bg: '#151b18', fg: '#ffbf6e', accent: '#151b18', titleSize: 48, border: false });
  // Right pillar lower technical plate.
  G.rbox(wall, 1.5, 0.72, 0.06, 0.05, M.metalCream, [7.4, 2.34, -5.165], {});
  G.decal(wall, 'ВОДНЫЙ КОНТУР', 1.34, 0.48, {
    pos: [7.4, 2.34, -5.127], bg: '#e9e1cf', fg: '#24201b', accent: '#2a8b8c', sub: 'ВОЗВРАТ 94.2% · КОНТУР B', titleSize: 42, glow: 0.06,
  });
  // Right pillar accent stripe + rivets.
  G.box(wall, 0.07, 4.6, 0.04, M.metalOrange, [8.19, 2.7, -5.17], {});
  for (let y = 0.45; y < 5.2; y += 0.62) {
    G.cyl(wall, 0.036, 0.036, 0.035, M.metalMid, [8.27, y, -5.173], { rot: [Math.PI / 2, 0, 0], segments: 8 });
    G.cyl(wall, 0.036, 0.036, 0.035, M.metalMid, [6.43, y, -5.173], { rot: [Math.PI / 2, 0, 0], segments: 8 });
  }
  // Left pillar: small mission plate, visible above the grow rack.
  G.rbox(wall, 1.5, 0.74, 0.06, 0.05, M.metalDark, [-7.34, 4.7, -5.165], {});
  G.decal(wall, 'BIO–4', 1.34, 0.5, {
    pos: [-7.34, 4.7, -5.127], bg: '#1a1d1a', fg: '#f2eadc', accent: '#ff7a3a', sub: 'ЗОНА ЖИЗНЕОБЕСПЕЧЕНИЯ', titleSize: 58, glow: 0.2,
  });
  // Left pillar louvre grille.
  G.rbox(wall, 1.2, 0.86, 0.06, 0.04, M.metalBlack, [-7.34, 3.62, -5.165], {});
  for (let k = 0; k < 7; k += 1) G.box(wall, 1.02, 0.032, 0.05, M.metalMid, [-7.34, 3.32 + k * 0.1, -5.125], { rotX: -0.35 });
  G.box(wall, 0.07, 4.6, 0.04, M.metalOrange, [-6.43, 2.7, -5.17], {});
}

// ---------------------------------------------------------------------------
// Left wall with panel joints, conduit run and base trim
// ---------------------------------------------------------------------------
function buildLeftWall(root, M) {
  const wall = G.group(root, 'left-wall');
  const faceX = -8.32;
  G.worldUV(G.box(wall, 0.38, ROOM.height, 11.36, M.wall, [faceX - 0.19, 2.675, 0.12], {}), WALL_TILE);
  // Baseboard and an orange reveal line.
  G.box(wall, 0.07, 0.18, 11.1, M.metalDark, [faceX + 0.035, 0.09, 0.12], {});
  G.box(wall, 0.025, 0.03, 11.1, M.metalOrange, [faceX + 0.072, 0.195, 0.12], { cast: false });
  // Horizontal shadow joints (top rail above props zone).
  G.box(wall, 0.055, 0.075, 11.1, M.metalDark, [faceX + 0.025, 4.48, 0.12], {});
  // Vertical structural ribs.
  [-4.95, -0.18, 0.24, 5.46].forEach((z) => {
    G.box(wall, 0.08, 5.05, 0.13, M.metalDark, [faceX + 0.035, 2.55, z], {});
    G.box(wall, 0.02, 4.9, 0.035, M.metalOrange, [faceX + 0.083, 2.55, z], { cast: false });
    G.cyl(wall, 0.028, 0.028, 0.04, M.metalLight, [faceX + 0.08, 4.41, z + 0.15], { rot: [0, 0, Math.PI / 2], segments: 8 });
  });
  // Cable / pipe run high on the wall, safely above wall decor.
  G.pipe(wall, [[faceX + 0.1, 4.84, 5.28], [faceX + 0.1, 4.88, 3.2], [faceX + 0.1, 4.9, 0.6], [faceX + 0.1, 4.9, -4.8]], 0.036, M.metalTeal, { cast: true, receive: true });
  G.pipe(wall, [[faceX + 0.11, 4.96, 5.25], [faceX + 0.11, 4.98, 2.4], [faceX + 0.11, 4.98, -4.7]], 0.02, M.copper, { cast: false });
  // Conduit clamps and junction boxes.
  [4.4, 2.6, 0.8, -1.2, -3.2].forEach((z) => {
    G.rbox(wall, 0.1, 0.15, 0.07, 0.018, M.metalMid, [faceX + 0.075, 4.88, z], {});
  });
  G.rbox(wall, 0.16, 0.34, 0.4, 0.04, M.metalDark, [faceX + 0.08, 4.78, 4.75], {});
  G.rbox(wall, 0.03, 0.1, 0.12, 0.012, M.ledGreen, [faceX + 0.17, 4.86, 4.68], { cast: false });
  G.rbox(wall, 0.22, 0.48, 0.54, 0.05, M.metalDark, [faceX + 0.11, 4.5, -4.6], {});
  G.decal(wall, 'AC / 24V', 0.38, 0.14, { pos: [faceX + 0.228, 4.6, -4.6], rot: [0, Math.PI / 2, 0], bg: '#e7a53a', fg: '#1b1814', accent: '#1b1814', titleSize: 44, border: false, style: 'sticker' });
  // Floor-level flexible hose loop near the rack foot, mostly behind props.
  G.pipe(wall, [[faceX + 0.14, 0.12, -4.7], [faceX + 0.16, 0.07, -3.2], [faceX + 0.2, 0.1, -1.2], [faceX + 0.16, 0.07, 0.1]], 0.03, M.rubber, { cast: true });
}

// ---------------------------------------------------------------------------
// Cutaway framing: overhead trusses, portal posts, low glass rails
// ---------------------------------------------------------------------------
function buildCutawayFrame(root, M) {
  const frame = G.group(root, 'cutaway-frame');
  const trussZ = [-4.94, -1.68, 1.86];
  const trussY = 5.15;

  // Slender open-web trusses spanning the room.
  trussZ.forEach((z, ti) => {
    const tr = G.group(frame, 'truss-' + ti, [0, 0, z]);
    G.box(tr, 16.74, 0.11, 0.14, M.metalBlack, [-0.02, trussY + 0.12, 0], {});
    G.box(tr, 16.74, 0.09, 0.11, M.metalDark, [-0.02, trussY - 0.11, 0], {});
    // zig-zag web members
    const n = 10;
    const x0 = -8.1, x1 = 8.1;
    const step = (x1 - x0) / n;
    for (let i = 0; i < n; i += 1) {
      const xa = x0 + i * step;
      const xb = xa + step;
      const dir = i % 2 === 0 ? 1 : -1;
      const ya = trussY - 0.11, yb = trussY + 0.12;
      const dx = xb - xa, dy = dir * (yb - ya);
      const len = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      G.box(tr, len, 0.038, 0.05, M.metalMid, [(xa + xb) / 2, (ya + yb) / 2, 0], { rotZ: ang });
    }
    // Orange end brackets and gusset plates.
    [-8.15, 8.15].forEach((x) => {
      G.rbox(tr, 0.26, 0.34, 0.26, 0.04, M.metalOrange, [x, trussY + 0.02, 0], {});
      G.cyl(tr, 0.03, 0.03, 0.3, M.metalMid, [x, trussY + 0.02, 0], { rot: [Math.PI / 2, 0, 0], segments: 8 });
    });
    // Cable hooks used by lighting suspensions.
    [-6.2, -3.4, -1.15, 0.35, 1.75, 3.6, 5.4, 6.85].forEach((x) => {
      G.torus(tr, 0.045, 0.014, M.metalMid, [x, trussY - 0.18, 0], { arc: Math.PI, rotZ: 0 });
    });
  });

  // Portal columns on the open right side.
  [-1.68, 1.86].forEach((z, i) => {
    G.rbox(frame, 0.17, 5.06, 0.2, 0.03, M.metalDark, [8.4, 2.53, z], {});
    G.rbox(frame, 0.3, 0.16, 0.34, 0.04, M.metalOrange, [8.4, 0.08, z], {});
    G.rbox(frame, 0.28, 0.14, 0.3, 0.035, M.metalBlack, [8.4, 5.4, z], {});
    G.box(frame, 0.035, 4.7, 0.05, M.metalOrange, [8.3, 2.55, z + 0.075], {});
  });
  // Side top beams and right-edge eave.
  G.box(frame, 0.16, 0.18, 11.2, M.metalBlack, [-8.26, 5.25, 0.18], {});
  G.box(frame, 0.2, 0.22, 7.15, M.metalBlack, [8.4, 5.28, -1.68], {});
  // Left eave light cove (soft orange) — gives the wall edge definition.
  G.box(frame, 0.035, 0.045, 10.4, M.growWarm, [-8.17, 5.16, 0.15], { cast: false });

  // Low glass rails on the cutaway edges, leaving the middle of the front open.
  const makeRail = (x1, z1, x2, z2) => {
    const rail = G.group(frame, 'rail');
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const ang = Math.atan2(dx, dz);
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    // glass
    G.box(rail, 0.022, 0.48, len - 0.12, M.glass, [cx, 0.42, cz], { rotY: ang, cast: false, receive: false, renderOrder: 4 });
    // top cap
    G.rbox(rail, 0.065, 0.055, len, 0.02, M.metalDark, [cx, 0.69, cz], { rotY: ang });
    // hazard kick strip
    G.box(rail, 0.035, 0.09, len - 0.08, M.hazard, [cx, 0.055, cz], { rotY: ang });
    // posts
    const posts = Math.max(2, Math.round(len / 1.55) + 1);
    for (let k = 0; k < posts; k += 1) {
      const t = k / (posts - 1);
      const px = x1 + dx * t, pz = z1 + dz * t;
      G.rbox(rail, 0.075, 0.72, 0.075, 0.018, M.metalDark, [px, 0.36, pz], {});
      G.cyl(rail, 0.03, 0.03, 0.03, M.metalLight, [px, 0.735, pz], { segments: 8 });
    }
  };
  makeRail(-8.18, 5.6, -3.95, 5.6);
  makeRail(4.55, 5.6, 8.42, 5.6);
  makeRail(8.46, -4.75, 8.46, -2.05);
  // Gap at z 3.8…4.76 leaves the EVA steps free.
  makeRail(8.46, 2.25, 8.46, 3.8);
  makeRail(8.46, 4.76, 8.46, 5.5);

  // Overhead service cable bundle sagging along the left top.
  G.pipe(frame, [[-8.2, 5.02, 4.8], [-7.6, 4.82, 3.0], [-6.5, 4.92, 1.2], [-5.6, 4.86, -0.8]], 0.022, M.rubber, { cast: false });
  G.pipe(frame, [[-8.2, 4.98, 4.6], [-7.3, 4.75, 2.7], [-6.2, 4.84, 0.7], [-5.1, 4.8, -1.0]], 0.014, M.metalOrange, { cast: false });
}

// ---------------------------------------------------------------------------
// Under-deck belly, ribs, landing struts and service plumbing
// ---------------------------------------------------------------------------
function buildUnderbelly(root, M) {
  const belly = G.group(root, 'underbelly');
  // Main pressure hull below the deck (short landing gear leaves air underneath).
  G.rbox(belly, 17.25, 0.36, 11.05, 0.2, M.hull, [0.06, -0.4, 0.15], {});
  // Dark belly pan.
  G.rbox(belly, 14.4, 0.08, 8.9, 0.1, M.metalBlack, [0.1, -0.59, 0.1], {});
  // Ribs across the front belly.
  for (let x = -7.4; x <= 7.7; x += 1.55) {
    G.rbox(belly, 0.12, 0.34, 0.16, 0.03, M.metalDark, [x, -0.4, 5.66], {});
  }
  // Strakes and ribs on the right flank.
  for (let z = -4.5; z <= 5.2; z += 1.35) {
    G.rbox(belly, 0.17, 0.34, 0.13, 0.03, M.metalDark, [8.68, -0.4, z], {});
  }
  // Exterior service pipes and tank under the belly.
  G.pipe(belly, [[-7.9, -0.3, 5.68], [-4.2, -0.24, 5.69], [0.4, -0.3, 5.7], [4.8, -0.25, 5.69], [7.8, -0.32, 5.66]], 0.044, M.metalTeal, { cast: true });
  G.pipe(belly, [[-6.8, -0.43, 5.69], [-3.5, -0.45, 5.7], [0.2, -0.42, 5.7], [4.2, -0.45, 5.69]], 0.024, M.copper, { cast: false });
  [ -5.2, -1.6, 2.1, 5.7 ].forEach((x) => {
    G.rbox(belly, 0.2, 0.2, 0.14, 0.03, M.metalDark, [x, -0.32, 5.7], {});
    G.cyl(belly, 0.055, 0.055, 0.07, M.metalOrange, [x - 0.2, -0.31, 5.73], { rot: [Math.PI / 2, 0, 0], segments: 10 });
  });
  // Small service tank under the front-right corner.
  G.cyl(belly, 0.21, 0.21, 0.72, M.metalCream, [5.7, -0.55, 5.68], { rot: [0, 0, Math.PI / 2], segments: 18 });
  G.cyl(belly, 0.23, 0.23, 0.06, M.metalOrange, [5.36, -0.55, 5.68], { rot: [0, 0, Math.PI / 2], segments: 18 });
  G.cyl(belly, 0.23, 0.23, 0.06, M.metalOrange, [6.04, -0.55, 5.68], { rot: [0, 0, Math.PI / 2], segments: 18 });
  // Exterior stencil on the hull.
  G.decal(belly, 'ARES-04', 0.9, 0.24, { pos: [7.28, -0.4, 5.694], bg: '#b8ab97', fg: '#25221d', accent: '#ff7a3a', titleSize: 54, border: false, style: 'sticker' });

  // Landing struts with wide pads on the Martian regolith.
  const struts = [[-7.75, -5.18], [7.75, -5.18], [-7.75, 5.42], [7.75, 5.42], [8.62, 0.2], [-8.42, 0.2]];
  struts.forEach(([x, z]) => {
    const s = G.group(belly, 'strut', [x, 0, z]);
    G.cyl(s, 0.07, 0.1, 0.3, M.metalDark, [0, -0.66, 0], { segments: 14 });
    G.cyl(s, 0.18, 0.22, 0.13, M.metalMid, [0, -0.52, 0], { segments: 16 });
    G.cyl(s, 0.3, 0.36, 0.075, M.metalBlack, [0, -0.8225, 0], { segments: 20 });
    G.cyl(s, 0.23, 0.28, 0.055, M.metalOrange, [0, -0.768, 0], { segments: 20 });
    G.cyl(s, 0.07, 0.07, 0.04, M.metalLight, [0, -0.705, 0], { segments: 10 });
    for (let k = 0; k < 3; k += 1) {
      const a = k * Math.PI * 2 / 3 + 0.5;
      G.box(s, 0.3, 0.045, 0.07, M.metalDark, [Math.cos(a) * 0.2, -0.555, Math.sin(a) * 0.2], { rotY: -a, rotZ: 0.34 });
    }
  });

  // Entry steps on the open right side (leading down to the regolith).
  const steps = G.group(belly, 'entry-steps', [8.48, 0, 4.28]);
  for (let k = 0; k < 4; k += 1) {
    const x = 0.36 + k * 0.27, y = -0.17 - k * 0.17;
    G.rbox(steps, 0.29, 0.05, 0.86, 0.015, M.grate, [x, y, 0], {});
    G.box(steps, 0.035, 0.055, 0.86, M.metalOrange, [x + 0.14, y, 0], {});
  }
  for (const sz of [-0.45, 0.45]) {
    G.pipe(steps, [[0.2, -0.08, sz], [0.75, -0.42, sz], [1.32, -0.8, sz]], 0.035, M.metalDark, { cast: true });
    G.pipe(steps, [[0.02, 0.7, sz], [0.36, 0.62, sz], [1.18, 0.1, sz], [1.3, -0.12, sz], [1.3, -0.82, sz]], 0.022, M.metalOrange, { cast: true });
    G.cyl(steps, 0.018, 0.018, 0.78, M.metalMid, [0.63, 0.06, sz], { segments: 8 });
  }
}

// ---------------------------------------------------------------------------
// Floor drains, grates, a couple of tidy inlaid markers
// ---------------------------------------------------------------------------
function buildFloorDetails(root, M) {
  const det = G.group(root, 'floor-details');
  // Linear trench drain across the front apron.
  G.rbox(det, 7.2, 0.018, 0.22, 0.012, M.metalDark, [0.0, 0.012, 5.16], { cast: false });
  G.box(det, 6.9, 0.016, 0.15, M.grate, [0.0, 0.022, 5.16], { cast: false });
  for (let x = -3.4; x <= 3.4; x += 0.68) G.box(det, 0.03, 0.026, 0.2, M.metalMid, [x, 0.022, 5.16], { cast: false });
  // Round floor drain near the left front mess zone.
  G.cyl(det, 0.21, 0.21, 0.018, M.grate, [-4.9, 0.015, 4.9], { segments: 24, cast: false });
  G.torus(det, 0.225, 0.025, M.metalDark, [-4.9, 0.02, 4.9], { rotX: Math.PI / 2, cast: false });
  // Floor access hatch in front of the console (flush panel with corner screws).
  G.rbox(det, 0.95, 0.018, 0.62, 0.02, M.metalDark, [2.75, 0.014, 2.0], { cast: false });
  G.rbox(det, 0.82, 0.02, 0.5, 0.02, M.metalMid, [2.75, 0.018, 2.0], { cast: false });
  G.decal(det, 'ACCESS 03', 0.7, 0.2, { pos: [2.75, 0.032, 2.0], rot: [-Math.PI / 2, 0, 0], bg: '#c6bfae', fg: '#25221d', accent: '#c6bfae', titleSize: 48, border: false, style: 'sticker' });
  for (const [dx, dz] of [[-0.36, -0.2], [0.36, -0.2], [-0.36, 0.2], [0.36, 0.2]]) {
    G.cyl(det, 0.022, 0.022, 0.01, M.metalLight, [2.75 + dx, 0.032, 2.0 + dz], { segments: 8, cast: false });
  }
  // Painted walkway chevrons guiding from the entry towards the console.
  for (let i = 0; i < 3; i += 1) {
    const z = 4.35 - i * 0.52;
    for (const side of [-1, 1]) {
      G.box(det, 0.05, 0.008, 0.34, M.metalYellow, [2.35 + side * 0.13, 0.014, z], { rotY: side * -0.62, cast: false, receive: false });
    }
  }
}

// ---------------------------------------------------------------------------
// The pressure shell that the cutaway view removes: roof, front and right glazing.
// Hidden by default, fades in with state.shell so the module can be shown sealed.
// ---------------------------------------------------------------------------
function buildShell(scene) {
  const g = G.group(scene, 'pressure-shell');
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe7e8, transparent: true, opacity: 0, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const frame = new THREE.MeshStandardMaterial({ color: 0x39413f, transparent: true, opacity: 0, roughness: 0.45, metalness: 0.6 });
  const o = { cast: false, receive: false };
  const X1 = -8.35, X2 = 8.55, Z1 = -5.2, Z2 = 5.72, Y1 = 0.1, Y2 = 5.42;
  const cx = (X1 + X2) / 2, cz = (Z1 + Z2) / 2, w = X2 - X1, d = Z2 - Z1, h = Y2 - Y1;
  G.plane(g, w, h, glass, [cx, (Y1 + Y2) / 2, Z2], { ...o, renderOrder: 11 });
  G.plane(g, d, h, glass, [X2, (Y1 + Y2) / 2, cz], { ...o, rot: [0, Math.PI / 2, 0], renderOrder: 11 });
  G.plane(g, w, d, glass, [cx, Y2, cz], { ...o, rot: [-Math.PI / 2, 0, 0], renderOrder: 11 });
  for (let i = 0; i <= 6; i += 1) {
    const x = X1 + (w * i) / 6;
    G.box(g, 0.07, h, 0.07, frame, [x, (Y1 + Y2) / 2, Z2], o);
    G.box(g, 0.07, 0.07, d, frame, [x, Y2, cz], o);
  }
  for (let i = 0; i < 4; i += 1) {
    const z = Z1 + (d * i) / 4;
    G.box(g, 0.07, h, 0.07, frame, [X2, (Y1 + Y2) / 2, z], o);
    G.box(g, w, 0.07, 0.07, frame, [cx, Y2, z], o);
  }
  for (const y of [Y1, 2.75, Y2]) {
    G.box(g, w, 0.07, 0.07, frame, [cx, y, Z2], o);
    G.box(g, 0.07, 0.07, d, frame, [X2, y, cz], o);
  }
  let k = 0;
  g.visible = false;
  return {
    group: g,
    update(dt, state) {
      k += ((state.shell ? 1 : 0) - k) * (1 - Math.exp(-dt * 5));
      g.visible = k > 0.01;
      glass.opacity = k * 0.13; frame.opacity = k;
    },
  };
}
