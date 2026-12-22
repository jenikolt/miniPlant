// MINIPLANT — ambient-occlusion maps baked in Blender (Cycles, 256 spp) from the exact scene geometry.
// Each map is a black sheet whose alpha is (1 - AO); it lies a few millimetres above the surface.
// The images are inlined into the bundle as data URIs, so WebGL accepts them on file:// too.

import * as THREE from 'three';
import * as G from '../core/geometry.js';
import floorAO from '../../assets/baked/ao-floor.webp';
import leftAO from '../../assets/baked/ao-left.webp';
import backAO from '../../assets/baked/ao-back.webp';
import groundAO from '../../assets/baked/ao-ground.webp';

const SHEETS = [
  { src: floorAO, w: 16.96, h: 10.95, pos: [0.16, 0.027, 0.275], rot: [-Math.PI / 2, 0, 0], opacity: 0.92 },
  { src: leftAO, w: 10.95, h: 5.3, pos: [-8.313, 2.65, 0.275], rot: [0, Math.PI / 2, 0], opacity: 0.8 },
  { src: backAO, w: 16.96, h: 5.3, pos: [0.16, 2.65, -5.193], rot: [0, 0, 0], opacity: 0.8 },
  { src: groundAO, w: 36, h: 31, pos: [2.5, -0.812, 0], rot: [-Math.PI / 2, 0, 0], opacity: 0.85 },
];

export function createBaked(ctx) {
  const root = G.group(ctx.scene, 'baked-ao');
  const loader = new THREE.TextureLoader();
  const ready = Promise.all(SHEETS.map((s) => loader.loadAsync(s.src).then((tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({
      map: tex, color: 0x000000, transparent: true, opacity: s.opacity, depthWrite: false, toneMapped: false, fog: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    G.plane(root, s.w, s.h, mat, s.pos, { rot: s.rot, cast: false, receive: false, renderOrder: 3 });
  }))).catch((err) => console.warn('[MINIPLANT] baked AO unavailable', err));
  return { group: root, ready };
}
