// MINIPLANT — everything that moves outside: wind-blown dust, the rover sortie, the dust devil.

import * as THREE from 'three';
import { TAU, clamp, lerp } from '../core/geometry.js';
import { makeTexture, mulberry32 } from '../core/textures.js';
import { terrainHeightAt, roverRoute } from './mars-terrain.js';

// ---------------------------------------------------------------------------
// Wind-blown dust — 150 additive motes in one draw call, animated in the shader
// ---------------------------------------------------------------------------
const DUST_VERT = [
  'attribute float aSeed; attribute float aSize;',
  'uniform float uTime;',
  'varying float vA;',
  'void main() {',
  '  vec3 p = position;',
  '  float t = uTime;',
  '  p.x += sin(t * 0.11 + aSeed * 23.0) * 3.4 + sin(t * 0.37 + aSeed * 9.0) * 0.7;',
  '  p.y += sin(t * 0.42 + aSeed * 31.0) * 0.35 + sin(t * 0.19 + aSeed * 5.0) * 0.3;',
  '  p.z += cos(t * 0.16 + aSeed * 17.0) * 2.2;',
  '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
  '  gl_Position = projectionMatrix * mv;',
  '  float d = max(1.0, -mv.z);',
  '  gl_PointSize = clamp(aSize * 520.0 / d, 1.0, 20.0);',
  '  float tw = 0.35 + 0.65 * (0.5 + 0.5 * sin(t * (0.6 + aSeed * 1.7) + aSeed * 40.0));',
  '  vA = tw * smoothstep(0.8, 3.0, d) * (1.0 - smoothstep(34.0, 48.0, d));',
  '}',
].join('\n');
const DUST_FRAG = [
  'uniform vec3 uColor; uniform float uOpacity; varying float vA;',
  'void main() {',
  '  float r = length(gl_PointCoord - 0.5);',
  '  float a = 1.0 - smoothstep(0.06, 0.5, r);',
  '  gl_FragColor = vec4(uColor, a * vA * uOpacity);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

export function buildDust() {
  const N = 160;
  const rng = mulberry32(5512);
  const pos = new Float32Array(N * 3), seed = new Float32Array(N), size = new Float32Array(N);
  for (let i = 0; i < N; i += 1) {
    pos[i * 3] = -23 + rng() * 46;
    pos[i * 3 + 1] = -0.4 + Math.pow(rng(), 1.5) * 7.6;
    pos[i * 3 + 2] = -27 + rng() * 37;
    seed[i] = rng();
    size[i] = 0.07 + Math.pow(rng(), 2) * 0.26;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color('#ffd6ac') }, uOpacity: { value: 0.55 } },
    vertexShader: DUST_VERT, fragmentShader: DUST_FRAG,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const points = new THREE.Points(geo, mat);
  points.name = 'mars-dust';
  points.frustumCulled = false;
  points.renderOrder = 7;
  return { points, mat };
}

// Reverses out along its own ruts, samples the far dune and drives back.
export function createRoverTrip(rover) {
  const route = roverRoute(), LEN = route.getLength(), FAR = 0.8;
  const p0 = rover.group.position.clone(), yaw0 = rover.group.rotation.y;
  const p = new THREE.Vector3(), tan = new THREE.Vector3();
  let u = 0, mode = 'park', wait = 0, speed = 0;
  return {
    get mode() { return mode; },
    get position() { return rover.group.position; },
    start() { if (mode !== 'park') return false; mode = 'out'; return true; },
    update(dt, state) {
      if (mode === 'park') return;
      const rate = state.timeFast ? 3 : 1;
      if (mode === 'sample') {
        wait -= dt * rate; speed = 0;
        if (wait <= 0) mode = 'back';
      } else {
        const left = (mode === 'out' ? FAR - u : u) * LEN;
        const want = Math.min(3.2, 0.35 + left * 0.8, speed + dt * 2);
        speed = want;
        u = clamp(u + ((mode === 'out' ? 1 : -1) * speed * rate * dt) / LEN, 0, FAR);
        rover.wheels.forEach((w) => { w.rotation.x -= ((mode === 'out' ? 1 : -1) * speed * rate * dt) / 0.4; });
        if (mode === 'out' && u >= FAR) { mode = 'sample'; wait = 3.5; }
        if (mode === 'back' && u <= 0) { mode = 'park'; speed = 0; state.events.push({ type: 'roverBack' }); }
      }
      route.getPointAt(u, p); route.getTangentAt(u, tan);
      const k = clamp(u * 14, 0, 1), blend = k * k * (3 - 2 * k);
      const x = lerp(p0.x, p.x, blend), z = lerp(p0.z, p.z, blend);
      const yaw = lerp(yaw0, Math.atan2(-tan.x, -tan.z), blend);
      const s = Math.sin(yaw), c = Math.cos(yaw);
      const front = terrainHeightAt(x + s * 1.1, z + c * 1.1), rear = terrainHeightAt(x - s * 1.1, z - c * 1.1);
      const left_ = terrainHeightAt(x + c * 0.87, z - s * 0.87), right = terrainHeightAt(x - c * 0.87, z + s * 0.87);
      rover.group.position.set(x, (front + rear) / 2, z);
      rover.group.rotation.set(Math.atan2(rear - front, 2.2), yaw, Math.atan2(left_ - right, 1.74), 'YXZ');
    },
  };
}

// Afternoon dust devil wandering between the mesas.
export function buildDustDevil() {
  const N = 420, rng = mulberry32(77);
  const seeds = Array.from({ length: N }, () => [rng(), rng() * TAU, 0.7 + rng() * 0.6]);
  const pos = new Float32Array(N * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: 0xe0a273, size: 0.75, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true });
  mat.map = makeTexture(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false; points.name = 'dust-devil';
  return {
    points,
    update(dt, time, strength) {
      mat.opacity += (0.2 * strength - mat.opacity) * (1 - Math.exp(-dt));
      points.visible = mat.opacity > 0.01;
      if (!points.visible) return;
      const cx = 4 + Math.sin(time * 0.031) * 17, cz = -50 + Math.cos(time * 0.043) * 9, y0 = terrainHeightAt(cx, cz);
      for (let i = 0; i < N; i += 1) {
        const [h0, a0, k] = seeds[i];
        const h = (h0 + time * 0.045 * k) % 1, a = a0 + time * (3.4 - h * 1.8) * k, r = (0.35 + 1.9 * h * h) * k;
        pos[i * 3] = cx + Math.cos(a) * r + Math.sin(time * 0.5 + h * 3) * h * 1.2;
        pos[i * 3 + 1] = y0 + h * 13;
        pos[i * 3 + 2] = cz + Math.sin(a) * r;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

