// MINIPLANT — world layout contract.
// All 3D modules (hydroponics, flora, props, lighting, HUD hotspots) read positions from here.
// Units are metres. X — right, Y — up, Z — toward the open cutaway edge.

export const ROOM = {
  halfW: 8.5,
  backZ: -5.2,
  frontZ: 5.65,
  height: 5.35,
  floorY: 0,
  deckDepth: 0.62,
  wallT: 0.36,
  ceilingY: 5.3,
};

export const WINDOW = {
  x1: -6.25, x2: 6.25, y1: 1.12, y2: 4.32, z: ROOM.backZ,
  mullions: [-2.15, 2.15],
};

export const RACK = {
  x: -7.58,
  shelfX: [-8.16, -7.0],
  z1: -4.34, z2: -0.08,
  shelfY: [0.84, 1.92, 3.0],
  siteY: [1.02, 2.1, 3.18],
  canopyY: 3.86,
  siteZ: [-3.62, -2.46, -1.3, -0.14],
  postX: [-8.12, -7.06],
};

export const RAFT = {
  x1: -3.95, x2: 1.05, z1: 1.1, z2: 3.65,
  baseY: 0.0, rimY: 0.82, waterY: 0.65, raftY: 0.7, siteY: 0.72,
};

export const GUTTER = {
  x1: 4.05, x2: 7.65, z1: 2.65, z2: 4.38,
  lower: { z: 3.92, siteY: 0.99, channelY: 0.86 },
  upper: { z: 3.08, siteY: 1.63, channelY: 1.5 },
  siteX: [4.62, 5.42, 6.22, 7.02],
};

export const TOWER = {
  cx: 6.85, cz: 0.12, radius: 0.44, topY: 3.22,
  siteY: [0.92, 1.48, 2.04, 2.6],
  angles: [-0.95, 0, 0.95],
};

export const TOMATO = {
  x1: 3.15, x2: 5.95, z1: -4.16, z2: -3.04,
  rimY: 0.72, siteY: 0.75, siteZ: -3.58,
  siteX: [3.68, 4.55, 5.42],
  trellisZ: -3.86, trellisTop: 4.62,
};

export const CONSOLE = {
  cx: 0, width: 3.5, depth: 0.74, z: -4.54, z1: -4.92, z2: -4.16,
  topY: 1.04, stool: [0.36, 0, -3.3],
};

export const RESERVOIR = {
  x1: 6.02, x2: 8.16, z1: -4.46, z2: -2.02,
  baseY: 0.28,
  tankA: [6.42, -3.54], tankB: [7.17, -3.55],
  tankR: 0.35, tankH: 1.52,
  dose: [7.64, -2.62, 0.22, 0.9],
  pump: [6.48, -2.52],
};

export const HUMIDIFIER = {
  pos: [-8.27, 2.55, 3.22], size: [0.3, 0.82, 0.78],
};

export const DRONE_DOCK = [2.85, 0, 0.1];

export const TRUSS = {
  y: 5.18,
  z: [-5.02, -1.65, 1.9, 4.9],
  x1: -8.36, x2: 8.36,
};

export const MIST_NOZZLES = [
  [-3.1, 2.35, 1.95], [-1.25, 2.75, 2.55], [0.55, 2.3, 2.1],
  [4.55, 2.25, 3.5], [6.25, 2.42, 3.55], [6.85, 2.7, 0.52],
  [-7.35, 2.55, -2.7], [-7.4, 2.5, -0.6], [4.55, 3.35, -3.45],
];

export const INTERACTIVE_ANCHORS = {
  growlights: [-0.85, 4.26, 2.18],
  mist: [0.2, 2.72, 2.64],
  pump: [6.48, 1.3, -2.42],
  console: [0.0, 2.74, -4.5],
  scan: [-3.2, 1.46, 2.78],
  drone: [2.85, 1.35, 0.1],
  rover: [-4.8, 1.9, -11.4],
  comms: [6.7, 4.7, -9.2],
  solar: [11.9, 1.2, -5.2],
};

export const CAMERA_PRESETS = {
  overview: { label: 'Обзор', pos: [13.6, 10.9, 19.9], target: [1.0, 1.95, -0.25], fov: 33 },
  garden: { label: 'Грядки', pos: [2.9, 4.55, 10.2], target: [-0.45, 1.35, 1.85], fov: 34 },
  console: { label: 'Пульт', pos: [0.95, 3.3, 4.0], target: [0.0, 1.85, -4.4], fov: 36 },
  yard: { label: 'Двор', pos: [3.4, 9.8, -34.5], target: [3.3, 0.8, -7.4], fov: 49 },
  mars: { label: 'Марс', pos: [0.9, 2.65, 0.4], target: [-1.25, 3.85, -22.0], fov: 38 },
};

// ---------- planting sites shared by hydroponics (sockets) and flora (plants) ----------
const rackSites = [];
const rackSpecies = [
  ['lettuce-green', 'basil-green', 'lettuce-green', 'lettuce-red'],
  ['lettuce-red', 'wheat', 'wheat', 'mint'],
  ['lettuce-red', 'lettuce-green', 'basil-purple', 'strawberry'],
];
for (let tier = 0; tier < 3; tier += 1) {
  for (let col = 0; col < 4; col += 1) {
    rackSites.push({
      id: 'rack-' + tier + '-' + col,
      species: rackSpecies[tier][col],
      zone: 'rack', tier,
      pos: [-7.56, RACK.siteY[tier], RACK.siteZ[col]],
      rotY: col * 0.37 + tier * 0.6,
    });
  }
}

const raftCols = [-3.2, -2.25, -1.3, -0.35, 0.6];
const raftRows = [1.76, 3.0];
const raftSpecies = [
  ['lettuce-green', 'lettuce-red', 'lettuce-green', 'basil-green', 'lettuce-green'],
  ['lettuce-red', 'lettuce-green', 'lettuce-red', 'lettuce-green', 'lettuce-red'],
];
const raftSites = [];
for (let row = 0; row < 2; row += 1) {
  for (let col = 0; col < 5; col += 1) {
    raftSites.push({
      id: 'raft-' + row + '-' + col,
      species: raftSpecies[row][col],
      zone: 'raft', tier: 0,
      pos: [raftCols[col], RAFT.siteY, raftRows[row]],
      rotY: col * 0.72 + row * 0.45,
    });
  }
}

const gutterSpeciesUpper = ['chili-pepper', 'strawberry', 'chili-pepper', 'strawberry'];
const gutterSpeciesLower = ['strawberry', 'strawberry', 'mint', 'strawberry'];
const gutterSites = [];
for (let col = 0; col < 4; col += 1) {
  gutterSites.push({
    id: 'gutter-up-' + col, species: gutterSpeciesUpper[col], zone: 'gutter', tier: 1,
    pos: [GUTTER.siteX[col], GUTTER.upper.siteY, GUTTER.upper.z], rotY: col * 0.8 + 0.2,
  });
  gutterSites.push({
    id: 'gutter-low-' + col, species: gutterSpeciesLower[col], zone: 'gutter', tier: 0,
    pos: [GUTTER.siteX[col], GUTTER.lower.siteY, GUTTER.lower.z], rotY: col * 0.6 + 1.1,
  });
}

const towerSpecies = [
  ['mint', 'basil-green', 'mint'],
  ['basil-purple', 'basil-green', 'basil-purple'],
  ['strawberry', 'basil-green', 'mint'],
  ['strawberry', 'strawberry', 'basil-green'],
];
const towerSites = [];
for (let tier = 0; tier < 4; tier += 1) {
  for (let k = 0; k < 3; k += 1) {
    const a = TOWER.angles[k];
    const r = TOWER.radius + 0.03;
    towerSites.push({
      id: 'tower-' + tier + '-' + k,
      species: towerSpecies[tier][k],
      zone: 'tower', tier,
      pos: [TOWER.cx + r * Math.sin(a), TOWER.siteY[tier], TOWER.cz + r * Math.cos(a)],
      rotY: a * 0.8, angle: a,
    });
  }
}

const tomatoSites = TOMATO.siteX.map((x, i) => ({
  id: 'tomato-' + i, species: 'tomato-cherry', zone: 'tomato', tier: i,
  pos: [x, TOMATO.siteY, TOMATO.siteZ], rotY: (i - 1) * 0.32, variant: i,
}));

export const SITES = [...rackSites, ...raftSites, ...gutterSites, ...towerSites, ...tomatoSites];

export const ZONES = {
  rack: { label: 'Стеллаж', id: 'rack' },
  raft: { label: 'DWC-рафт', id: 'raft' },
  gutter: { label: 'NFT-желоба', id: 'gutter' },
  tower: { label: 'Аэро-башня', id: 'tower' },
  tomato: { label: 'Томатная шпалера', id: 'tomato' },
};
