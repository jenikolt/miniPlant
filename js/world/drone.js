// MINIPLANT — «Шмель», the agronomist drone. Modelled in Blender (assets/models/drone.glb, AO in vertex
// colours), flies from its charging dock to any plant, scans, pollinates and picks the crop.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as G from '../core/geometry.js';
import { SITES, DRONE_DOCK } from '../layout.js';
import droneGLB from '../../assets/models/drone.glb';

const CRUISE_Y = 3.42; // clears the tower and stays under the raft lamp
const HOME = new THREE.Vector3(DRONE_DOCK[0], 0.98, DRONE_DOCK[2]);

// Beside the plant as seen from its focus camera, so the drone never hides it.
function hoverPoint(site) {
  const [x, y, z] = site.pos;
  if (site.zone === 'rack') return new THREE.Vector3(x + 0.8, y + 0.32, z - 0.72);
  if (site.zone === 'gutter') return new THREE.Vector3(x - 0.62, y + 0.42, z + 0.6);
  if (site.zone === 'tower') return new THREE.Vector3(x + Math.sin(site.angle - 0.9) * 0.9, y + 0.34, z + Math.cos(site.angle - 0.9) * 0.9);
  if (site.zone === 'tomato') return new THREE.Vector3(x - 0.45, y + 1.95, z + 0.95);
  return new THREE.Vector3(x - 0.55, y + 0.78, z - 0.38);
}

function buildDock(ctx) {
  const M = ctx.materials;
  const g = G.group(ctx.scene, 'drone-dock', DRONE_DOCK);
  G.cyl(g, 0.27, 0.31, 0.05, M.metalBlack, [0, 0.025, 0], { segments: 32 });
  G.cyl(g, 0.055, 0.075, 0.74, M.metalDark, [0, 0.42, 0], { segments: 18 });
  G.cyl(g, 0.062, 0.062, 0.05, M.metalOrange, [0, 0.6, 0], { segments: 18 });
  G.cyl(g, 0.33, 0.24, 0.05, M.metalCream, [0, 0.815, 0], { segments: 36 });
  G.cyl(g, 0.3, 0.3, 0.012, M.rubber, [0, 0.845, 0], { segments: 36 });
  G.torus(g, 0.318, 0.011, M.growCool, [0, 0.842, 0], { rotX: Math.PI / 2, tubularSeg: 48, cast: false });
  for (const sx of [-1, 1]) G.box(g, 0.02, 0.012, 0.22, M.brass, [sx * 0.107, 0.856, 0], { cast: false });
  G.pipe(g, [[0, 0.12, -0.05], [-0.16, 0.03, -0.32], [-0.1, 0.02, -0.9], [0.05, 0.03, -1.62]], 0.016, M.rubber, { cast: false });
  G.decal(g, 'ШМЕЛЬ · АГРОДРОН', 0.34, 0.07, { pos: [0, 0.71, 0.075], bg: '#1c2221', fg: '#f3ede0', accent: '#ffb45e', border: false, glow: 0.3 });
  G.box(g, 0.36, 0.085, 0.012, M.metalDark, [0, 0.71, 0.066], {});
  return g;
}

export async function createDrone(ctx) {
  const { state } = ctx;
  const dock = buildDock(ctx);
  const root = G.group(ctx.scene, 'drone', HOME.toArray());
  const body = G.group(root, 'drone-body');
  const gltf = await new GLTFLoader().parseAsync(droneGLB.buffer.slice(droneGLB.byteOffset, droneGLB.byteOffset + droneGLB.byteLength), '');
  body.add(gltf.scene);
  const fans = [];
  gltf.scene.traverse((o) => {
    if (o.name.startsWith('fan')) fans.push(o);
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
  });
  G.tagInteractive(root, 'drone');
  G.tagInteractive(dock, 'drone');

  // Scan beam: open cone, apex at the lens, plus a sweeping ring.
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x8fffd0, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const beamGeo = new THREE.CylinderGeometry(0.012, 0.24, 1, 28, 1, true).translate(0, -0.5, 0);
  const beam = G.add(ctx.scene, beamGeo, beamMat, [0, 0, 0], { cast: false, receive: false, renderOrder: 9 });
  const ringMat = beamMat.clone();
  const ring = G.add(ctx.scene, new THREE.TorusGeometry(1, 0.03, 6, 40).rotateX(Math.PI / 2), ringMat, [0, 0, 0], { cast: false, receive: false, renderOrder: 9 });
  const DOWN = new THREE.Vector3(0, -1, 0);

  let path = null, t = 0, dur = 1, phase = 'dock', timer = 0, spin = 0, idle = 0, job = null;
  const prev = root.position.clone(), vel = new THREE.Vector3(), look = new THREE.Vector3();
  let yaw = 0, patrolIndex = 7;

  function flyTo(p) {
    const a = root.position.clone();
    const dist = Math.hypot(p.x - a.x, p.z - a.z);
    const pts = [a];
    if (dist > 0.9) {
      const y = Math.max(a.y, p.y, CRUISE_Y);
      pts.push(new THREE.Vector3(G.lerp(a.x, p.x, 0.12), y, G.lerp(a.z, p.z, 0.12)), new THREE.Vector3(G.lerp(a.x, p.x, 0.9), y, G.lerp(a.z, p.z, 0.9)));
    }
    pts.push(p.clone());
    path = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    t = 0; dur = G.clamp(path.getLength() / 4.2, 0.6, 3.4); phase = 'fly'; idle = 0;
  }
  function finishJob() {
    const j = job; job = null;
    if (j && j.done) j.done();
  }

  // kind: 'scan' | 'harvest' | 'patrol'. A new order always completes the previous one first.
  function visit(site, kind = 'scan', done = null) {
    finishJob();
    job = { site, kind, done };
    flyTo(hoverPoint(site));
  }
  function home() { finishJob(); flyTo(HOME); job = { kind: 'home' }; }

  function update(dt, time) {
    const airborne = phase !== 'dock';
    spin += ((airborne ? 46 : 0) - spin) * (1 - Math.exp(-dt * (airborne ? 5 : 1.6)));
    fans.forEach((f, i) => { f.rotation.y += spin * dt * (i % 3 === 0 ? 1 : -1); });

    let beamK = 0;
    if (phase === 'fly') {
      t = Math.min(1, t + dt / dur);
      root.position.copy(path.getPoint(G.smoothstep(0, 1, t)));
      if (t >= 1) {
        if (job && job.kind === 'home') { phase = 'dock'; job = null; idle = 0; }
        else { phase = 'work'; timer = job && job.kind === 'harvest' ? 1.1 : 2.4; }
      }
    } else if (phase === 'work') {
      timer -= dt; beamK = 1;
      if (timer <= 0) { phase = 'hover'; idle = 0; finishJob(); }
    } else {
      idle += dt;
      if (phase === 'hover' && idle > 9) home();
      if (phase === 'dock' && idle > 26 && !state.selectedKind && !document.hidden) {
        patrolIndex = (patrolIndex + 11) % SITES.length;
        visit(SITES[patrolIndex], 'patrol');
      }
    }
    state.dronePhase = phase;

    // Attitude: bank into the motion, nose toward the subject.
    if (dt > 0) vel.lerp(prev.clone().subVectors(root.position, prev).divideScalar(dt), 1 - Math.exp(-dt * 6));
    prev.copy(root.position);
    const site = job && job.site;
    if (site) look.set(site.pos[0], 0, site.pos[2]); else look.set(root.position.x, 0, root.position.z + 1);
    const wantYaw = Math.atan2(look.x - root.position.x, look.z - root.position.z);
    if (site || (job && job.kind === 'home')) yaw += Math.atan2(Math.sin(wantYaw - yaw), Math.cos(wantYaw - yaw)) * (1 - Math.exp(-dt * 4));
    root.rotation.y = yaw;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const fwd = vel.x * s + vel.z * c, side = vel.x * c - vel.z * s;
    body.rotation.x = G.clamp(fwd * 0.09, -0.35, 0.35);
    body.rotation.z = G.clamp(-side * 0.09, -0.35, 0.35);
    body.position.y = airborne ? Math.sin(time * 2.1) * 0.018 : 0;

    beamMat.opacity += (beamK * 0.2 - beamMat.opacity) * (1 - Math.exp(-dt * 9));
    beam.visible = ring.visible = beamMat.opacity > 0.004;
    if (beam.visible && site) {
      const from = root.position.clone(); from.y -= 0.08;
      const to = new THREE.Vector3(site.pos[0], site.pos[1] + (site.zone === 'tomato' ? 1.3 : 0.1), site.pos[2]);
      const d = to.sub(from), len = d.length();
      beam.position.copy(from); beam.quaternion.setFromUnitVectors(DOWN, d.normalize()); beam.scale.set(1, len, 1);
      const k = 0.55 + 0.45 * Math.sin(time * 4.6);
      ring.position.copy(from).addScaledVector(d, len * k); ring.quaternion.copy(beam.quaternion); ring.scale.setScalar(0.02 + 0.235 * k);
    }
    ringMat.opacity = beamMat.opacity * 3.2;
  }

  return { group: root, dock, update, visit, home, interactive: [root, dock], get phase() { return phase; } };
}
