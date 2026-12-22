// MINIPLANT — application orchestrator.
// Renderer, camera choreography, world assembly, interactions, state-driven actions and the frame loop.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { LIGHT_MODES, SPECIES, INTERACTIVE } from './config.js';
import { SITES, CAMERA_PRESETS } from './layout.js';
import { formatClock, createState, stepEnvironment, pushLog } from './state.js';
import * as TX from './core/textures.js';
import * as G from './core/geometry.js';
import { createMaterials } from './core/materials.js';
import { audio } from './core/audio.js';
import { registerServiceWorker } from './core/pwa.js';
import { createMars } from './world/mars.js';
import { createHabitat } from './world/habitat.js';
import { createHydroponics } from './world/hydroponics.js';
import { createPlants } from './world/plants.js';
import { createProps } from './world/props.js';
import { createOperations } from './operations.js';
import { createLighting } from './world/lighting.js';
import { createBaked } from './world/baked.js';
import { createDrone } from './world/drone.js';
import { initHUD } from './ui/hud.js';
import { createInteractions } from './ui/interactions.js';

const SITE_BY_ID = new Map(SITES.map((s) => [s.id, s]));
const ZONE_PRIORITY = { raft: 0, gutter: 1, tower: 2, rack: 3, tomato: 4 };
const SCAN_ORDER = [...SITES].sort((a, b) => (ZONE_PRIORITY[a.zone] - ZONE_PRIORITY[b.zone]));
const LIGHT_ORDER = ['veg', 'bloom', 'night'];
const LIGHT_TOAST = {
  veg: 'Спектр: Вегетация · розовый контур',
  bloom: 'Спектр: Цветение · янтарный контур',
  night: 'Дежурный режим · синий контур',
};
const ZONE_NAMES = { rack: 'стеллаж', raft: 'DWC-рафт', gutter: 'NFT-желоба', tower: 'аэро-башня', tomato: 'томатная шпалера' };
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function failBeforeHUD(message) {
  const step = document.getElementById('intro-step');
  const pct = document.getElementById('intro-percent');
  const bar = document.getElementById('intro-bar-fill');
  const btn = document.getElementById('enter-btn');
  if (step) step.textContent = message;
  if (pct) pct.textContent = 'ERR';
  if (bar) { bar.style.width = '100%'; bar.style.background = '#ff6450'; }
  if (btn) btn.disabled = true;
  document.body.classList.remove('is-loading');
}

async function boot() {
  const bootT0 = performance.now();
  const timings = {};
  const canvas = document.getElementById('scene');
  const state = createState();
  const qs = new URLSearchParams(window.location.search);
  // Default: crisp direct HDR pipeline (fast first paint). Add ?bloom=1 for the UnrealBloom cinematic pass.
  const usePost = qs.get('bloom') === '1' && qs.get('post') !== '0';
  const lowPower = qs.get('low') === '1';

  // --- Renderer ---------------------------------------------------------------
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false });
  } catch (err) {
    console.error('[MINIPLANT] WebGL init failed', err);
    failBeforeHUD('WebGL недоступен. Откройте страницу в современном браузере с аппаратным ускорением.');
    return;
  }
  const isHandheld = window.matchMedia('(max-width: 860px), (max-width: 960px) and (max-height: 500px)').matches;
  let pixelRatio = Math.min(window.devicePixelRatio || 1, lowPower ? 1 : isHandheld ? 1.5 : 1.65);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x120c09);
  const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 700);
  camera.position.set(13.8, 10.9, 16.6);

  // --- Controls ---------------------------------------------------------------
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.rotateSpeed = 0.56;
  controls.zoomSpeed = 0.72;
  controls.panSpeed = 0.6;
  controls.screenSpacePanning = true;
  controls.minDistance = 3.6;
  controls.maxDistance = 52;
  controls.minPolarAngle = 0.38;
  controls.maxPolarAngle = 1.555;
  controls.autoRotateSpeed = 0.42;
  controls.target.set(-0.25, 1.95, -0.55);
  controls.enabled = false;

  // --- Post-processing --------------------------------------------------------
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(window.innerWidth, window.innerHeight);
  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), lowPower ? 0.24 : 0.32, 0.55, 0.93);
  const outputPass = new OutputPass();
  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(outputPass);

  // --- Context & world placeholders -------------------------------------------
  const world = { ready: false };
  const ctx = {
    scene, camera, renderer, state, audio, textures: TX, geo: G, materials: null, view: null,
    plants: null, interactiveRoots: [], screens: [], bloomPass, composer,
  };
  G.contactShadow.baked = true;
  let hud = null;
  let interactions = null;
  let materials = null;

  // --- Camera choreography ----------------------------------------------------
  function presetPose(name) {
    const p = CAMERA_PRESETS[name];
    const target = new THREE.Vector3().fromArray(p.target);
    const basePos = new THREE.Vector3().fromArray(p.pos);
    const offset = basePos.clone().sub(target);
    const aspect = camera.aspect;
    if (name === 'mars') {
      // Cinematic window vista: no zoom-out; widen the lens and tuck closer on narrow screens.
      if (aspect < 0.9) {
        const pos = new THREE.Vector3(-3.05, 2.86, -1.6);
        const tgt = new THREE.Vector3(-4.0, 3.55, -22);
        return { pos, target: tgt, fov: 48, offset: pos.clone().sub(tgt) };
      }
      if (aspect < 1.45) {
        const pos = new THREE.Vector3(0.1, 2.74, -0.7);
        const tgt = new THREE.Vector3(-2.1, 3.8, -22);
        return { pos, target: tgt, fov: 44, offset: pos.clone().sub(tgt) };
      }
      return { pos: basePos.clone(), target, fov: p.fov, offset };
    }
    let scale = 1, fov = p.fov;
    if (aspect < 0.74) { scale = 1.52; fov = p.fov + 8; }
    else if (aspect < 1.02) { scale = 1.3; fov = p.fov + 5; }
    else if (aspect < 1.42) { scale = 1.1; fov = p.fov + 2; }
    if (name === 'overview' && aspect < 0.74) {
      target.set(-0.1, 1.8, 0.2);
      offset.set(11.6, 10.0, 18.2).multiplyScalar(1.38);
      fov = 40;
    } else {
      offset.multiplyScalar(scale);
    }
    return { pos: target.clone().add(offset), target, fov, offset };
  }

  function plantPose(site) {
    const [x, y, z] = site.pos;
    let target, offset;
    if (site.zone === 'rack') { target = [x + 0.38, y + 0.16, z]; offset = [3.25, 0.34, 2.55]; }
    else if (site.zone === 'raft') { target = [x, y + 0.26, z]; offset = [1.9, 2.05, 2.85]; }
    else if (site.zone === 'gutter') { target = [x, y + 0.16, z + 0.05]; offset = [2.05, 1.65, 2.65]; }
    else if (site.zone === 'tower') { target = [x, y + 0.2, z]; offset = [2.8, 1.65, 3.55]; }
    else { target = [x, 2.6, z - 0.12]; offset = [2.1, 1.4, 4.95]; }
    const t = new THREE.Vector3(target[0], target[1], target[2]);
    const off = new THREE.Vector3(offset[0], offset[1], offset[2]);
    return { pos: t.clone().add(off), target: t, fov: 34, offset: off };
  }

  function pumpPose() {
    const t = new THREE.Vector3(6.95, 1.15, -2.95);
    const off = new THREE.Vector3(4.25, 2.55, 2.35);
    const aspect = camera.aspect;
    let scale = 1, fov = 36;
    if (aspect < 0.74) { scale = 1.3; fov = 43; }
    else if (aspect < 1.12) { scale = 1.14; fov = 39; }
    off.multiplyScalar(scale);
    return { pos: t.clone().add(off), target: t, fov, offset: off };
  }

  function applyLimits(mode, offset) {
    if (mode === 'mars') {
      controls.enableRotate = false; controls.enableZoom = false; controls.enablePan = false;
      controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity;
      controls.minPolarAngle = 0.12; controls.maxPolarAngle = 2.35;
      return;
    }
    if (mode === 'console' || mode === 'custom') {
      const theta = Math.atan2(offset.x, offset.z);
      controls.enableRotate = true; controls.enableZoom = true; controls.enablePan = false;
      controls.minAzimuthAngle = theta - (mode === 'console' ? 0.95 : 0.62);
      controls.maxAzimuthAngle = theta + (mode === 'console' ? 0.95 : 0.62);
      controls.minPolarAngle = mode === 'console' ? 0.86 : 0.78;
      controls.maxPolarAngle = mode === 'console' ? 1.46 : 1.46;
      return;
    }
    controls.enableRotate = true; controls.enableZoom = true; controls.enablePan = true;
    controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity;
    controls.minPolarAngle = 0.38; controls.maxPolarAngle = 1.555;
  }

  const view = {
    mode: 'overview',
    tween: null,
    userMoved: false,
    startTween(pose, { instant = false, duration = 1.55, mode = 'overview' } = {}) {
      view.mode = mode;
      controls.autoRotate = false;
      controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity;
      controls.minPolarAngle = 0.05; controls.maxPolarAngle = 2.4;
      if (instant) {
        camera.position.copy(pose.pos);
        controls.target.copy(pose.target);
        camera.fov = pose.fov;
        camera.updateProjectionMatrix();
        view.tween = null;
        applyLimits(mode, pose.pos.clone().sub(pose.target));
        controls.update();
        view.userMoved = false;
        return;
      }
      view.tween = {
        t: 0, duration,
        fromPos: camera.position.clone(), fromTarget: controls.target.clone(), fromFov: camera.fov,
        toPos: pose.pos.clone(), toTarget: pose.target.clone(), toFov: pose.fov,
        mode,
      };
      view.userMoved = true;
    },
    goPreset(name, { instant = false, duration = 1.55 } = {}) {
      if (!CAMERA_PRESETS[name]) return;
      state.cameraPreset = name;
      if (name !== 'overview') state.autoRotate = false;
      if (instant && name === 'overview') state.autoRotate = true;
      const pose = presetPose(name);
      view.startTween(pose, { instant, duration, mode: name });
    },
    focusPlant(site, { instant = false } = {}) {
      state.cameraPreset = 'custom';
      state.autoRotate = false;
      view.startTween(plantPose(site), { instant, duration: 1.4, mode: 'custom' });
    },
    focusPump({ instant = false } = {}) {
      state.cameraPreset = 'pump';
      state.autoRotate = false;
      view.startTween(pumpPose(), { instant, duration: 1.5, mode: 'custom' });
    },
    update(dt) {
      if (view.tween) {
        const tw = view.tween;
        tw.t += dt;
        const k = easeInOutCubic(Math.min(1, tw.t / tw.duration));
        camera.position.lerpVectors(tw.fromPos, tw.toPos, k);
        controls.target.lerpVectors(tw.fromTarget, tw.toTarget, k);
        camera.fov = tw.fromFov + (tw.toFov - tw.fromFov) * k;
        camera.updateProjectionMatrix();
        controls.update();
        if (k >= 1) {
          view.tween = null;
          view.userMoved = false;
          applyLimits(tw.mode, tw.toPos.clone().sub(tw.toTarget));
          controls.update();
        }
        return;
      }
      controls.autoRotate = state.autoRotate && view.mode === 'overview' && !document.hidden;
      controls.update();
    },
  };
  ctx.view = view;

  // --- Small DOM / feedback helpers -------------------------------------------
  function showToast(text, tone = 'ok', duration = 2800) { if (hud) hud.toast(text, tone, duration); }
  function hideTooltip() { if (hud) hud.hideTooltip(); }

  // --- Action handlers ---------------------------------------------------------
  function isReady() { return world.ready; }

  function selectInteractive(id) {
    state.selectedKind = 'interactive';
    state.selectedId = id;
    state.selectedSpecies = null;
    state.selectedZone = null;
  }
  const { drainEvents, harvest, patrol, toggleStorm, toggleTime, toggleShell, DEVICE } = createOperations({ state, world, audio, showToast, selectPlant });

  function closeSelection() {
    if (!state.selectedKind) return;
    state.selectedKind = null; state.selectedId = null; state.selectedSpecies = null; state.selectedZone = null;
    audio.click(360);
  }
  function cycleLight() {
    const idx = LIGHT_ORDER.indexOf(state.lightMode);
    const next = LIGHT_ORDER[(idx + 1) % LIGHT_ORDER.length];
    state.lightMode = next;
    const meta = LIGHT_MODES[next];
    pushLog(state, 'Спектр переключён: «' + meta.label + '» · ' + meta.description + '.', 'info');
    showToast(LIGHT_TOAST[next], next === 'bloom' ? 'warn' : next === 'night' ? 'info' : 'ok');
    audio.setMode(next);
    audio.click(next === 'bloom' ? 560 : next === 'night' ? 340 : 660);
  }
  function toggleMist() {
    state.mistBoost = !state.mistBoost;
    const on = state.mistBoost;
    pushLog(state, on ? 'Увлажнитель: туман усилен, целевая влажность 84% RH.' : 'Увлажнитель переведён в дежурный режим.', on ? 'info' : 'ok');
    showToast(on ? 'Туман усилен · RH → 84%' : 'Туман снижен · дежурный режим', on ? 'info' : 'ok');
    audio.mist(on);
  }
  function onPumpFinished() {
    pushLog(state, 'Цикл питания завершён: pH ' + state.env.ph.toFixed(2) + ', EC ' + state.env.ec.toFixed(2) + ' — норма.', 'ok');
    showToast('Питание подано · pH и EC в норме', 'ok');
    audio.notify('ok');
  }
  function startPump() {
    if (state.pumpActive) { showToast('Цикл питания уже идёт · осталось ' + Math.max(1, Math.ceil(state.pumpTimeLeft)) + ' с', 'info'); return; }
    state.pumpActive = true;
    state.pumpTimeLeft = 4.8;
    pushLog(state, 'Запущен цикл питания: насос прокачивает раствор A/B по контурам.', 'info');
    showToast('Цикл питания запущен · дозирование A/B', 'ok');
    audio.pump();
  }
  function focusConsole() {
    state.cameraPreset = 'console';
    state.autoRotate = false;
    view.goPreset('console');
  }
  function focusPump() {
    state.cameraPreset = 'pump';
    state.autoRotate = false;
    view.focusPump();
  }
  function scanSpecies(speciesId) {
    const matches = SCAN_ORDER.filter((s) => s.species === speciesId);
    if (!matches.length) return;
    if (!state.scanCursor) state.scanCursor = {};
    const cur = state.scanCursor[speciesId] === undefined ? -1 : state.scanCursor[speciesId];
    const next = (cur + 1) % matches.length;
    state.scanCursor[speciesId] = next;
    const site = matches[next];
    selectPlant(site.id, { focus: true, announce: true });
  }
  function scanNextOverall() {
    const cur = state.overallScanIndex === undefined ? -1 : state.overallScanIndex;
    const next = (cur + 1) % SCAN_ORDER.length;
    state.overallScanIndex = next;
    selectPlant(SCAN_ORDER[next].id, { focus: true, announce: true });
  }
  function selectPlant(siteId, { focus = false, announce = false } = {}) {
    const site = SITE_BY_ID.get(siteId);
    if (!site) return;
    state.selectedKind = 'plant';
    state.selectedId = site.id;
    state.selectedSpecies = site.species;
    state.selectedZone = site.zone;
    if (focus) view.focusPlant(site);
    world.drone.visit(site, 'scan');
    if (announce) {
      const sp = SPECIES[site.species];
      pushLog(state, 'Сканер: ' + sp.name + ' · готовность ' + Math.floor(state.plants[site.id].growth * 100) + '%, влага ' + Math.round(state.plants[site.id].water * 100) + '% · ' + (ZONE_NAMES[site.zone] || site.zone) + '.', 'info');
      showToast('Сканирование: ' + sp.name + ' · ' + (ZONE_NAMES[site.zone] || ''), 'ok');
      audio.click(700);
    } else {
      audio.click(600);
    }
  }
  function pickInteractive(id) {
    if (id === 'growlights') { selectInteractive('growlights'); cycleLight(); }
    else if (id === 'mist') { selectInteractive('mist'); toggleMist(); }
    else if (id === 'pump') { selectInteractive('pump'); focusPump(); startPump(); }
    else if (id === 'console') { selectInteractive('console'); focusConsole(); audio.click(480); }
    else if (id === 'drone') patrol();
    else if (DEVICE[id]) { selectInteractive(id); DEVICE[id](); }
  }
  function toggleTour() {
    if (!state.autoRotate) {
      state.autoRotate = true;
      if (view.mode !== 'overview') {
        state.cameraPreset = 'overview';
        const pose = presetPose('overview');
        view.startTween(pose, { instant: false, duration: 1.45, mode: 'overview' });
      }
      showToast('Автооблёт включён · камера описывает оранжерею', 'info', 2200);
    } else {
      state.autoRotate = false;
      showToast('Автооблёт остановлен', 'info', 1800);
    }
    audio.click(440);
  }

  function goCamera(name) {
    if (!CAMERA_PRESETS[name]) return;
    state.autoRotate = false;
    view.goPreset(name);
    audio.click(520);
  }

  const actions = {
    onDock(kind) {
      if (!isReady()) return;
      if (kind === 'light') cycleLight();
      else if (kind === 'mist') toggleMist();
      else if (kind === 'pump') pickInteractive('pump');
      else if (kind === 'tour') toggleTour();
      else if (kind === 'storm') toggleStorm();
      else if (kind === 'fast') toggleTime();
      else if (kind === 'shell') toggleShell();
    },
    onTime(hours) { if (isReady()) state.clock = Math.min(86399, Math.max(0, hours * 3600)); },
    onHarvest() { if (isReady() && state.selectedKind === 'plant') harvest(state.selectedId); },
    onCamera(name) {
      if (!isReady()) return;
      goCamera(name);
    },
    async onSoundToggle() {
      try {
        const on = await audio.toggle();
        state.audioOn = on;
        if (on) {
          audio.setMode(state.lightMode);
          showToast('Звук оранжереи включён · вентиляция и контуры', 'info', 2300);
        } else {
          showToast('Звук выключен', 'info', 1600);
        }
      } catch (err) {
        console.warn('[MINIPLANT] audio unavailable', err);
        state.audioOn = false;
        showToast('Звук недоступен в этом браузере', 'warn', 2200);
      }
    },
    onSpecies(id) { if (isReady()) scanSpecies(id); },
    onHotspot(id) {
      if (!isReady()) return;
      if (id === 'scan') { scanNextOverall(); return; }
      pickInteractive(id);
    },
    onClick(target) {
      if (!isReady()) return;
      hideTooltip();
      if (!target) { closeSelection(); return; }
      if (target.kind === 'plant') selectPlant(target.id, { focus: false, announce: false });
      else if (target.kind === 'interactive') pickInteractive(target.id);
    },
    onHover(target, x, y, changed) {
      if (!hud) return;
      if (!target) {
        canvas.classList.remove('is-hovering');
        hud.hideTooltip();
        return;
      }
      canvas.classList.add('is-hovering');
      let label = '', hint = 'клик', accent = '#a9f2c8';
      if (target.kind === 'plant') {
        const site = SITE_BY_ID.get(target.id);
        const sp = site ? SPECIES[site.species] : null;
        if (sp) { label = sp.name + ' · ' + sp.cultivar; accent = sp.color; hint = 'скан'; }
      } else {
        const meta = INTERACTIVE[target.id];
        if (meta) {
          label = meta.name; accent = meta.accent;
          hint = meta.id === 'growlights' ? 'переключить' : meta.id === 'mist' ? (state.mistBoost ? 'снизить' : 'усилить') : meta.id === 'pump' ? 'запустить' : meta.id === 'console' ? 'открыть' : meta.action.toLowerCase();
        }
      }
      if (label) hud.showTooltip({ label, hint, accent, x, y });
      else hud.hideTooltip();
      void changed;
    },
    onPointerDown() { hideTooltip(); canvas.classList.remove('is-hovering'); },
    onCloseSelection() { closeSelection(); },
    onPrimary() {
      if (!isReady()) return;
      if (state.selectedKind === 'plant') {
        const site = SITE_BY_ID.get(state.selectedId);
        if (site) { view.focusPlant(site); audio.click(540); }
        return;
      }
      if (state.selectedKind !== 'interactive') return;
      const id = state.selectedId;
      if (id === 'growlights') cycleLight();
      else if (id === 'mist') toggleMist();
      else if (id === 'pump') { if (state.cameraPreset !== 'pump') focusPump(); startPump(); }
      else if (id === 'console') focusConsole();
      else if (DEVICE[id]) DEVICE[id]();
    },
    onSecondary() {
      if (!isReady()) return;
      if (state.selectedKind === 'plant' && state.selectedSpecies) scanSpecies(state.selectedSpecies);
    },
    onBrand() {
      if (!isReady()) return;
      state.autoRotate = false;
      closeSelection();
      goCamera('overview');
    },
    onIntroDone() { /* reserved for future ambient cues */ },
  };

  // --- HUD first: shows the loading curtain while the world is assembled -------
  hud = initHUD(ctx, actions);

  // --- World assembly ----------------------------------------------------------
  try {
    // Decals are painted once on canvas: the web fonts must be there first.
    if (document.fonts && document.fonts.load) {
      const faces = ["800 40px 'Unbounded'", "600 20px 'JetBrains Mono'", "500 20px 'JetBrains Mono'", "700 20px 'Manrope'"];
      await Promise.race([Promise.all(faces.map((f) => document.fonts.load(f, 'AБЯgя«4'))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
    }
    await nextFrame();
    timings.materialsStart = performance.now();
    materials = createMaterials(renderer);
    timings.materials = Math.round(performance.now() - timings.materialsStart);
    ctx.materials = materials;
    scene.environment = materials.envMap;
    scene.environmentIntensity = 0.6;

    // Habitat first (floor, walls, window, trusses), then Mars, then the living layer.
    let tt = performance.now();
    world.habitat = createHabitat(ctx);
    timings.habitat = Math.round(performance.now() - tt);
    await nextFrame();
    tt = performance.now();
    world.mars = createMars(ctx);
    timings.mars = Math.round(performance.now() - tt);
    await nextFrame();
    tt = performance.now();
    world.hydro = createHydroponics(ctx);
    timings.hydro = Math.round(performance.now() - tt);
    await nextFrame();
    tt = performance.now();
    world.plants = createPlants(ctx);
    timings.plants = Math.round(performance.now() - tt);
    ctx.plants = world.plants;
    ctx.roverMode = () => world.mars.rover.mode;
    await nextFrame();
    tt = performance.now();
    world.props = createProps(ctx);
    timings.props = Math.round(performance.now() - tt);
    await nextFrame();
    tt = performance.now();
    world.baked = createBaked(ctx);
    world.drone = await createDrone(ctx);
    world.lighting = createLighting(ctx);
    timings.lighting = Math.round(performance.now() - tt);
    await nextFrame();

    // Screens returned by the hydro module may be an array or a keyed map.
    const rawScreens = world.hydro && world.hydro.screens;
    ctx.screens = Array.isArray(rawScreens) ? rawScreens : rawScreens ? Object.values(rawScreens) : [];

    // Raycast roots for fixtures (plants use cheap proxies built by interactions).
    const roots = [];
    for (const mod of [world.hydro, world.props, world.lighting, world.mars, world.drone]) {
      const list = mod && Array.isArray(mod.interactive) ? mod.interactive : [];
      for (const obj of list) {
        if (obj && obj.isObject3D && !roots.includes(obj)) roots.push(obj);
      }
    }
    ctx.interactiveRoots = roots;
    await world.baked.ready;
    tt = performance.now();
    interactions = createInteractions(ctx, actions, { fixtureRoots: [...roots, ...world.habitat.walls] });
    timings.interactions = Math.round(performance.now() - tt);

    // Wire OrbitControls so a user drag cancels any running camera tween.
    controls.addEventListener('start', () => {
      if (view.tween) {
        view.tween = null;
        view.userMoved = true;
        applyLimits(view.mode, camera.position.clone().sub(controls.target));
      }
      if (state.autoRotate) {
        state.autoRotate = false;
      }
      if (hud) { hud.hideTooltip(); hud.syncControls(); }
    });

    // Initial camera pose.
    const pose0 = presetPose('overview');
    camera.position.copy(pose0.pos);
    controls.target.copy(pose0.target);
    camera.fov = pose0.fov;
    camera.updateProjectionMatrix();
    applyLimits('overview', pose0.offset);
    controls.enabled = true;
    controls.update();
    view.mode = 'overview';
    state.cameraPreset = 'overview';
    view.userMoved = false;

    world.ready = true;
    timings.assembled = Math.round(performance.now() - bootT0);

    // Warm up shaders while the loading curtain is still animating.
    timings.compileStart = performance.now();
    try {
      if (typeof renderer.compileAsync === 'function') {
        await Promise.race([
          renderer.compileAsync(scene, camera),
          new Promise((resolve) => setTimeout(resolve, 9000)),
        ]);
      }
    } catch (e) { /* compile is a warm-up only */ }
    timings.compiled = Math.round(performance.now() - bootT0);
  } catch (err) {
    console.error('[MINIPLANT] world assembly failed', err);
    if (hud) hud.setError('Не удалось собрать оранжерею: ' + (err && err.message ? err.message : 'неизвестная ошибка'));
    return;
  }

  // --- Resize ------------------------------------------------------------------
  function onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    const cap = lowPower ? 1 : window.matchMedia('(max-width: 860px), (max-width: 960px) and (max-height: 500px)').matches ? 1.5 : 1.65;
    pixelRatio = Math.min(window.devicePixelRatio || 1, cap);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w, h, false);
    if (usePost) { composer.setPixelRatio(pixelRatio); composer.setSize(w, h); }
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!view.userMoved && CAMERA_PRESETS[state.cameraPreset]) {
      const pose = presetPose(state.cameraPreset);
      view.startTween(pose, { instant: true, mode: state.cameraPreset });
    }
    if (hud) { hud.hideTooltip(); hud.update(0, 0); }
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => setTimeout(onResize, 180));

  // --- Keyboard shortcuts ------------------------------------------------------
  window.addEventListener('keydown', (e) => {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (hud && !hud.isIntroDone()) {
      if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); hud.enterNow(); }
      return;
    }
    if (!world.ready) return;
    const onButton = t && (t.tagName === 'BUTTON' || t.tagName === 'A');
    if ((e.code === 'Enter' || e.code === 'Space') && onButton) return;
    switch (e.code) {
      case 'Digit1': goCamera('overview'); break;
      case 'Digit2': goCamera('garden'); break;
      case 'Digit3': goCamera('console'); break;
      case 'Digit4': goCamera('mars'); break;
      case 'Digit5': goCamera('yard'); break;
      case 'KeyT': toggleTime(); break;
      case 'KeyB': toggleStorm(); break;
      case 'KeyG': toggleShell(); break;
      case 'KeyH': actions.onHarvest(); break;
      case 'KeyL': cycleLight(); break;
      case 'KeyM': toggleMist(); break;
      case 'KeyP': startPump(); break;
      case 'KeyR': state.autoRotate = false; goCamera('overview'); break;
      case 'KeyS': actions.onSoundToggle(); break;
      case 'Space': e.preventDefault(); toggleTour(); break;
      case 'Escape': closeSelection(); hideTooltip(); break;
      default: return;
    }
    if (hud) hud.syncControls();
  });

  // --- Fonts & screen refresh ---------------------------------------------------
  let fontsLoaded = false;
  try {
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        fontsLoaded = true;
        timings.fonts = Math.round(performance.now() - bootT0);
        refreshScreens();
      });
    } else {
      fontsLoaded = true;
    }
  } catch (e) { fontsLoaded = true; }
  function refreshScreens() {
    if (!ctx.screens) return;
    for (const s of ctx.screens) {
      if (s && typeof s.draw === 'function') {
        try { s.draw({ env: state.env, lightMode: state.lightMode, clock: formatClock(state), sol: state.sol }); } catch (e) { /* transient redraw */ }
      }
    }
  }

  // --- Main loop ----------------------------------------------------------------
  const clock = new THREE.Clock();
  let elapsed = 0, frames = 0, readyCalled = false;
  timings.animStart = Math.round(performance.now() - bootT0);
  timings.frameLog = [];
  function animate() {
    requestAnimationFrame(animate);
    const rawDt = clock.getDelta();
    const dt = Math.min(rawDt, 0.2);
    elapsed += dt;
    if (timings.frameLog.length < 12) timings.frameLog.push({ at: Math.round(performance.now() - bootT0), raw: Number(rawDt.toFixed(2)), e: Number(elapsed.toFixed(2)), f: frames });

    if (world.ready) {
      const wasPump = state.pumpActive;
      stepEnvironment(state, dt);
      if (wasPump && !state.pumpActive) onPumpFinished();
      drainEvents();
      world.drone.update(dt, elapsed);
      if (world.lighting && world.lighting.update) world.lighting.update(dt, elapsed, state);
      if (world.hydro && world.hydro.update) world.hydro.update(dt, elapsed, state);
      if (world.plants && world.plants.update) world.plants.update(dt, elapsed, state);
      if (world.props && world.props.update) world.props.update(dt, elapsed, state);
      if (world.mars && world.mars.update) world.mars.update(dt, elapsed, state);
      if (world.habitat && world.habitat.update) world.habitat.update(dt, elapsed, state);
    }
    view.update(dt);
    if (hud) hud.update(dt, elapsed);
    if (usePost) composer.render(); else renderer.render(scene, camera);
    frames += 1;

    if (!readyCalled && frames >= 4 && elapsed >= 0.95 && fontsLoaded) {
      readyCalled = true;
      timings.firstReady = Math.round(performance.now() - bootT0);
      hud.setReady();
    } else if (!readyCalled && frames >= 120) {
      // Fonts should never hold the door shut; mark ready after ~2 seconds anyway.
      readyCalled = true;
      hud.setReady();
    }
  }

  // Debug / QA surface.
  window.__MINIPLANT__ = {
    state, ctx, world, view, actions, hud, interactions, camera, scene, renderer, controls, composer,
    pickAt: (x, y) => (interactions ? interactions.pickAt(x, y) : null),
    ready: () => world.ready,
    timings,
  };

  animate();
}

registerServiceWorker();
boot().catch((err) => {
  console.error('[MINIPLANT] fatal', err);
  failBeforeHUD('Ошибка запуска: ' + (err && err.message ? err.message : 'неизвестная ошибка'));
});
