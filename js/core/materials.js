// MINIPLANT — shared PBR material library.
// Materials are created once and reused by every world module.
// Emissive materials named led* are animated by lighting.js (see userData.blink).

import * as THREE from 'three';
import {
  makeBrushedTexture, makeFloorTexture, makeWallTexture, makeHullTexture, makeHazardTexture,
  makeGrateTexture, makeCarbonTexture, makeWaterNormalTexture, makeGlowTexture, makeMistTexture,
  makeDustTexture, makeBlobShadowTexture, makeEnvironmentTexture,
} from './textures.js';

export function createMaterials(renderer) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const phys = (o) => new THREE.MeshPhysicalMaterial(o);

  // Filmic interior/exterior environment for believable metal & glass reflections.
  const envSource = makeEnvironmentTexture();
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(envSource);
  envSource.dispose();
  pmrem.dispose();

  const tex = {
    brushedLight: makeBrushedTexture('#b8b9b2', 3),
    brushedMid: makeBrushedTexture('#8d9493', 7),
    brushedDark: makeBrushedTexture('#4e5552', 11),
    floor: makeFloorTexture(),
    wall: makeWallTexture(),
    hull: makeHullTexture(),
    hazard: makeHazardTexture(),
    grate: makeGrateTexture(),
    carbon: makeCarbonTexture(),
    waterNormal: makeWaterNormalTexture(),
    glow: makeGlowTexture(),
    mist: makeMistTexture(5),
    mistSoft: makeMistTexture(17),
    dust: makeDustTexture(),
    blobShadow: makeBlobShadowTexture(),
  };
  Object.values(tex).forEach((t) => {
    if (t && t.isTexture) t.anisotropy = aniso;
  });

  const mats = {
    tex,
    envMap: envRT.texture,

    // --- structural metals & polymers --------------------------------
    metalLight: std({ color: 0xffffff, map: tex.brushedLight, metalness: 0.72, roughness: 0.38 }),
    metalMid: std({ color: 0xc2c4bd, map: tex.brushedMid, metalness: 0.8, roughness: 0.4 }),
    metalDark: std({ color: 0x6c7672, map: tex.brushedMid, metalness: 0.76, roughness: 0.46 }),
    metalBlack: std({ color: 0x202423, map: tex.brushedDark, metalness: 0.62, roughness: 0.5 }),
    metalOrange: std({ color: 0xff8a4d, map: tex.brushedLight, metalness: 0.42, roughness: 0.42 }),
    metalRust: std({ color: 0xa94a28, map: tex.brushedMid, metalness: 0.35, roughness: 0.66 }),
    metalTeal: std({ color: 0x3b8d94, map: tex.brushedLight, metalness: 0.48, roughness: 0.4 }),
    metalCream: std({ color: 0xe9e2d1, map: tex.brushedLight, metalness: 0.3, roughness: 0.5 }),
    metalYellow: std({ color: 0xffc15c, map: tex.brushedLight, metalness: 0.4, roughness: 0.44 }),
    copper: std({ color: 0xd28a58, metalness: 0.9, roughness: 0.32 }),
    brass: std({ color: 0xd9b06b, metalness: 0.85, roughness: 0.34 }),

    plasticWhite: std({ color: 0xece5d6, roughness: 0.5, metalness: 0.03 }),
    plasticCream: std({ color: 0xc9c0ae, roughness: 0.62, metalness: 0.04 }),
    plasticDark: std({ color: 0x1c2221, roughness: 0.52, metalness: 0.15 }),
    plasticSoft: std({ color: 0x2b3432, roughness: 0.72, metalness: 0.05 }),
    plasticOrange: std({ color: 0xe76a35, roughness: 0.48, metalness: 0.05 }),
    plasticTeal: std({ color: 0x2c7f86, roughness: 0.46, metalness: 0.08 }),
    plasticRed: std({ color: 0xc6432f, roughness: 0.5, metalness: 0.04 }),
    rubber: std({ color: 0x121514, roughness: 0.94, metalness: 0.0 }),
    rope: std({ color: 0xbfa67c, roughness: 0.95, metalness: 0.0 }),
    foam: std({ color: 0xe8e1d0, roughness: 0.86, metalness: 0.0 }),
    cork: std({ color: 0x9d6d45, roughness: 0.9, metalness: 0.0 }),
    paper: std({ color: 0xeee6d5, roughness: 0.9, metalness: 0.0 }),
    cardBoard: std({ color: 0xb58557, roughness: 0.9, metalness: 0.0 }),
    ceramic: phys({ color: 0xf1ebdf, roughness: 0.28, metalness: 0.0, clearcoat: 0.5 }),
    coffee: std({ color: 0x2c160c, roughness: 0.35, metalness: 0.0 }),

    // --- surfaces -----------------------------------------------------
    floor: std({ map: tex.floor, color: 0xffffff, roughness: 0.74, metalness: 0.12 }),
    wall: std({ map: tex.wall, color: 0xffffff, roughness: 0.8, metalness: 0.05 }),
    hull: std({ map: tex.hull, color: 0xffffff, roughness: 0.58, metalness: 0.5 }),
    hazard: std({ map: tex.hazard, color: 0xffffff, roughness: 0.54, metalness: 0.12 }),
    grate: std({ map: tex.grate, color: 0xffffff, roughness: 0.54, metalness: 0.68 }),
    carbon: std({ map: tex.carbon, color: 0xffffff, roughness: 0.48, metalness: 0.32 }),

    // --- glass, water, liquids ---------------------------------------
    glass: phys({
      color: 0xbfe7e8, transparent: true, opacity: 0.16, roughness: 0.06, metalness: 0.0,
      clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide, depthWrite: false,
      envMapIntensity: 1.4,
    }),
    glassThick: phys({
      color: 0x9ad4d8, transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0.0,
      clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false, envMapIntensity: 1.5,
    }),
    glassDark: phys({
      color: 0x1a2e30, transparent: true, opacity: 0.55, roughness: 0.08, metalness: 0.1,
      clearcoat: 1, depthWrite: false, envMapIntensity: 1.2,
    }),
    water: phys({
      color: 0x0f8b90, transparent: true, opacity: 0.86, roughness: 0.08, metalness: 0.05,
      normalMap: tex.waterNormal, normalScale: new THREE.Vector2(0.7, 0.7),
      clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.0,
      emissive: 0x06484a, emissiveIntensity: 0.55, side: THREE.DoubleSide,
      depthWrite: false,
    }),
    waterNormalMap: tex.waterNormal,
    liquidAmber: phys({
      color: 0xffa84d, transparent: true, opacity: 0.72, roughness: 0.14, metalness: 0.0,
      clearcoat: 0.9, emissive: 0x6a3208, emissiveIntensity: 0.65, envMapIntensity: 1.0,
    }),
    liquidTeal: phys({
      color: 0x3cc9bf, transparent: true, opacity: 0.66, roughness: 0.14, metalness: 0.0,
      clearcoat: 0.9, emissive: 0x0a4540, emissiveIntensity: 0.7, envMapIntensity: 1.0,
    }),
    liquidBlue: phys({
      color: 0x4d8cff, transparent: true, opacity: 0.72, roughness: 0.15, metalness: 0.0,
      clearcoat: 0.9, emissive: 0x102a68, emissiveIntensity: 0.7, envMapIntensity: 1.0,
    }),
    ice: phys({ color: 0xd9f4f1, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.6, clearcoat: 1 }),

    // --- emissive sources (animated by lighting.js where marked) -------
    growPink: std({ color: 0x240712, emissive: 0xff4fa3, emissiveIntensity: 2.8, roughness: 0.3, metalness: 0.1 }),
    growWarm: std({ color: 0x241205, emissive: 0xff9c45, emissiveIntensity: 2.6, roughness: 0.3, metalness: 0.1 }),
    growCool: std({ color: 0x061821, emissive: 0x5cdcff, emissiveIntensity: 2.4, roughness: 0.3, metalness: 0.1 }),
    growWhite: std({ color: 0x201f1b, emissive: 0xfff2df, emissiveIntensity: 2.2, roughness: 0.3, metalness: 0.1 }),
    growMint: std({ color: 0x0a1a12, emissive: 0x7dffc4, emissiveIntensity: 2.0, roughness: 0.3, metalness: 0.1 }),
    screenGlow: std({ color: 0x0a1412, emissive: 0x7fe8d5, emissiveIntensity: 0.9, roughness: 0.4 }),
    ledGreen: std({ color: 0x06150b, emissive: 0x63ff96, emissiveIntensity: 2.4, roughness: 0.3 }),
    ledMint: std({ color: 0x06150f, emissive: 0xa9f2c8, emissiveIntensity: 2.0, roughness: 0.3 }),
    ledAmber: std({ color: 0x1a0e04, emissive: 0xffb347, emissiveIntensity: 2.6, roughness: 0.3 }),
    ledOrange: std({ color: 0x1a0b04, emissive: 0xff7a3a, emissiveIntensity: 2.6, roughness: 0.3 }),
    ledRed: std({ color: 0x1c0604, emissive: 0xff4b3e, emissiveIntensity: 2.8, roughness: 0.3 }),
    ledCyan: std({ color: 0x04141b, emissive: 0x5fe2ff, emissiveIntensity: 2.5, roughness: 0.3 }),
    ledBlue: std({ color: 0x050b1d, emissive: 0x4f7dff, emissiveIntensity: 2.6, roughness: 0.3 }),
    ledWhite: std({ color: 0x171715, emissive: 0xfff6e8, emissiveIntensity: 2.2, roughness: 0.3 }),
    heatingCoil: std({ color: 0x2b1209, emissive: 0xff6a2a, emissiveIntensity: 2.2, roughness: 0.45 }),
    bubble: std({ color: 0x9de8e2, emissive: 0x4fcac4, emissiveIntensity: 0.55, roughness: 0.1, transparent: true, opacity: 0.55 }),

    // --- plant tissue (vertex colours carry pigment variation) ---------
    leaf: std({ vertexColors: true, roughness: 0.5, metalness: 0.0, side: THREE.DoubleSide }),
    leafGloss: std({ vertexColors: true, roughness: 0.3, metalness: 0.0, side: THREE.DoubleSide }),
    leafDry: std({ vertexColors: true, roughness: 0.78, metalness: 0.0, side: THREE.DoubleSide }),
    stem: std({ vertexColors: true, roughness: 0.68, metalness: 0.0 }),
    petal: std({ vertexColors: true, roughness: 0.52, metalness: 0.0, side: THREE.DoubleSide }),
    berry: phys({ vertexColors: true, roughness: 0.22, metalness: 0.0, clearcoat: 0.7, clearcoatRoughness: 0.16 }),
    soil: std({ color: 0x2a1d15, roughness: 0.96, metalness: 0.0 }),
    rock: std({ color: 0xb56543, roughness: 0.92, metalness: 0.02 }),
    rockDark: std({ color: 0x6e3c2a, roughness: 0.95, metalness: 0.02 }),

    // --- sprites / helpers ---------------------------------------------
    spriteGlow: new THREE.SpriteMaterial({
      map: tex.glow, color: 0xffffff, transparent: true, opacity: 0.8,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    }),
    blobShadow: new THREE.MeshBasicMaterial({
      map: tex.blobShadow, color: 0x000000, transparent: true, opacity: 0.5,
      depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1,
    }),
  };

  // Blink metadata used by lighting.js.
  const blinkCfg = {
    ledGreen: { base: 2.4, speed: 1.7, phase: 0.0, min: 0.16, duty: 0.52 },
    ledMint: { base: 2.0, speed: 0.9, phase: 1.3, min: 0.3, duty: 0.72 },
    ledAmber: { base: 2.6, speed: 2.3, phase: 0.7, min: 0.08, duty: 0.38 },
    ledOrange: { base: 2.6, speed: 3.1, phase: 2.1, min: 0.1, duty: 0.45 },
    ledRed: { base: 2.8, speed: 4.2, phase: 0.3, min: 0.05, duty: 0.22 },
    ledCyan: { base: 2.5, speed: 1.3, phase: 2.6, min: 0.25, duty: 0.66 },
    ledBlue: { base: 2.6, speed: 2.0, phase: 1.1, min: 0.15, duty: 0.5 },
    ledWhite: { base: 2.2, speed: 0.7, phase: 0.4, min: 0.4, duty: 0.85 },
  };
  for (const [key, cfg] of Object.entries(blinkCfg)) {
    mats[key].userData.blink = cfg;
  }
  // Base values for grow emitters (restored / varied by lighting modes).
  for (const key of ['growPink', 'growWarm', 'growCool', 'growWhite', 'growMint', 'heatingCoil']) {
    mats[key].userData.base = mats[key].emissiveIntensity;
  }
  return mats;
}
