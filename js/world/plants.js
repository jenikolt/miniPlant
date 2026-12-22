// MINIPLANT — flora layer: grows a plant on every one of the 45 planting SITES and animates them.
// Public API (imported by main.js):
//   const plants = createPlants(ctx);
//   -> { group, list, byId, update(dt, time, state) }
// group is already added to ctx.scene (adding it again elsewhere is harmless).
// list items: { id, species, name, zone, tier, variant, index, site, group, position, sway, info, stats, swayCfg }
// byId works both as a Map (byId.get(id), byId.has(id)) and as a plain lookup (byId[id]).

import * as THREE from 'three';
import { SITES } from '../layout.js';
import { SPECIES } from '../config.js';
import { tagInteractive } from '../core/geometry.js';
import { buildPlant } from './plant-models.js';

export function createPlants(ctx) {
  const scene = ctx && ctx.scene ? ctx.scene : null;
  const group = new THREE.Group();
  group.name = 'plants';
  group.userData.kind = 'flora';

  // One extra shared material for net cups + zone tags + clay pebbles (vertex-coloured, not in core/materials.js).
  const cupMat = new THREE.MeshStandardMaterial({
    name: 'floraNetCup', vertexColors: true, roughness: 0.58, metalness: 0.08, envMapIntensity: 0.85,
  });

  const list = [];
  const byId = new Map();
  const swayers = [];
  let totalTris = 0; let totalMeshes = 0;

  for (let index = 0; index < SITES.length; index += 1) {
    const site = SITES[index];
    const model = buildPlant(ctx, site, index, cupMat);
    tagInteractive(model.root, 'plant', { plantId: site.id });
    group.add(model.root);

    const info = SPECIES[site.species] || null;
    const item = {
      id: site.id,
      species: site.species,
      name: info ? info.name : site.species,
      zone: site.zone,
      tier: site.tier,
      variant: site.variant ?? index % 3,
      index,
      site,
      group: model.root,
      position: model.root.position, // THREE.Vector3 placed at site.pos (SITES entries are never mutated)
      sway: model.sway,
      info,
      stats: model.stats,
      swayCfg: model.swayCfg,
    };
    list.push(item);
    byId.set(site.id, item);
    byId[site.id] = item; // dual access: byId.get('rack-0-0') and byId['rack-0-0']

    // de-synchronise the sway; a faster, weaker second harmonic keeps it organic rather than metronomic
    swayers.push({
      id: site.id,
      foliage: model.sway.children.filter((m) => m.userData.channel !== 'cup'),
      shown: -1,
      sway: model.sway,
      ax: model.swayCfg.ax,
      az: model.swayCfg.az,
      ay: model.swayCfg.ay,
      speed: model.swayCfg.speed * (0.9 + ((index * 37) % 11) * 0.02),
      phase: index * 1.618 + (site.tier || 0) * 0.7,
      h2: 1.55 + ((index * 13) % 7) * 0.07,
      p2: (index * 0.77) % (Math.PI * 2),
      p3: (index * 1.31 + 0.6) % (Math.PI * 2),
    });
    totalTris += model.stats.tris;
    totalMeshes += model.stats.meshes;
  }

  if (scene) scene.add(group);

  let localClock = 0;

  // update(dt, time, state): extremely gentle rocking around the planting point.
  // time = renderer / scene clock in seconds; falls back to accumulated dt when omitted.
  // state.mistBoost widens the amplitude a little (moist air / stronger mist draught).
  function update(dt, time, state) {
    const d = Number.isFinite(dt) ? Math.min(0.1, Math.max(0, dt)) : 0.016;
    localClock += d;
    const t = Number.isFinite(time) ? time : localClock;
    const boost = state && state.mistBoost ? 1.38 : 1;
    for (let i = 0; i < swayers.length; i += 1) {
      const s = swayers[i];
      const live = state && state.plants ? state.plants[s.id] : null;
      const wilt = live ? Math.max(0, 0.3 - live.water) * 1.1 : 0;
      if (live) {
        // Foliage scales with growth; the net cup stays put.
        const target = 0.26 + 0.74 * live.growth;
        s.shown = s.shown < 0 ? target : s.shown + (target - s.shown) * (1 - Math.exp(-d * 3.5));
        for (const m of s.foliage) m.scale.set(s.shown, s.shown * (1 - wilt * 0.55), s.shown);
      }
      const a = t * s.speed + s.phase;
      const b = t * s.speed * s.h2 + s.p2;
      const c = t * s.speed * 0.63 + s.p3;
      s.sway.rotation.x = (Math.sin(a) * 0.76 + Math.sin(b) * 0.24) * s.ax * boost + wilt;
      s.sway.rotation.z = (Math.sin(a * 0.83 + 1.7) * 0.72 + Math.sin(b * 0.91 + 0.6) * 0.28) * s.az * boost;
      s.sway.rotation.y = (Math.sin(c) * 0.8 + Math.sin(a * 1.3 + 0.4) * 0.2) * s.ay * boost;
    }
  }

  return {
    group, update, list, byId,
    // read-only conveniences for HUD / QA
    stats: {
      plants: list.length, meshes: totalMeshes, triangles: Math.round(totalTris),
      materials: ['leaf', 'leafGloss', 'leafDry', 'stem', 'berry', 'petal', 'floraNetCup'],
    },
  };
}
