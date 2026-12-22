// MINIPLANT — special lighting, grow fixtures, humid mist, dust motes and indicator logic.
// Owns: raft grow-light bar, tomato pendant, nozzle posts, all interior lights,
// mist sprites, sun-dust, blinking tracking LEDs and spectrum-mode transitions.

import * as THREE from 'three';
import * as G from '../core/geometry.js';
import { MIST_NOZZLES } from '../layout.js';
import { daylight } from '../state.js';

const TAU = Math.PI * 2;

export function createLighting(ctx) {
  const M = ctx.materials;
  const root = G.group(ctx.scene, 'lighting');
  const state = ctx.state;

  // --- Interior light rig ---------------------------------------------------
  const ambient = new THREE.AmbientLight(0xffe2c8, 0.16);
  root.add(ambient);
  const fill = new THREE.PointLight(0xffd6b4, 5.0, 18, 1.5);
  fill.position.set(2.6, 4.5, 4.6);
  root.add(fill);

  const raftSpot = new THREE.SpotLight(0xffa2d2, 13.5, 13, 0.86, 0.9, 1.6);
  raftSpot.position.set(-1.2, 4.75, 2.35);
  raftSpot.target.position.set(-1.2, 0.65, 2.4);
  root.add(raftSpot, raftSpot.target);

  const rackLight = new THREE.PointLight(0xff9ecb, 8.8, 8.5, 1.6);
  rackLight.position.set(-6.4, 2.75, -2.0);
  root.add(rackLight);

  const gutterLight = new THREE.PointLight(0xffbb82, 8, 9, 1.6);
  gutterLight.position.set(5.75, 2.7, 3.3);
  root.add(gutterLight);

  const tomatoLight = new THREE.PointLight(0xffa35a, 8, 8, 1.6);
  tomatoLight.position.set(4.55, 4.02, -3.35);
  root.add(tomatoLight);

  const consoleLight = new THREE.PointLight(0x8fe8d8, 5.0, 6.5, 1.7);
  consoleLight.position.set(0.0, 2.15, -3.85);
  root.add(consoleLight);

  const mistLight = new THREE.PointLight(0xb6f2ff, 2.2, 5.5, 1.8);
  mistLight.position.set(0.15, 2.45, 2.45);
  root.add(mistLight);

  // --- Raft grow-light fixture ---------------------------------------------
  const fixture = buildRaftFixture(root, M);
  const pendant = buildTomatoPendant(root, M);
  const nozzles = buildNozzlePosts(root, M);
  const tracker = buildTrackingPanel(root, M);
  buildPathLights(root, M);
  const halos = buildHalos(root, M);
  const mist = createMistSystem(root, M, state);
  const dust = createDustMotes(root, M);

  // --- Animation state ------------------------------------------------------
  const cur = {
    sun: 1, warm: 1, cool: 0.3, modeBlend: 1, bloom: 0.52,
    raft: 13.5, rack: 8.8, gutter: 8, tomato: 8, console: 5.0, fill: 5.0,
    pink: 1.9, warmGrow: 1.45, coolGrow: 0.48, whiteGrow: 1.62, mintGrow: 1.45,
  };
  const blinkMats = Object.entries(M)
    .filter(([, mat]) => mat && mat.isMaterial && mat.userData && mat.userData.blink)
    .map(([key, mat]) => ({ key, mat, ...mat.userData.blink }));

  const ledBase = { green: 0x63ff96, amber: 0xffb347, orange: 0xff7a3a, red: 0xff4b3e, cyan: 0x5fe2ff, blue: 0x4f7dff, white: 0xfff6e8, mint: 0xa9f2c8 };

  const FILL_DAY = new THREE.Color(0xffdcbe), FILL_NIGHT = new THREE.Color(0x7a97c9);
  const AMB_DAY = new THREE.Color(0xffe2c8), AMB_NIGHT = new THREE.Color(0x6d86ba);

  function update(dt, time) {
    const mode = state.lightMode;
    const isVeg = mode === 'veg';
    const isBloom = mode === 'bloom';
    const isNight = mode === 'night';             // lamps on standby
    const dark = 1 - daylight(state.clock) * (1 - state.storm * 0.55); // outside light
    const k = 1 - Math.exp(-dt * 2.6); // smooth mode transitions

    // Target colour & intensities per lighting recipe.
    const tgt = {
      sun: 1,
      raft: isVeg ? 13.5 : isBloom ? 12.5 : 1.6,
      rack: isVeg ? 9.2 : isBloom ? 7.2 : 0.9,
      gutter: isVeg ? 7.0 : isBloom ? 10.5 : 0.8,
      tomato: isVeg ? 7.0 : isBloom ? 10 : 0.9,
      console: isVeg ? 4.8 : isBloom ? 4.8 : 6.8,
      fill: (isNight ? 1.6 : 5.4) * (1 - dark * 0.45) + (isNight ? (1 - dark) * 3.4 : 0),
      pink: isVeg ? 1.95 : isBloom ? 0.28 : 0.055,
      warmGrow: isVeg ? 1.45 : isBloom ? 2.2 : 0.06,
      coolGrow: isNight ? 2.55 : 0.45 + dark * 1.5,
      whiteGrow: isVeg ? 1.72 : isBloom ? 1.15 : 0.04,
      mintGrow: isVeg ? 1.45 : isBloom ? 1.3 : 0.3,
    };
    for (const key of Object.keys(tgt)) cur[key] += (tgt[key] - cur[key]) * k;
    // Grow spectrum materials (shared with hydroponics strips).
    M.growPink.emissiveIntensity = cur.pink;
    M.growWarm.emissiveIntensity = cur.warmGrow;
    M.growCool.emissiveIntensity = cur.coolGrow;
    M.growWhite.emissiveIntensity = cur.whiteGrow;
    M.growMint.emissiveIntensity = cur.mintGrow;

    // Interior lights.
    const pinkCol = new THREE.Color(0xffa2d2), warmCol = new THREE.Color(0xffb374), coolCol = new THREE.Color(0x7fd8ff);
    const modeCol = isVeg ? pinkCol : isBloom ? warmCol : coolCol;
    raftSpot.intensity = cur.raft;
    raftSpot.color.lerp(modeCol, k * 0.8);
    rackLight.intensity = cur.rack;
    rackLight.color.lerp(isBloom ? warmCol : pinkCol, k * 0.8);
    gutterLight.intensity = cur.gutter;
    gutterLight.color.lerp(isVeg ? new THREE.Color(0xffc79a) : isBloom ? warmCol : coolCol, k * 0.8);
    tomatoLight.intensity = cur.tomato;
    tomatoLight.color.lerp(isBloom ? new THREE.Color(0xffb060) : isVeg ? new THREE.Color(0xffbb88) : coolCol, k * 0.8);
    consoleLight.intensity = cur.console;
    consoleLight.color.set(0x8fe8d8);
    fill.intensity = cur.fill;
    fill.color.copy(FILL_DAY).lerp(FILL_NIGHT, isNight ? dark : dark * 0.25);
    ambient.intensity = 0.16 + dark * 0.08;
    ambient.color.copy(AMB_DAY).lerp(AMB_NIGHT, dark);
    ctx.scene.environmentIntensity = 0.62 - dark * (isNight ? 0.4 : 0.26);

    // Mist boost raises cool scatter around the raft.
    const boost = state.mistBoost ? 1 : 0;
    mistLight.intensity = (isNight ? 2.0 : 2.2) + boost * 4.6;
    mistLight.position.set(-0.9 + Math.sin(time * 0.3) * 0.8, 2.4, 2.45);

    // Blinking tracking LEDs (shared materials used across the whole scene).
    for (const b of blinkMats) {
      const tt = (time * b.speed + b.phase) % 1;
      let env = 0;
      if (tt < b.duty) {
        env = Math.pow(Math.sin(Math.PI * (tt / b.duty)), 0.55);
      }
      // occasional double-flash on amber/red channels
      if (b.key === 'ledRed') {
        const tt2 = (time * 0.42 + b.phase * 0.7) % 1;
        const slowGate = tt2 < 0.22 ? 1 : 0.15;
        env *= slowGate;
      }
      b.mat.emissiveIntensity = b.min + (b.base - b.min) * env * (isNight ? 1.15 : 1.0);
    }

    // Fixture emissive micro-flicker / hum.
    fixture.glowMats.forEach((m, i) => {
      const flick = 0.94 + Math.sin(time * 3.1 + i * 1.7) * 0.035 + Math.sin(time * 8.3 + i) * 0.015;
      m.userData.flicker = flick;
    });
    pendant.bulb.scale.setScalar(0.96 + Math.sin(time * 4.2) * 0.035 + (isBloom ? 0.06 : 0));

    // Halos follow the spectrum and breathing intensity.
    const haloDefs = halos;
    const haloCol = isVeg ? new THREE.Color(0xff86c2) : isBloom ? new THREE.Color(0xffb56b) : new THREE.Color(0x6fd8ff);
    for (const h of haloDefs) {
      let targetOpacity;
      if (h.kind === 'tracker') targetOpacity = isNight ? 0.16 : 0.075;
      else if (h.kind === 'console') targetOpacity = isNight ? 0.17 : 0.085;
      else targetOpacity = isNight ? 0.035 : h.base * (isBloom && h.kind === 'warm' ? 1.25 : 1);
      h.mat.opacity += (targetOpacity - h.mat.opacity) * k;
      if (h.kind === 'raft' || h.kind === 'rack' || h.kind === 'warm') h.mat.color.lerp(haloCol, k * 0.8);
    }

    // Mist, dust, nozzles.
    mist.update(dt, time, state, { isNight, isBloom, isVeg });
    dust.update(dt, time, _tmpColor.set(dark > 0.6 ? 0x9fc5ff : 0xffe2c2));
    for (const n of nozzles) n.userData.tick && n.userData.tick(time, state);
    tracker.update(time, state);
  }

  const _tmpColor = new THREE.Color();

  return {
    group: root,
    update,
    lights: { ambient, fill, raftSpot, rackLight, gutterLight, tomatoLight, consoleLight, mistLight },
    interactive: [fixture.group, pendant.group, ...nozzles].filter((g) => g.userData.interactiveId),
  };
}

// ---------------------------------------------------------------------------
// Suspended LED grow bar over the DWC raft
// ---------------------------------------------------------------------------
function buildRaftFixture(root, M) {
  const g = G.group(root, 'grow-fixture-raft', [-1.32, 4.06, 2.36]);
  G.tagInteractive(g, 'growlights');
  // Housing.
  G.rbox(g, 4.7, 0.13, 0.5, 0.045, M.metalBlack, [0, 0.02, 0], {});
  G.rbox(g, 4.82, 0.07, 0.58, 0.03, M.metalDark, [0, 0.12, 0], {});
  // Cooling fins on top.
  for (let i = 0; i < 9; i += 1) {
    G.box(g, 0.055, 0.1, 0.44, M.metalMid, [-2.0 + i * 0.5, 0.2, 0], {});
  }
  // Orange end caps + serial plates.
  [-2.38, 2.38].forEach((x) => {
    G.rbox(g, 0.14, 0.2, 0.54, 0.035, M.metalOrange, [x, 0.03, 0], {});
    G.cyl(g, 0.03, 0.03, 0.05, M.metalLight, [x + 0.07, 0.03, 0.18], { rot: [0, 0, Math.PI / 2], segments: 8 });
    G.cyl(g, 0.03, 0.03, 0.05, M.metalLight, [x + 0.07, 0.03, -0.18], { rot: [0, 0, Math.PI / 2], segments: 8 });
  });
  G.decal(g, 'GROW-04', 0.72, 0.2, { pos: [1.86, 0.035, 0.256], bg: '#1c1f1d', fg: '#f1e9dd', accent: '#ff7a3a', titleSize: 58, border: false });
  G.decal(g, 'СПЕКТР 450–660', 0.72, 0.2, { pos: [-1.7, 0.035, 0.256], bg: '#1c1f1d', fg: '#ffcf9b', accent: '#ff7a3a', titleSize: 38, border: false });
  // Reflective hood lips.
  G.box(g, 4.55, 0.07, 0.05, M.metalCream, [0, -0.045, 0.26], { rotX: 0.55 });
  G.box(g, 4.55, 0.07, 0.05, M.metalCream, [0, -0.045, -0.26], { rotX: -0.55 });
  // Emissive lens modules: alternating pink/white channels.
  const glowMats = [];
  const mx = [-1.67, -0.56, 0.56, 1.67];
  mx.forEach((x, i) => {
    // dark socket
    G.rbox(g, 0.92, 0.045, 0.36, 0.018, M.plasticDark, [x, -0.055, 0], { cast: false });
    // white core
    G.box(g, 0.78, 0.024, 0.085, M.growWhite, [x, -0.082, 0], { cast: false });
    // pink flanks
    G.box(g, 0.78, 0.024, 0.07, M.growPink, [x, -0.082, 0.125], { cast: false });
    G.box(g, 0.78, 0.024, 0.07, M.growPink, [x, -0.082, -0.125], { cast: false });
    glowMats.push(M.growWhite, M.growPink);
    void i;
  });
  // LED driver boxes and cable chains.
  G.rbox(g, 0.42, 0.15, 0.34, 0.03, M.plasticDark, [2.05, 0.25, 0], {});
  for (let i = 0; i < 3; i += 1) G.box(g, 0.14, 0.022, 0.02, M.ledAmber, [1.96 + i * 0.09, 0.3, 0.12], { cast: false });

  // Hanging rods to a cross-arm under the overhead truss.
  [-1.9, 1.9].forEach((x) => {
    G.cyl(g, 0.022, 0.022, 0.82, M.metalMid, [x, 0.56, 0], { segments: 8 });
    G.cyl(g, 0.05, 0.05, 0.1, M.metalOrange, [x, 0.24, 0], { segments: 10 });
    G.torus(g, 0.055, 0.016, M.metalDark, [x, 0.96, 0], { arc: Math.PI, rotZ: 0 });
    // Horizontal arm reaching back to the truss at z = -1.68 (world z).
    G.box(g, 0.075, 0.075, 0.93, M.metalDark, [x, 0.99, -0.68], {});
    G.box(g, 0.17, 0.13, 0.09, M.metalOrange, [x, 0.99, -1.12], {});
    G.pipe(g, [[x + 0.04, 0.94, -0.2], [x + 0.11, 0.78, 0.1], [x + 0.07, 0.66, 0.26]], 0.016, M.rubber, { cast: false });
  });
  // Fine power cable loop to the left.
  G.pipe(g, [[-2.35, 0.14, 0.1], [-2.7, 0.4, 0.05], [-2.85, 0.82, -0.2], [-2.6, 1.12, -0.6]], 0.022, M.rubber, { cast: false });
  return { group: g, glowMats };
}

// ---------------------------------------------------------------------------
// Industrial pendant lamp over the tomato trellis
// ---------------------------------------------------------------------------
function buildTomatoPendant(root, M) {
  const g = G.group(root, 'tomato-pendant', [4.55, 0, -3.55]);
  G.tagInteractive(g, 'growlights');
  // Arm from the back truss.
  G.pipe(g, [[0, 5.06, -1.39], [0, 5.0, -0.9], [0, 4.96, -0.15]], 0.036, M.metalDark, { cast: true });
  G.rbox(g, 0.18, 0.16, 0.1, 0.03, M.metalOrange, [0, 5.04, -1.39], {});
  // Cable + hook.
  G.cyl(g, 0.018, 0.018, 0.62, M.rubber, [0, 4.65, 0], { segments: 8 });
  G.cyl(g, 0.036, 0.045, 0.12, M.metalMid, [0, 4.34, 0], { segments: 12 });
  // Spun metal shade (open cone with inner warm reflector).
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0xe36d36, metalness: 0.55, roughness: 0.36, side: THREE.DoubleSide, map: M.tex.brushedLight });
  const shadeGeo = new THREE.CylinderGeometry(0.085, 0.4, 0.28, 28, 1, true);
  G.add(g, shadeGeo, shadeMat, [0, 4.25, 0], {});
  G.cyl(g, 0.39, 0.39, 0.025, M.metalCream, [0, 4.12, 0], { openEnded: false, cast: false });
  G.torus(g, 0.4, 0.024, M.metalDark, [0, 4.105, 0], { rotX: Math.PI / 2, radialSeg: 8, tubularSeg: 32 });
  G.torus(g, 0.07, 0.025, M.metalOrange, [0, 4.39, 0], { rotX: Math.PI / 2, radialSeg: 8, tubularSeg: 20 });
  // Emissive bulb.
  const bulb = G.sphere(g, 0.075, M.growWarm, [0, 4.13, 0], { cast: false, widthSeg: 16, heightSeg: 12 });
  const haloMat = new THREE.SpriteMaterial({ map: M.tex.glow, color: 0xffb45e, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, 4.13, 0); halo.scale.set(1.9, 1.9, 1);
  g.add(halo);
  g.userData.halo = halo;
  return { group: g, bulb, halo };
}

// ---------------------------------------------------------------------------
// Slim mist nozzle posts at the raft edge (clickable, open the mist system)
// ---------------------------------------------------------------------------
function buildNozzlePosts(root, M) {
  const posts = [];
  const specs = [
    { base: [-3.82, 0, 1.22], tip: [-3.1, 2.35, 1.95] },
    { base: [0.94, 0, 3.52], tip: [0.55, 2.3, 2.1] },
  ];
  specs.forEach((s, i) => {
    const g = G.group(root, 'mist-nozzle-' + i, s.base);
    G.tagInteractive(g, 'mist');
    G.rbox(g, 0.2, 0.08, 0.2, 0.025, M.metalBlack, [0, 0.04, 0], {});
    G.cyl(g, 0.036, 0.05, 0.22, M.metalDark, [0, 0.16, 0], { segments: 12 });
    G.cyl(g, 0.028, 0.028, 1.85, M.metalMid, [0, 1.08, 0], { segments: 10 });
    // orange height clamps
    G.cyl(g, 0.045, 0.045, 0.06, M.metalOrange, [0, 1.35, 0], { segments: 12 });
    G.cyl(g, 0.045, 0.045, 0.06, M.metalOrange, [0, 0.7, 0], { segments: 12 });
    // curved gooseneck to the nozzle tip (relative to base)
    const tx = s.tip[0] - s.base[0], ty = s.tip[1] - s.base[1], tz = s.tip[2] - s.base[2];
    G.pipe(g, [[0, 2.0, 0], [tx * 0.16, 2.26, tz * 0.16], [tx * 0.52, 2.43, tz * 0.52], [tx * 0.86, ty + 0.08, tz * 0.86], [tx, ty, tz]], 0.034, M.metalTeal, { cast: true });
    // brass nozzle head, angled down
    const head = G.group(g, 'nozzle-head', [tx, ty, tz]);
    G.cone(head, 0.075, 0.13, M.brass, [0, 0, 0], { segments: 14 });
    G.cyl(head, 0.05, 0.06, 0.07, M.metalDark, [0, 0.08, 0], { segments: 12 });
    G.torus(head, 0.062, 0.014, M.copper, [0, 0.01, 0], { rotX: Math.PI / 2, radialSeg: 6, tubularSeg: 18 });
    // tiny droplet glint
    const drop = G.sphere(head, 0.028, M.ice, [0, -0.11, 0], { cast: false, widthSeg: 10, heightSeg: 8 });
    drop.material = M.ice;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.tex.glow, color: 0x8fe7ff, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    halo.position.set(tx, ty - 0.08, tz); halo.scale.set(0.8, 0.8, 1);
    g.add(halo);
    // small tag
    G.decal(g, 'MIST', 0.22, 0.16, { pos: [0.031, 1.52, 0], rot: [0, Math.PI / 2, 0], bg: '#1c2321', fg: '#b7f0ff', accent: '#ff7a3a', titleSize: 52, border: false });
    g.userData.halo = halo;
    g.userData.tick = (time, st) => {
      halo.material.opacity = (st.mistBoost ? 0.46 : 0.24) + Math.sin(time * 2.2 + i) * 0.05;
    };
    posts.push(g);
  });
  return posts;
}

// ---------------------------------------------------------------------------
// Telemetry tracking strip on the front of the right portal post
// ---------------------------------------------------------------------------
function buildTrackingPanel(root, M) {
  const g = G.group(root, 'tracking-panel', [0, 0, 0]);
  const x = 8.21, y = 2.56, z = 1.965;
  G.rbox(g, 0.47, 1.32, 0.09, 0.035, M.metalBlack, [x, y, z - 0.02], {});
  G.rbox(g, 0.4, 1.14, 0.02, 0.01, M.plasticDark, [x, y - 0.02, z + 0.028], { cast: false });
  G.rbox(g, 0.42, 0.18, 0.05, 0.02, M.metalOrange, [x, y + 0.56, z + 0.015], {});
  G.decal(g, 'TRACKING', 0.37, 0.12, { pos: [x, y + 0.56, z + 0.045], bg: '#1b1d1b', fg: '#f1e9dc', accent: '#ff7a3a', titleSize: 54, border: false });
  const ledKeys = ['ledRed', 'ledAmber', 'ledGreen', 'ledCyan', 'ledWhite', 'ledOrange'];
  const rows = [['T°', 'ledAmber'], ['RH', 'ledCyan'], ['pH', 'ledGreen'], ['EC', 'ledWhite'], ['H₂O', 'ledOrange'], ['O₂', 'ledRed']];
  G.decal(g, 'ПАРАМЕТРЫ СРЕДЫ', 0.36, 0.09, { pos: [x, y + 0.42, z + 0.045], bg: '#151918', fg: '#a9f2c8', accent: '#151918', titleSize: 72, border: false });
  rows.forEach(([lab, key], i) => {
    const yy = y + 0.29 - i * 0.115;
    G.box(g, 0.19, 0.068, 0.03, M.metalDark, [x - 0.07, yy, z + 0.04], { cast: false });
    G.decal(g, lab, 0.17, 0.06, { pos: [x - 0.07, yy, z + 0.057], bg: '#242a28', fg: '#efe8dc', accent: '#242a28', titleSize: 62, border: false });
    G.rbox(g, 0.045, 0.055, 0.028, 0.012, M[key], [x + 0.105, yy, z + 0.045], { cast: false });
    G.rbox(g, 0.045, 0.055, 0.028, 0.012, M[key], [x + 0.158, yy, z + 0.045], { cast: false });
    void ledKeys;
  });
  G.box(g, 0.3, 0.014, 0.02, M.growCool, [x, y - 0.49, z + 0.04], { cast: false });
  return {
    update(time, st) {
      // The strip's local status pulse uses its own dedicated small material twins, so it
      // can react to mist/pump events independently of other green/cyan LEDs.
      void time; void st;
    },
  };
}

// ---------------------------------------------------------------------------
// Low night path lights along the left walkway and front apron
// ---------------------------------------------------------------------------
function buildPathLights(root, M) {
  const pts = [[-5.58, 0.04, 0.92], [-5.58, 0.04, 2.08], [-5.58, 0.04, 3.28], [-2.2, 0.04, 5.34], [2.35, 0.04, 5.34], [4.34, 0.04, 5.3]];
  pts.forEach(([x, y, z]) => {
    G.cyl(root, 0.068, 0.084, 0.055, M.metalDark, [x, y, z], { segments: 14 });
    G.sphere(root, 0.046, M.growCool, [x, y + 0.035, z], { cast: false, widthSeg: 12, heightSeg: 8 });
    G.torus(root, 0.062, 0.011, M.metalMid, [x, y + 0.028, z], { rotX: Math.PI / 2, radialSeg: 6, tubularSeg: 18 });
  });
}

// ---------------------------------------------------------------------------
// Soft additive halos near luminous fixtures
// ---------------------------------------------------------------------------
function buildHalos(root, M) {
  const defs = [
    { pos: [-1.32, 3.92, 2.36], scale: [4.5, 1.15, 1], color: 0xff86c2, base: 0.16, kind: 'raft' },
    { pos: [5.85, 2.6, 3.52], scale: [3.2, 0.9, 1], color: 0xffb56b, base: 0.115, kind: 'warm' },
    { pos: [-7.22, 2.9, -2.2], scale: [1.2, 3.6, 1], color: 0xff86c2, base: 0.085, kind: 'rack' },
    { pos: [6.85, 3.05, 0.16], scale: [1.5, 1.05, 1], color: 0x9fffe0, base: 0.11, kind: 'mint' },
    { pos: [0, 2.0, -4.15], scale: [3.4, 2.0, 1], color: 0x8fe8d8, base: 0.085, kind: 'console' },
  ];
  return defs.map((d) => {
    const mat = new THREE.SpriteMaterial({
      map: M.tex.mistSoft, color: d.color, transparent: true, opacity: d.base,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    });
    const s = new THREE.Sprite(mat);
    s.position.set(d.pos[0], d.pos[1], d.pos[2]);
    s.scale.set(d.scale[0], d.scale[1], 1);
    root.add(s);
    return { sprite: s, mat, base: d.base, kind: d.kind };
  });
}

// ---------------------------------------------------------------------------
// Mist: 120 soft billboard puffs that gather over the beds and drift in the lamps
// ---------------------------------------------------------------------------
function createMistSystem(root, M, state) {
  const count = 96;
  const group = G.group(root, 'mist-puffs');
  const nozzles = MIST_NOZZLES;
  const rng = G.rand(904);
  const puffs = [];
  const tintCool = new THREE.Color(0xd7f4ff);
  const tintWarm = new THREE.Color(0xffeadb);
  const tintNight = new THREE.Color(0x9fcfff);
  const tmp = new THREE.Color();

  for (let i = 0; i < count; i += 1) {
    const mat = new THREE.SpriteMaterial({
      map: i % 3 === 0 ? M.tex.mist : M.tex.mistSoft,
      color: 0xe6f5ff, transparent: true, opacity: 0, depthWrite: false,
      blending: THREE.NormalBlending, toneMapped: false, rotation: rng() * TAU,
    });
    const sp = new THREE.Sprite(mat);
    sp.renderOrder = 8;
    group.add(sp);
    const large = i % 6 === 0;
    puffs.push({
      sprite: sp, mat, large,
      emitter: Math.floor(rng() * nozzles.length),
      age: rng() * 6, life: 4.5 + rng() * 4.5,
      seed: rng(), seed2: rng(),
      driftX: (rng() - 0.5) * 0.36, driftZ: (rng() - 0.5) * 0.3,
      rise: 0.06 + rng() * 0.16,
      scale0: large ? 1.2 + rng() * 0.8 : 0.55 + rng() * 0.6,
      scaleGrow: large ? 1.4 : 0.9 + rng() * 0.5,
      peak: large ? 0.06 + rng() * 0.045 : 0.085 + rng() * 0.065,
      rotSpeed: (rng() - 0.5) * 0.25,
    });
  }

  function respawn(p, randomAge = false) {
    p.emitter = Math.floor(rng() * nozzles.length);
    p.age = randomAge ? rng() * p.life * 0.8 : 0;
    p.life = 4.2 + rng() * 4.6;
    p.driftX = (rng() - 0.5) * 0.36;
    p.driftZ = (rng() - 0.5) * 0.3;
    p.rise = 0.06 + rng() * 0.16;
    p.seed = rng(); p.seed2 = rng();
  }

  function update(dt, time, st, palette) {
    const boost = st.mistBoost ? 1 : 0;
    const boostEase = 0.5 + 0.5 * Math.sin(time * 1.1); // breathing when boosted
    for (const p of puffs) {
      p.age += dt * (boost ? 1.25 : 1.0);
      if (p.age >= p.life) respawn(p);
      const f = p.age / p.life;
      const src = nozzles[p.emitter];
      const out = Math.sin(Math.PI * Math.min(1, f * 1.06));
      const env = Math.pow(out, 1.15);
      const spread = p.large ? 1.9 : 1.2;
      const x = src[0] + p.driftX * (0.4 + f * spread) + Math.sin(time * 0.55 + p.seed * 9 + f * 3.2) * 0.24 * (0.3 + f);
      const y = src[1] - 0.28 + f * (0.6 + p.rise * 2.6) + Math.sin(time * 0.8 + p.seed2 * 8) * 0.08;
      const z = src[2] + p.driftZ * (0.4 + f * spread) + Math.cos(time * 0.47 + p.seed * 7 + f * 2.6) * 0.22 * (0.3 + f);
      p.sprite.position.set(x, y, z);
      const sc = p.scale0 + f * p.scaleGrow + (boost ? 0.3 * boostEase : 0);
      p.sprite.scale.set(sc, sc * 0.82, 1);
      p.sprite.material.rotation += dt * p.rotSpeed;
      const peak = p.peak * (boost ? 2.05 : 0.82) * (boost ? 0.9 + 0.2 * boostEase : 1);
      p.mat.opacity = env * peak;
      // gentle tinting by the active spectrum
      if (palette.isNight) tmp.copy(tintNight); else if (palette.isBloom) tmp.copy(tintWarm); else tmp.copy(tintCool);
      p.mat.color.lerp(tmp, 0.08);
    }
  }
  return { update, group };
}

// ---------------------------------------------------------------------------
// Small warm dust motes floating inside the greenhouse
// ---------------------------------------------------------------------------
function createDustMotes(root, M) {
  const count = 110;
  const rng = G.rand(311);
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    pos[i * 3] = -8 + rng() * 16.5;
    pos[i * 3 + 1] = 0.3 + rng() * 4.6;
    pos[i * 3 + 2] = -4.8 + rng() * 10.2;
    vel[i * 3] = (rng() - 0.5) * 0.05;
    vel[i * 3 + 1] = (rng() - 0.2) * 0.045;
    vel[i * 3 + 2] = (rng() - 0.5) * 0.05;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    map: M.tex.dust, color: 0xffe2c2, size: 0.038, sizeAttenuation: true,
    transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  root.add(points);
  function update(dt, time, color) {
    const arr = geo.attributes.position.array;
    for (let i = 0; i < count; i += 1) {
      const j = i * 3;
      arr[j] += (vel[j] + Math.sin(time * 0.35 + i) * 0.02) * dt;
      arr[j + 1] += (vel[j + 1] + Math.sin(time * 0.5 + i * 1.7) * 0.015) * dt;
      arr[j + 2] += (vel[j + 2] + Math.cos(time * 0.31 + i * 0.8) * 0.02) * dt;
      if (arr[j] > 8.4) arr[j] = -8.2; else if (arr[j] < -8.3) arr[j] = 8.3;
      if (arr[j + 1] > 5.0) arr[j + 1] = 0.2; else if (arr[j + 1] < 0.15) arr[j + 1] = 4.9;
      if (arr[j + 2] > 5.5) arr[j + 2] = -4.9; else if (arr[j + 2] < -5.0) arr[j + 2] = 5.4;
    }
    geo.attributes.position.needsUpdate = true;
    mat.color.lerp(color, 0.06);
    mat.opacity = 0.24 + Math.sin(time * 0.7) * 0.05;
  }
  return { update, points };
}
