// MINIPLANT — flora model assembly: per-plant stage, species dispatch, mesh finalisation.
// Each plant becomes 2–5 merged, vertex-coloured meshes (one per material channel) under a sway pivot.

import * as THREE from 'three';
import { SPECIES } from '../config.js';
import { GeoBuilder, rngFrom, hashStr, addCup, ZONE_COLOR, PAL } from './plant-kit.js';
import { buildLettuce, buildBasil, buildMint, buildWheat } from './plant-leafy.js';
import { buildTomato, buildStrawberry, buildChili } from './plant-fruiting.js';

export const PLANT_BUILDERS = {
  'lettuce-green': buildLettuce,
  'lettuce-red': buildLettuce,
  'tomato-cherry': buildTomato,
  'strawberry': buildStrawberry,
  'basil-green': buildBasil,
  'basil-purple': buildBasil,
  'wheat': buildWheat,
  'mint': buildMint,
  'chili-pepper': buildChili,
};

// channel -> ctx.materials key ('cup' uses the shared vertex-coloured cup material)
export const CHANNEL_MATERIALS = {
  leaf: 'leaf', leafGloss: 'leafGloss', leafDry: 'leafDry', stem: 'stem', berry: 'berry', petal: 'petal',
};
const CHANNEL_ORDER = ['leaf', 'leafGloss', 'leafDry', 'stem', 'berry', 'petal', 'cup'];

// Gentle sway per species: radians around the base (x = pitch, z = roll, y = twist) + base speed.
export function swayConfig(site) {
  let ax = 0.011; let az = 0.009; let ay = 0.005; let speed = 0.55;
  switch (site.species) {
    case 'tomato-cherry': ax = 0.0042; az = 0.0036; ay = 0.0034; speed = 0.42; break;
    case 'wheat': ax = 0.02; az = 0.017; ay = 0.013; speed = 0.9; break;
    case 'mint': ax = 0.016; az = 0.013; ay = 0.009; speed = 0.72; break;
    case 'basil-green':
    case 'basil-purple': ax = 0.013; az = 0.011; ay = 0.007; speed = 0.62; break;
    case 'chili-pepper': ax = 0.011; az = 0.009; ay = 0.006; speed = 0.58; break;
    case 'strawberry': ax = 0.009; az = 0.008; ay = 0.005; speed = 0.6; break;
    default: break;
  }
  if (site.zone === 'raft') { ax *= 1.07; az *= 1.07; }
  if (site.zone === 'tower') { ax *= 0.88; az *= 0.88; }
  if (site.zone === 'rack') { ax *= 0.9; az *= 0.9; }
  return { ax, az, ay, speed };
}

// World azimuth the cup tag should face (root groups are rotated by site.rotY).
function tagWorldAngle(site) {
  if (site.zone === 'rack') return Math.PI * 0.5;        // +X: toward the room from the left shelving
  if (site.zone === 'tower') return site.angle ?? 0;     // radially out of the aeroponic column
  return 0;                                              // +Z: toward the open cutaway
}

export function buildPlant(ctx, site, index, cupMat) {
  const species = site.species;
  const builder = PLANT_BUILDERS[species];
  if (!builder) throw new Error('createPlants: no builder for species "' + species + '" (site ' + site.id + ')');
  if (!SPECIES[species]) throw new Error('createPlants: species "' + species + '" missing in config.SPECIES');
  const rng = rngFrom(hashStr(site.id + '|' + species + '|' + index));
  const tower = site.zone === 'tower';
  const out = tower ? ((site.angle ?? 0) - (site.rotY ?? 0)) : 0;

  const S = {
    leaf: new GeoBuilder('leaf'), leafGloss: new GeoBuilder('leafGloss'), leafDry: new GeoBuilder('leafDry'),
    stem: new GeoBuilder('stem'), berry: new GeoBuilder('berry'), petal: new GeoBuilder('petal'), cup: new GeoBuilder('cup'),
    out, rng, index, species, cupCfg: null,
  };

  try {
    builder(S, site, index, rng);
  } catch (err) {
    throw new Error('createPlants: builder failed for ' + site.id + ' (' + species + '): ' + (err && err.message ? err.message : err));
  }

  // net cup, zone tag and clay pebbles (shared vertex-coloured cup material)
  const cfg = S.cupCfg || { rTop: 0.098, rBot: 0.078, h: 0.074, pebbles: 6 };
  addCup(S.cup, {
    ...cfg,
    tagAng: tagWorldAngle(site) - (site.rotY || 0),
    zoneColor: ZONE_COLOR[site.zone] || PAL.zRack,
    rng: rngFrom(hashStr(site.id + '|cup')),
  });

  // ---- graph: root (at site pos, rotY) -> sway (pivot at base) -> meshes ----
  const root = new THREE.Group();
  root.name = 'plant:' + site.id;
  root.position.set(site.pos[0], site.pos[1], site.pos[2]);
  root.rotation.y = site.rotY || 0;
  const sway = new THREE.Group();
  sway.name = 'sway';
  root.add(sway);

  const mats = ctx && ctx.materials ? ctx.materials : {};
  let tris = 0; let meshes = 0; const channels = [];
  for (const key of CHANNEL_ORDER) {
    const b = S[key];
    if (!b || b.empty) continue;
    const mat = key === 'cup' ? cupMat : mats[CHANNEL_MATERIALS[key]];
    if (!mat) throw new Error('createPlants: ctx.materials.' + (CHANNEL_MATERIALS[key] || 'cupMat') + ' is missing (needed for ' + site.id + ')');
    const geo = b.build();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'plant:' + site.id + ':' + key;
    mesh.userData.channel = key;
    mesh.castShadow = key !== 'petal'; // tiny flowers / seeds do not need to cast
    mesh.receiveShadow = true;
    sway.add(mesh);
    const triCount = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    tris += triCount; meshes += 1; channels.push(key);
  }

  return {
    root, sway, species, site, index,
    stats: { tris, meshes, channels },
    swayCfg: swayConfig(site),
  };
}
