// MINIPLANT — pointer raycasting for interactive fixtures and plant scan proxies.
// Keeps picking cheap: plants use low-poly invisible colliders while fixtures use their real meshes.

import * as THREE from 'three';
import * as G from '../core/geometry.js';
import { SITES, ZONES } from '../layout.js';

export function createInteractions(ctx, actions, opts = {}) {
  const canvas = opts.canvas || ctx.renderer.domElement;
  const camera = ctx.camera;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const roots = [];
  const plantProxies = [];
  let enabled = true;

  // --- Collision proxies for plants (cheap spheres, never actually shaded) --------
  const proxyGroup = G.group(ctx.scene, 'plant-hit-proxies');
  const proxyMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, depthTest: false, colorWrite: false });
  const proxyGeo = new THREE.SphereGeometry(1, 10, 8);
  const cast = ctx.plants && ctx.plants.list ? ctx.plants.list : [];
  for (const plant of cast) {
    const site = plant.site || SITES.find((s) => s.id === plant.id);
    if (!site) continue;
    const [x, y, z] = site.pos;
    let centers;
    if (site.zone === 'tomato') {
      centers = [
        { p: [x, y + 0.55, z], r: 0.36, s: 1.0 },
        { p: [x, y + 1.55, z - 0.1], r: 0.55, s: 1.15 },
        { p: [x, y + 2.55, z - 0.15], r: 0.62, s: 1.25 },
        { p: [x, y + 3.45, z - 0.2], r: 0.5, s: 1.05 },
      ];
    } else if (site.zone === 'raft') {
      centers = [{ p: [x, y + 0.25, z], r: 0.4, s: 1.0 }];
    } else if (site.zone === 'rack') {
      centers = [{ p: [x + 0.02, y + 0.23, z], r: 0.33, s: 0.95 }];
    } else if (site.zone === 'tower') {
      centers = [{ p: [x, y + 0.22, z], r: 0.3, s: 0.9 }];
    } else {
      centers = [{ p: [x, y + 0.22, z], r: 0.33, s: 0.95 }];
    }
    for (const c of centers) {
      // Elongate tomatoes slightly vertically so the entire vine feels clickable.
      const sx = c.r * 0.92, sy = site.zone === 'tomato' ? c.r * 1.25 : c.r * 0.95, sz = c.r * 0.92;
      const mesh = new THREE.Mesh(proxyGeo, proxyMat);
      mesh.position.set(c.p[0], c.p[1], c.p[2]);
      mesh.scale.set(sx, sy, sz);
      mesh.userData.pickKind = 'plant';
      mesh.userData.pickPlantId = plant.id;
      mesh.renderOrder = -10;
      proxyGroup.add(mesh);
      plantProxies.push(mesh);
      roots.push(mesh);
    }
  }
  // Keep a reference on ctx for debug/QA.
  ctx.plantProxies = plantProxies;

  // --- Real meshes for interactive fixtures ---------------------------------------
  const fixtureRoots = [];
  for (const root of (opts.fixtureRoots || [])) {
    if (root && root.isObject3D && !fixtureRoots.includes(root)) fixtureRoots.push(root);
  }
  for (const root of fixtureRoots) roots.push(root);

  function targetFromObject(obj) {
    let o = obj;
    while (o) {
      if (o.userData && o.userData.pickKind === 'plant') {
        return { kind: 'plant', id: o.userData.pickPlantId, species: null };
      }
      if (o.userData && o.userData.interactiveId) {
        // Plants are handled via proxies only; ignore any stray plant tags here.
        if (o.userData.interactiveId === 'plant') return null;
        return { kind: 'interactive', id: o.userData.interactiveId };
      }
      o = o.parent;
    }
    return null;
  }

  function pickAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    raycaster.far = 60;
    const hits = raycaster.intersectObjects(roots, true);
    for (const hit of hits) {
      if (hit.object.userData.occluder) return null; // solid wall in front of the target
      if (!hit.object.visible && !hit.object.userData.pickKind) continue;
      const t = targetFromObject(hit.object);
      if (t) {
        t.point = hit.point;
        t.object = hit.object;
        t.distance = hit.distance;
        return t;
      }
    }
    return null;
  }

  let hoveredKey = '';
  let lastHoverAt = 0;
  let pointer = { x: 0, y: 0 };
  let downInfo = null;
  let isDragging = false;

  function keyOf(t) {
    return t ? t.kind + ':' + t.id : '';
  }

  function setHover(t, x, y) {
    const k = keyOf(t);
    if (k === hoveredKey) {
      if (t) actions.onHover && actions.onHover(t, x, y, false);
      return;
    }
    hoveredKey = k;
    if (actions.onHover) actions.onHover(t, x, y, true);
  }

  function onPointerMove(e) {
    pointer.x = e.clientX; pointer.y = e.clientY;
    if (isDragging || e.pointerType === 'touch') return;
    if (!enabled) return;
    const now = performance.now();
    if (now - lastHoverAt < 48) return;
    lastHoverAt = now;
    const t = pickAt(e.clientX, e.clientY);
    setHover(t, e.clientX, e.clientY);
  }

  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    downInfo = { x: e.clientX, y: e.clientY, t: performance.now(), pointerId: e.pointerId, target: e.target };
    isDragging = true;
    canvas.classList.add('is-dragging');
    setHover(null, e.clientX, e.clientY);
    if (actions.onPointerDown) actions.onPointerDown();
  }

  function onPointerUp(e) {
    if (!downInfo) return;
    const wasDown = downInfo;
    downInfo = null;
    isDragging = false;
    canvas.classList.remove('is-dragging');
    if (e.button !== undefined && e.button !== 0) return;
    if (wasDown.target !== canvas) return;
    const dx = e.clientX - wasDown.x, dy = e.clientY - wasDown.y;
    const moved = Math.hypot(dx, dy);
    const dt = performance.now() - wasDown.t;
    if (moved > 8 || dt > 700) {
      // A drag, not a click. Refresh hover under the cursor after orbit.
      if (enabled) {
        const t = pickAt(e.clientX, e.clientY);
        setHover(t, e.clientX, e.clientY);
      }
      return;
    }
    if (!enabled) return;
    const t = pickAt(e.clientX, e.clientY);
    if (actions.onClick) actions.onClick(t, e.clientX, e.clientY);
  }

  function onPointerLeave() {
    if (isDragging) return;
    setHover(null, 0, 0);
  }

  function onPointerCancel() {
    downInfo = null;
    isDragging = false;
    canvas.classList.remove('is-dragging');
  }

  canvas.addEventListener('pointermove', onPointerMove, { passive: true });
  canvas.addEventListener('pointerdown', onPointerDown, { passive: true });
  canvas.addEventListener('pointerleave', onPointerLeave, { passive: true });
  canvas.addEventListener('pointercancel', onPointerCancel, { passive: true });
  window.addEventListener('pointerup', onPointerUp, true);

  return {
    pickAt,
    setEnabled(v) { enabled = !!v; if (!enabled) setHover(null, 0, 0); },
    get hoveredKey() { return hoveredKey; },
    dispose() {
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('pointerup', onPointerUp, true);
    },
  };
}
