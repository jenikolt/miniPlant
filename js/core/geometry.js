// MINIPLANT — compact Three.js construction kit.
// Helpers keep world modules declarative: add, box, rbox, cyl, pipe, decal, instanced...

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeDecalTexture, makeBlobShadowTexture, mulberry32 } from './textures.js';

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const rand = (seed = 1) => mulberry32(seed);

// ---------------------------------------------------------------------------
// Scene graph helpers
// ---------------------------------------------------------------------------
export function group(parent, name = 'group', pos = [0, 0, 0]) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(pos[0], pos[1], pos[2]);
  if (parent) parent.add(g);
  return g;
}

export function add(parent, geometry, material, pos = [0, 0, 0], opts = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(pos[0] || 0, pos[1] || 0, pos[2] || 0);
  if (opts.rot) mesh.rotation.set(opts.rot[0] || 0, opts.rot[1] || 0, opts.rot[2] || 0);
  if (opts.rotX !== undefined) mesh.rotation.x = opts.rotX;
  if (opts.rotY !== undefined) mesh.rotation.y = opts.rotY;
  if (opts.rotZ !== undefined) mesh.rotation.z = opts.rotZ;
  if (opts.scale !== undefined) {
    if (Array.isArray(opts.scale)) mesh.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
    else mesh.scale.setScalar(opts.scale);
  }
  if (opts.name) mesh.name = opts.name;
  mesh.castShadow = opts.cast !== undefined ? opts.cast : true;
  mesh.receiveShadow = opts.receive !== undefined ? opts.receive : true;
  if (opts.renderOrder !== undefined) mesh.renderOrder = opts.renderOrder;
  if (opts.userData) Object.assign(mesh.userData, opts.userData);
  if (parent) parent.add(mesh);
  return mesh;
}

export function box(parent, w, h, d, mat, pos = [0, 0, 0], opts = {}) {
  return add(parent, new THREE.BoxGeometry(w, h, d), mat, pos, opts);
}

export function rbox(parent, w, h, d, radius, mat, pos = [0, 0, 0], opts = {}) {
  const r = Math.min(radius, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const geo = new RoundedBoxGeometry(w, h, d, opts.segments || 3, Math.max(0.001, r));
  if (opts.lenUV) geo.attributes.uv.array.forEach((v, i) => { if (i % 2 === 0) geo.attributes.uv.array[i] *= opts.lenUV; });
  return add(parent, geo, mat, pos, opts);
}

export function cyl(parent, radiusTop, radiusBottom, height, mat, pos = [0, 0, 0], opts = {}) {
  const geo = new THREE.CylinderGeometry(
    radiusTop, radiusBottom, height,
    opts.segments || 24, opts.heightSegments || 1, opts.openEnded || false,
    opts.thetaStart || 0, opts.thetaLength || TAU,
  );
  return add(parent, geo, mat, pos, opts);
}

export function cone(parent, radius, height, mat, pos = [0, 0, 0], opts = {}) {
  return add(parent, new THREE.ConeGeometry(radius, height, opts.segments || 20, 1, opts.openEnded || false), mat, pos, opts);
}

export function sphere(parent, radius, mat, pos = [0, 0, 0], opts = {}) {
  return add(parent, new THREE.SphereGeometry(radius, opts.widthSeg || 20, opts.heightSeg || 14), mat, pos, opts);
}

export function torus(parent, radius, tube, mat, pos = [0, 0, 0], opts = {}) {
  return add(parent, new THREE.TorusGeometry(radius, tube, opts.radialSeg || 10, opts.tubularSeg || 32, opts.arc || TAU), mat, pos, opts);
}

export function plane(parent, w, h, mat, pos = [0, 0, 0], opts = {}) {
  return add(parent, new THREE.PlaneGeometry(w, h, opts.segW || 1, opts.segH || 1), mat, pos, opts);
}

export function capsule(parent, radius, length, mat, pos = [0, 0, 0], opts = {}) {
  return add(parent, new THREE.CapsuleGeometry(radius, length, opts.capSeg || 6, opts.radialSeg || 12), mat, pos, opts);
}

export function ring(parent, inner, outer, mat, pos = [0, 0, 0], opts = {}) {
  return add(parent, new THREE.RingGeometry(inner, outer, opts.segments || 32), mat, pos, opts);
}

// Tube along a smooth path through [x,y,z] points. Good for pipes, hoses, vines, cables.
export function pipe(parent, points, radius, mat, opts = {}) {
  const pts = points.map((p) => (p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2])));
  const curve = new THREE.CatmullRomCurve3(pts, opts.closed || false, opts.curveType || 'catmullrom', opts.tension ?? 0.35);
  const segs = opts.segments || Math.max(12, pts.length * 9);
  const geo = new THREE.TubeGeometry(curve, segs, radius, opts.radialSegments || 8, opts.closed || false);
  return add(parent, geo, mat, [0, 0, 0], opts);
}
export const cable = pipe;

// ---------------------------------------------------------------------------
// Instancing / merging
// ---------------------------------------------------------------------------
export function instanced(parent, geometry, material, transforms = [], opts = {}) {
  const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
  const dummy = new THREE.Object3D();
  transforms.forEach((t, i) => {
    dummy.position.set(t.pos[0], t.pos[1], t.pos[2]);
    if (t.rot) dummy.rotation.set(t.rot[0] || 0, t.rot[1] || 0, t.rot[2] || 0);
    if (t.scale === undefined) dummy.scale.set(1, 1, 1);
    else if (Array.isArray(t.scale)) dummy.scale.set(t.scale[0], t.scale[1], t.scale[2]);
    else dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = opts.cast !== undefined ? opts.cast : true;
  mesh.receiveShadow = opts.receive !== undefined ? opts.receive : true;
  mesh.name = opts.name || 'instances';
  if (parent) parent.add(mesh);
  return mesh;
}

export function merge(geometries, useGroups = false) {
  return mergeGeometries(geometries, useGroups);
}

// Bake a list of meshes into one geometry (all must share one material). Returns merged mesh.
export function bake(meshes, material, opts = {}) {
  const geos = [];
  const m4 = new THREE.Matrix4();
  for (const mesh of meshes) {
    mesh.updateMatrix();
    const g = mesh.geometry.clone();
    g.applyMatrix4(mesh.matrix);
    if (!g.attributes.uv) {
      const count = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    geos.push(g);
  }
  const merged = geos.length ? mergeGeometries(geos, false) : new THREE.BufferGeometry();
  geos.forEach((g) => g.dispose());
  return new THREE.Mesh(merged, material);
}

// ---------------------------------------------------------------------------
// Decals & contact shadows
// ---------------------------------------------------------------------------
export function decal(parent, text, width, height, opts = {}) {
  const { pos = [0, 0, 0], rot = [0, 0, 0], ...drawOpts } = opts;
  const tex = makeDecalTexture({ ...(typeof text === 'string' ? { title: text } : text), ...drawOpts });
  const transparent = drawOpts.style === 'sticker' || opts.transparent;
  const mat = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.62, metalness: 0.04, transparent,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: opts.glow ?? 0.12,
  });
  const mesh = add(parent, new THREE.PlaneGeometry(width, height), mat, pos, { rot, cast: false, receive: false, renderOrder: 2 });
  return mesh;
}

let _blobGeo = null;
let _blobMat = null;
export function contactShadow(parent, w, d, pos = [0, 0, 0], opacity = 0.42, rotY = 0) {
  if (!_blobGeo) _blobGeo = new THREE.PlaneGeometry(1, 1);
  if (!_blobMat) {
    _blobMat = new THREE.MeshBasicMaterial({
      map: makeBlobShadowTexture(), color: 0x000000, transparent: true, opacity: 1,
      depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1,
    });
  }
  const mat = _blobMat.clone();
  mat.opacity = opacity;
  const m = add(parent, _blobGeo, mat, [pos[0], pos[1] + 0.012, pos[2]], {
    rot: [-Math.PI / 2, 0, rotY], scale: [w, d, 1], cast: false, receive: false, renderOrder: 1,
  });
  return m;
}

// Recursively tag a group and its children as a clickable interactive object.
export function tagInteractive(object, id, extra = {}) {
  object.userData.interactiveId = id;
  Object.assign(object.userData, extra);
  object.traverse((child) => {
    if (child.isMesh) {
      child.userData.interactiveId = id;
      if (extra.plantId) child.userData.plantId = extra.plantId;
    }
  });
  return object;
}

export function setShadows(object, cast = true, receive = true) {
  object.traverse((child) => {
    if (child.isMesh) { child.castShadow = cast; child.receiveShadow = receive; }
  });
  return object;
}

// Small uppercase stencil label made of thin planes — reusable instrument marking.
export function tickMarks(parent, count, length, mat, opts = {}) {
  const { start = [0, 0, 0], axis = 'x', step = 0.1, rot = [0, 0, 0], size = 0.02 } = opts;
  const g = new THREE.Group();
  for (let i = 0; i < count; i += 1) {
    const long = i % 5 === 0;
    const len = long ? length : length * 0.55;
    const w = size;
    const pos = [...start];
    if (axis === 'x') { pos[0] += i * step; pos[1] += len / 2; }
    else if (axis === 'y') { pos[1] += i * step; pos[0] += len / 2; }
    else { pos[2] += i * step; pos[1] += len / 2; }
    const geo = axis === 'y' ? new THREE.PlaneGeometry(len, w) : new THREE.PlaneGeometry(w, len);
    const m = add(g, geo, mat, pos, { rot, cast: false, receive: false });
    void m;
  }
  if (parent) parent.add(g);
  return g;
}
