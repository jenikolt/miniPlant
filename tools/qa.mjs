// MINIPLANT — automated browser QA + gallery screenshots.
// Run: node tools/qa.mjs              (HTTP flow; auto-starts server if needed)
//      node tools/qa.mjs --file       (same flow against file://index.html; no server)
//      node tools/qa.mjs --standalone (same flow against file://miniplant-standalone.html)
// Desktop, simulation and mobile flows run at the same time in separate contexts.
//      node tools/qa.mjs --layout     (layout-only check at QA_W x QA_H, set QA_PREFIX)
// Set QA_NOSHOT=1 to skip screenshot files. Requires Chrome/Edge installed.
import { chromium } from 'playwright-core';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'screenshots');
await mkdir(SHOTS, { recursive: true });
const FILE_FLAG = process.argv.includes('--file');
const STANDALONE_FLAG = process.argv.includes('--standalone');
let BASE_URL = process.env.QA_URL || 'http://127.0.0.1:4173/';
if (FILE_FLAG) BASE_URL = pathToFileURL(path.join(ROOT, 'index.html')).href;
if (STANDALONE_FLAG) BASE_URL = pathToFileURL(path.join(ROOT, 'miniplant-standalone.html')).href;
const IS_FILE = BASE_URL.startsWith('file:');
const NO_SHOTS = process.env.QA_NOSHOT === '1';
const REPORT_NAME = FILE_FLAG ? 'qa-file-report.json' : STANDALONE_FLAG ? 'qa-standalone-report.json' : 'qa-report.json';
const LAYOUT_ONLY = process.argv.includes('--layout');
const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
const CHROME = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!CHROME) { console.error('Chrome/Edge not found. Set CHROME_PATH to a Chromium-based browser.'); process.exit(2); }
const report = { startedAt: new Date().toISOString(), url: BASE_URL, checks: [], failures: [], consoleErrors: [], pageErrors: [], requestsFailed: [], data: {} };

// Start the bundled static server automatically if the page is not reachable.
let ownServer = null;
async function ensureServer() {
  if (IS_FILE) return; // file:// needs no server
  try { const res = await fetch(BASE_URL); if (res.ok) return; } catch (e) { /* not running */ }
  console.log('Starting bundled server on :4173 ...');
  const port = new URL(BASE_URL).port || '4173';
  ownServer = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: port }, stdio: 'ignore' });
  for (let i = 0; i < 40; i += 1) {
    await new Promise((r) => setTimeout(r, 150));
    try { const res = await fetch(BASE_URL); if (res.ok) return; } catch (e) { /* retry */ }
  }
  throw new Error('Could not start server at ' + BASE_URL);
}
await ensureServer();
const shutdown = () => { try { if (ownServer) ownServer.kill(); } catch (e) { /* ignore */ } };
process.on('exit', shutdown);

function check(name, ok, detail = '') {
  report.checks.push({ name, ok: !!ok, detail });
  if (!ok) { report.failures.push(name + (detail ? ' — ' + detail : '')); console.log('  FAIL  ' + name + (detail ? ' — ' + detail : '')); }
  else console.log('  ok    ' + name + (detail ? ' — ' + detail : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'],
});

function wire(page, tag) {
  page.setDefaultTimeout(8000); // a blocked click fails fast
  page.on('console', (m) => {
    if (m.type() === 'error') report.consoleErrors.push(tag + ': ' + m.text());
  });
  page.on('pageerror', (e) => report.pageErrors.push(tag + ': ' + e.message));
  page.on('requestfailed', (r) => report.requestsFailed.push(tag + ': ' + r.url() + ' ' + (r.failure()?.errorText || '')));
  page.on('response', (r) => { if (r.status() >= 400) report.requestsFailed.push(tag + ': HTTP ' + r.status() + ' ' + r.url()); });
}

async function waitReady(page) {
  await page.waitForFunction(() => window.__MINIPLANT__ && window.__MINIPLANT__.ready && window.__MINIPLANT__.ready(), null, { timeout: 60000 });
  await page.waitForFunction(() => { const el = document.getElementById('intro'); return el && el.classList.contains('is-done'); }, null, { timeout: 20000 });
  await sleep(600);
}

async function grab(page, name) {
  if (NO_SHOTS) return;
  await page.screenshot({ path: path.join(SHOTS, name + '.png') });
  console.log('  shot  ' + name + '.png');
}

async function state(page) {
  return page.evaluate(() => {
    const M = window.__MINIPLANT__;
    const s = M.state;
    return {
      lightMode: s.lightMode, mistBoost: s.mistBoost, pumpActive: s.pumpActive, autoRotate: s.autoRotate,
      audioOn: s.audioOn, selectedKind: s.selectedKind, selectedId: s.selectedId, selectedSpecies: s.selectedSpecies,
      cameraPreset: s.cameraPreset, env: { ...s.env }, log: s.log.map((l) => l.text),
      camera: M.camera.position.toArray().map((v) => Number(v.toFixed(2))), target: M.controls.target.toArray().map((v) => Number(v.toFixed(2))),
      introDone: document.getElementById('intro')?.classList.contains('is-done'),
    };
  });
}

async function cameraSettled(page) {
  await page.waitForFunction(() => { const M = window.__MINIPLANT__; return M.view && M.view.tween === null; }, null, { timeout: 6000 }).catch(() => {});
  await sleep(250);
}

// =============================================================================
// Layout / screenshot pass (used for 1280x720 and similar checks)
// =============================================================================
if (LAYOUT_ONLY) {
  const W = Number(process.env.QA_W || 1280), H = Number(process.env.QA_H || 720), prefix = process.env.QA_PREFIX || 'layout';
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); wire(page, prefix);
  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
  await waitReady(page);
  await grab(page, prefix + '-overview');
  const metrics = await page.evaluate(() => {
    const r = (sel) => { const el = document.querySelector(sel); if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), bottom: Math.round(b.bottom), right: Math.round(b.right) }; };
    const vis = (sel) => { const el = document.querySelector(sel); if (!el) return false; const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0.05; };
    return {
      vw: innerWidth, vh: innerHeight, docW: document.documentElement.scrollWidth, docH: document.documentElement.scrollHeight,
      leftRail: r('.rail--left'), rightRail: r('.rail--right'), dock: r('.dock'), hero: r('.hero'), telemetry: r('.telemetry'), journal: r('.journal'),
      inspector: r('.inspector'), catalogue: r('.catalogue'), topbar: r('.topbar'), hint: r('.controls-hint'),
      visible: { hero: vis('.hero'), journal: vis('.journal'), catalogue: vis('.catalogue'), hint: vis('.controls-hint'), telemetry: vis('.telemetry'), inspector: vis('.inspector') },
    };
  });
  report.data.layout = metrics; report.data.state = await state(page);
  console.log('LAYOUT ' + JSON.stringify(metrics));
  check('no horizontal document overflow', metrics.docW <= metrics.vw + 1, metrics.docW + ' vs ' + metrics.vw);
  check('dock inside viewport', metrics.dock.x >= 0 && metrics.dock.right <= metrics.vw + 1 && metrics.dock.bottom <= metrics.vh + 1, JSON.stringify(metrics.dock));
  if (metrics.visible.inspector) check('inspector does not overlap dock', metrics.inspector.bottom <= metrics.dock.y + 1, metrics.inspector.bottom + ' vs ' + metrics.dock.y);
  await page.close(); await ctx.close();
  await browser.close();
  report.finishedAt = new Date().toISOString();
  await writeFile(path.join(SHOTS, prefix + '-report.json'), JSON.stringify(report, null, 2));
  console.log('\nLayout checks: ' + report.checks.filter((c) => c.ok).length + '/' + report.checks.length + ' passed; console errors ' + report.consoleErrors.length + ', page errors ' + report.pageErrors.length);
  if (report.consoleErrors.length) console.log(report.consoleErrors.join('\n'));
  if (report.pageErrors.length) console.log(report.pageErrors.join('\n'));
  shutdown();
  process.exit(report.failures.length || report.consoleErrors.length || report.pageErrors.length ? 1 : 0);
}

// =============================================================================
// Full desktop scenario
// =============================================================================
async function desktopFlow() {
console.log('\n=== DESKTOP 1440x900 ===');
const dctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await dctx.newPage(); wire(page, 'desktop');
  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await waitReady(page);

const info = await page.evaluate(() => {
  const M = window.__MINIPLANT__;
  let meshes = 0, lights = 0; M.scene.traverse((o) => { if (o.isMesh) meshes += 1; if (o.isLight) lights += 1; });
  const gl = M.renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  return {
    plants: M.world.plants?.list?.length, hydroSites: M.ctx.screens?.length, meshes, lights,
    drawCalls: M.renderer.info.render.calls, triangles: M.renderer.info.render.triangles,
    geometries: M.renderer.info.memory.geometries, textures: M.renderer.info.memory.textures,
    renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'n/a',
    hotspots: document.querySelectorAll('.hotspot').length,
    speciesButtons: document.querySelectorAll('.species-btn').length,
    interactives: M.ctx.interactiveRoots.length,
    canvas: (() => { const b = M.renderer.domElement.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; })(),
    introDone: document.getElementById('intro').classList.contains('is-done'),
  };
});
report.data.initial = info;
console.log('INFO ' + JSON.stringify(info));
check('world ready and intro dismissed', info.introDone);
check('45 plants planted', info.plants === 45, 'got ' + info.plants);
check('9 hotspots rendered', info.hotspots === 9, 'got ' + info.hotspots);
check('9 species buttons rendered', info.speciesButtons === 9, 'got ' + info.speciesButtons);
check('three screens registered', info.hydroSites === 3, 'got ' + info.hydroSites);
check('no page errors during boot', report.pageErrors.length === 0, report.pageErrors.join(' | '));
const fps = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); function f() { n += 1; if (performance.now() - t0 < 1200) requestAnimationFrame(f); else res(Math.round(n * 1000 / (performance.now() - t0))); } requestAnimationFrame(f); }));
report.data.fps = fps; console.log('  fps   ' + fps + ' (headless Chrome)');

await grab(page, '01-overview');

// --- Raycast: hover + click a living plant through the actual canvas ----------
const hit = await page.evaluate(() => {
  const M = window.__MINIPLANT__;
  const candidates = ['raft-1-1', 'raft-0-1', 'raft-1-3', 'raft-0-3', 'raft-1-0', 'rack-1-0', 'gutter-low-0'];
  for (const id of candidates) {
    const item = M.ctx.plants.byId.get(id); if (!item) continue;
    const p = item.site.pos;
    for (const off of [0.26, 0.2, 0.32]) {
      const v = M.camera.position.clone().set(p[0], p[1] + off, p[2] + 0.06).project(M.camera);
      const x = (v.x * 0.5 + 0.5) * innerWidth, y = (-v.y * 0.5 + 0.5) * innerHeight;
      if (x < 30 || x > innerWidth - 30 || y < 100 || y > innerHeight - 110) continue;
      const el = document.elementFromPoint(x, y);
      if (el !== M.renderer.domElement) continue;
      const pick = M.pickAt(x, y);
      if (pick && pick.kind === 'plant') return { x: Math.round(x), y: Math.round(y), pickId: pick.id, wanted: id };
    }
  }
  return null;
});
check('raycast finds a plant through canvas', !!hit, JSON.stringify(hit));
if (hit) {
  await page.mouse.move(hit.x, hit.y); await sleep(450);
  const tip = await page.evaluate(() => ({ vis: document.getElementById('hover-tip').classList.contains('is-visible'), text: document.getElementById('hover-tip-text').textContent, hint: document.getElementById('hover-tip-hint').textContent }));
  check('hover tooltip appears for plant', tip.vis && tip.text.length > 3, JSON.stringify(tip));
  await page.mouse.click(hit.x, hit.y); await sleep(700);
  let st = await state(page);
  check('click on canvas plant selects it', st.selectedKind === 'plant' && st.selectedId === hit.pickId, JSON.stringify({ sel: st.selectedId, pick: hit.pickId }));
  await grab(page, '02-plant-click');
  const card = await page.locator('#inspector-body h2').textContent();
  check('plant card shows species name', !!card && card.length > 3, card || '');
  await page.locator('[data-action="close"]').click(); await sleep(450);
  st = await state(page);
  check('close button clears selection', st.selectedKind === null);
}

// --- Mist + humidity response -------------------------------------------------
const envBefore = (await state(page)).env;
await page.locator('[data-hotspot="mist"]').click(); await sleep(3200);
let st = await state(page);
check('mist hotspot enables boost + selects system', st.mistBoost === true && st.selectedId === 'mist' && st.selectedKind === 'interactive', JSON.stringify({ mist: st.mistBoost, sel: st.selectedId }));
check('humidity rises under mist', st.env.humidity > envBefore.humidity + 3, envBefore.humidity.toFixed(1) + ' -> ' + st.env.humidity.toFixed(1));
await grab(page, '03-mist-boost');
await page.locator('[data-dock="mist"]').click(); await sleep(700);
check('dock mist toggles boost off', (await state(page)).mistBoost === false);

// --- Spectrum modes -----------------------------------------------------------
await page.locator('[data-dock="light"]').click(); await sleep(1900);
st = await state(page);
check('light cycles to bloom', st.lightMode === 'bloom', st.lightMode);
await grab(page, '04-bloom');
await page.locator('[data-dock="light"]').click(); await sleep(1900);
st = await state(page);
check('light cycles to night', st.lightMode === 'night', st.lightMode);
await grab(page, '05-night');
await page.locator('[data-dock="light"]').click(); await sleep(1500);
st = await state(page);
check('light cycles back to veg', st.lightMode === 'veg', st.lightMode);

// --- Pump cycle ---------------------------------------------------------------
await page.locator('[data-dock="pump"]').click(); await cameraSettled(page); await sleep(500);
st = await state(page);
check('pump starts via dock and frames the station', st.pumpActive === true && st.selectedId === 'pump' && st.cameraPreset === 'pump', JSON.stringify({ cam: st.cameraPreset, sel: st.selectedId }));
await grab(page, '06-pump-cycle');
const t0 = Date.now();
await page.waitForFunction(() => !window.__MINIPLANT__.state.pumpActive, null, { timeout: 14000 }).catch(() => {});
await sleep(500);
st = await state(page);
report.data.pumpSeconds = Number(((Date.now() - t0) / 1000).toFixed(1));
check('pump cycle completes and writes journal', st.pumpActive === false && st.log.some((l) => l.includes('Цикл питания завершён')), 'took ' + report.data.pumpSeconds + 's');

// --- Camera presets -----------------------------------------------------------
const camOverview = (await state(page)).camera;
await page.locator('[data-camera="garden"]').click(); await cameraSettled(page); await sleep(450);
st = await state(page);
check('camera preset: garden', st.cameraPreset === 'garden' && JSON.stringify(st.camera) !== JSON.stringify(camOverview), JSON.stringify(st.camera));
await grab(page, '07-garden');
await page.locator('[data-camera="console"]').click(); await cameraSettled(page); await sleep(450);
st = await state(page);
check('camera preset: console', st.cameraPreset === 'console', st.cameraPreset);
await grab(page, '08-console');
await page.locator('[data-camera="mars"]').click(); await cameraSettled(page); await sleep(450);
st = await state(page);
check('camera preset: mars', st.cameraPreset === 'mars', st.cameraPreset);
await grab(page, '09-mars');
await page.locator('[data-camera="overview"]').click(); await cameraSettled(page); await sleep(350);
st = await state(page);
check('camera preset: overview', st.cameraPreset === 'overview', st.cameraPreset);

// --- Species catalogue -> scan -> focus -> next -------------------------------
await page.locator('[data-species="tomato-cherry"]').click(); await cameraSettled(page); await sleep(500);
st = await state(page);
check('species scanner selects tomato', st.selectedKind === 'plant' && st.selectedSpecies === 'tomato-cherry', JSON.stringify({ id: st.selectedId, sp: st.selectedSpecies }));
const cardText = await page.locator('#inspector-body').innerText();
check('tomato card content', cardText.includes('Томат черри') && cardText.includes('Томaт') === false && cardText.toLowerCase().includes('томат'), cardText.slice(0, 60).replace(/\n/g, ' | '));
await grab(page, '10-tomato-scan');
const firstTomato = st.selectedId;
await page.locator('#inspector-body [data-action="secondary"]').click(); await cameraSettled(page); await sleep(500);
st = await state(page);
check('next plant action advances scan', st.selectedKind === 'plant' && st.selectedSpecies === 'tomato-cherry' && st.selectedId !== firstTomato, firstTomato + ' -> ' + st.selectedId);
await grab(page, '11-tomato-next');
await page.locator('[data-action="close"]').click(); await sleep(400);

// --- Console hotspot & primary actions ----------------------------------------
await page.locator('[data-hotspot="console"]').click(); await cameraSettled(page); await sleep(500);
st = await state(page);
check('console hotspot selects + focuses console', st.selectedKind === 'interactive' && st.selectedId === 'console' && st.cameraPreset === 'console', JSON.stringify({ sel: st.selectedId, cam: st.cameraPreset }));
await grab(page, '12-console-focus');
await page.locator('[data-action="close"]').click(); await sleep(350);
await page.locator('[data-camera="overview"]').click(); await cameraSettled(page); await sleep(350);

await page.locator('[data-hotspot="pump"]').click(); await cameraSettled(page); await sleep(500);
st = await state(page);
check('pump hotspot selects, focuses and starts the cycle', st.selectedKind === 'interactive' && st.selectedId === 'pump' && st.cameraPreset === 'pump' && st.pumpActive === true, JSON.stringify({ cam: st.cameraPreset, active: st.pumpActive }));
await grab(page, '12b-pump-focus');
await page.locator('#inspector-body [data-action="close"]').click().catch(() => {});
await page.waitForFunction(() => !window.__MINIPLANT__.state.pumpActive, null, { timeout: 12000 }).catch(() => {});
await sleep(500);
await page.locator('[data-camera="overview"]').click(); await cameraSettled(page); await sleep(400);

await page.locator('[data-hotspot="growlights"]').click(); await sleep(1900);
st = await state(page);
check('growlight hotspot selects + cycles spectrum', st.selectedId === 'growlights' && st.lightMode === 'bloom', JSON.stringify({ sel: st.selectedId, mode: st.lightMode }));
await page.locator('#inspector-body [data-action="primary"]').click(); await sleep(800);
st = await state(page);
check('inspector primary action cycles spectrum again', st.lightMode === 'night', st.lightMode);
await page.locator('#inspector-body [data-action="primary"]').click(); await sleep(800);
st = await state(page);
check('spectrum returns to veg', st.lightMode === 'veg', st.lightMode);
await page.locator('[data-action="close"]').click(); await sleep(350);

// --- Keyboard shortcuts -------------------------------------------------------
await page.keyboard.press('KeyL'); await sleep(350);
st = await state(page);
check('keyboard L cycles spectrum', st.lightMode === 'bloom', st.lightMode);
await page.keyboard.press('KeyL'); await sleep(250);
await page.keyboard.press('KeyL'); await sleep(350);
st = await state(page);
check('keyboard L returns to veg', st.lightMode === 'veg', st.lightMode);
await page.keyboard.press('KeyM'); await sleep(400);
st = await state(page);
check('keyboard M toggles mist', st.mistBoost === true);
await page.keyboard.press('KeyM'); await sleep(400);
await page.keyboard.press('Digit4'); await cameraSettled(page); await sleep(350);
st = await state(page);
check('keyboard 4 goes to mars', st.cameraPreset === 'mars', st.cameraPreset);
await page.keyboard.press('KeyR'); await cameraSettled(page); await sleep(400);
st = await state(page);
check('keyboard R resets overview', st.cameraPreset === 'overview', st.cameraPreset);
await page.keyboard.press('Space'); await sleep(500);
st = await state(page);
check('keyboard Space starts tour', st.autoRotate === true, 'autoRotate=' + st.autoRotate);
await page.keyboard.press('Space'); await sleep(350);

// --- Sound toggle -------------------------------------------------------------
await page.locator('#btn-sound').click(); await sleep(600);
st = await state(page);
check('sound toggle enables audio engine', st.audioOn === true, 'audioOn=' + st.audioOn);
const pressed = await page.locator('#btn-sound').getAttribute('aria-pressed');
check('sound button reflects pressed state', pressed === 'true', 'aria-pressed=' + pressed);
await page.locator('#btn-sound').click(); await sleep(450);
st = await state(page);
check('sound toggle disables audio', st.audioOn === false);

// --- Dragging cancels auto-orbit & moves camera --------------------------------
const beforeDrag = (await state(page)).camera;
await page.mouse.move(720, 470); await page.mouse.down(); await page.mouse.move(840, 495, { steps: 10 }); await page.mouse.up();
await sleep(750);
st = await state(page);
check('drag orbits camera and stops auto-rotate', JSON.stringify(st.camera) !== JSON.stringify(beforeDrag) && st.autoRotate === false, JSON.stringify(beforeDrag) + ' -> ' + JSON.stringify(st.camera));
check('no page errors during desktop flow', report.pageErrors.length === 0, report.pageErrors.join(' | '));
check('no failed requests during desktop flow', report.requestsFailed.length === 0, report.requestsFailed.join(' | '));
await grab(page, '13-after-drag');
await page.close(); await dctx.close();

}

// =============================================================================
// Mobile scenario
// =============================================================================
async function mobileFlow() {
console.log('\n=== MOBILE 390x844 ===');
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
const mp = await mctx.newPage(); wire(mp, 'mobile');
await mp.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await waitReady(mp);
await sleep(800);
await grab(mp, 'm-01-overview');
await mp.locator('[data-camera="mars"]').tap(); await cameraSettled(mp); await sleep(800);
const mmars = await mp.evaluate(() => {
  const c = document.getElementById('view-caption'); const rl = document.querySelector('.rail--left'); const app = document.getElementById('app');
  return { cls: app.className, preset: window.__MINIPLANT__.state.cameraPreset, captionOpacity: Number(getComputedStyle(c).opacity), captionVis: getComputedStyle(c).visibility, railVis: getComputedStyle(rl).visibility, hotspotsVis: getComputedStyle(document.getElementById('hotspots')).visibility };
});
check('mobile: Mars vista hides rails, shows caption', mmars.preset === 'mars' && mmars.cls.includes('view-mars') && mmars.captionOpacity > 0.5 && mmars.railVis === 'hidden' && mmars.hotspotsVis === 'hidden', JSON.stringify(mmars));
await grab(mp, 'm-00-mars');
await mp.locator('[data-camera="overview"]').tap(); await cameraSettled(mp); await sleep(700);
const mlayout = await mp.evaluate(() => {
  const r = (sel) => { const el = document.querySelector(sel); if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), bottom: Math.round(b.bottom), right: Math.round(b.right) }; };
  const vis = (sel) => { const el = document.querySelector(sel); if (!el) return false; const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden'; };
  const hs = Array.from(document.querySelectorAll('.hotspot')).map((el) => { const b = el.getBoundingClientRect(); return { id: el.dataset.hotspot, cls: el.className, x: Math.round(b.x), y: Math.round(b.y), right: Math.round(b.right), bottom: Math.round(b.bottom), hidden: el.classList.contains('is-hidden') }; });
  return {
    vw: innerWidth, vh: innerHeight, docW: document.documentElement.scrollWidth, docH: document.documentElement.scrollHeight,
    telemetry: r('.telemetry'), dock: r('.dock'), railLeft: r('.rail--left'), railRight: r('.rail--right'), inspector: r('.inspector'),
    inspectorVisible: vis('.inspector'), hero: vis('.hero'), hotspots: hs,
  };
});
report.data.mobileLayout = mlayout;
console.log('MLAYOUT ' + JSON.stringify(mlayout));
check('mobile: no horizontal overflow', mlayout.docW <= mlayout.vw + 1, mlayout.docW + ' vs ' + mlayout.vw);
check('mobile: telemetry inside viewport', mlayout.telemetry.x >= 0 && mlayout.telemetry.right <= mlayout.vw + 1 && mlayout.telemetry.y >= 50, JSON.stringify(mlayout.telemetry));
check('mobile: dock inside viewport', mlayout.dock.x >= 0 && mlayout.dock.right <= mlayout.vw + 1 && mlayout.dock.bottom <= mlayout.vh + 1, JSON.stringify(mlayout.dock));
const tourBox = await mp.locator('[data-dock="tour"]').boundingBox();
check('mobile: every dock button fits', tourBox && tourBox.x + tourBox.width <= mlayout.dock.right, JSON.stringify(tourBox));
check('mobile: inspector hidden until selection', mlayout.inspectorVisible === false);
check('mobile: at least 3 hotspots on-screen', mlayout.hotspots.filter((h) => !h.hidden && h.x >= 0 && h.right <= mlayout.vw).length >= 3, mlayout.hotspots.map((h) => h.id + ':' + (h.hidden ? 'hid' : h.x + ',' + h.y)).join(' '));

await mp.locator('[data-hotspot="scan"]').tap(); await cameraSettled(mp); await sleep(800);
let mst = await state(mp);
check('mobile: scan hotspot selects plant + opens card', mst.selectedKind === 'plant' && (await mp.locator('.inspector.is-open').count()) === 1, JSON.stringify({ kind: mst.selectedKind, id: mst.selectedId }));
await grab(mp, 'm-02-plant');
const mrect = await mp.evaluate(() => {
  const r = (sel) => { const el = document.querySelector(sel); if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), bottom: Math.round(b.bottom), right: Math.round(b.right) }; };
  return { inspector: r('.inspector'), dock: r('.dock'), close: r('.inspector__close'), telemetry: r('.telemetry') };
});
report.data.mobileCard = mrect;
check('mobile: card inside viewport', mrect.inspector && mrect.inspector.x >= 0 && mrect.inspector.right <= 390 && mrect.inspector.bottom <= 844, JSON.stringify(mrect.inspector));
check('mobile: card does not cover dock', mrect.inspector && mrect.inspector.bottom <= mrect.dock.y + 1, (mrect.inspector?.bottom) + ' vs ' + mrect.dock.y);
await mp.locator('.inspector__close').tap(); await sleep(500);
check('mobile: close hides inspector', (await mp.locator('.inspector.is-open').count()) === 0);
await mp.locator('[data-camera="overview"]').tap(); await cameraSettled(mp); await sleep(600);
await mp.locator('[data-hotspot="mist"]').tap(); await sleep(2200);
mst = await state(mp);
check('mobile: mist hotspot works', mst.mistBoost === true && mst.selectedKind === 'interactive', JSON.stringify({ mist: mst.mistBoost, sel: mst.selectedId }));
await grab(mp, 'm-03-mist');
await mp.locator('.inspector__close').tap(); await sleep(350);
// Night mode through the dock (3 taps on light: veg -> bloom -> night)
const lightBtn = mp.locator('[data-dock="light"]');
await lightBtn.tap(); await sleep(350); await lightBtn.tap(); await sleep(1700);
mst = await state(mp);
check('mobile: dock light reaches night', mst.lightMode === 'night', mst.lightMode);
await grab(mp, 'm-04-night');
await mp.locator('[data-dock="pump"]').tap(); await cameraSettled(mp); await sleep(700);
mst = await state(mp);
check('mobile: pump dock focuses station and opens card', mst.pumpActive === true && mst.cameraPreset === 'pump' && mst.selectedId === 'pump' && (await mp.locator('.inspector.is-open').count()) === 1, JSON.stringify({ pump: mst.pumpActive, cam: mst.cameraPreset, sel: mst.selectedId }));
await grab(mp, 'm-05-pump');
check('no page errors during mobile flow', report.pageErrors.length === 0, report.pageErrors.join(' | '));
await mp.close(); await mctx.close();
}

// =============================================================================
// Simulation: time of sol, photoperiod, storm, harvest, drone, rover, comms, hover on fixtures
// =============================================================================
async function simulationFlow() {
  const sctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const p = await sctx.newPage(); wire(p, 'sim');
  await p.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
  await waitReady(p);
  const get = (fn, arg) => p.evaluate(fn, arg);
  const until = (fn, ms) => p.waitForFunction(fn, null, { timeout: ms }).then(() => true, () => false);
  const setTime = (h) => get((v) => { const el = document.getElementById('time-input'); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, h);

  // Regression: hovering any fixture used to throw a ReferenceError.
  const spot = await get(() => {
    const M = window.__MINIPLANT__;
    for (let y = 120; y < innerHeight - 110; y += 14) for (let x = 350; x < 1090; x += 14) {
      if (document.elementFromPoint(x, y) !== M.renderer.domElement) continue;
      const k = M.pickAt(x, y); if (k && k.kind === 'interactive') return { x, y, id: k.id };
    }
    return null;
  });
  check('sim: raycast finds a fixture', !!spot, JSON.stringify(spot));
  if (spot) {
    await p.mouse.move(spot.x, spot.y); await sleep(450);
    const tip = await get(() => ({ vis: document.getElementById('hover-tip').classList.contains('is-visible'), text: document.getElementById('hover-tip-text').textContent }));
    check('sim: fixture tooltip appears', tip.vis && tip.text.length > 3, JSON.stringify(tip));
    await p.mouse.move(720, 890);
  }

  await setTime(17.2); await sleep(900);
  let s = await get(() => { const m = window.__MINIPLANT__.state; return { clock: m.clock / 3600, light: m.lightMode }; });
  check('sim: slider sets local time, lamps keep their mode', Math.abs(s.clock - 17.2) < 0.1 && s.light === 'veg', JSON.stringify(s));
  await p.locator('[data-camera="mars"]').click(); await cameraSettled(p); await sleep(400);
  await grab(p, '14-sunset');
  await p.locator('[data-camera="overview"]').click(); await cameraSettled(p);
  await setTime(23.6); await sleep(1500);
  s = await get(() => { const m = window.__MINIPLANT__.state; return { light: m.lightMode, solar: m.energy.solar }; });
  check('sim: photoperiod dims lamps at 23:00, no solar power', s.light === 'night' && s.solar === 0, JSON.stringify(s));
  await grab(p, '15-night-sol');
  await get(() => { window.__MINIPLANT__.state.clock = 86395; });
  check('sim: sol counter increments at midnight', await until(() => window.__MINIPLANT__.state.sol === 48 && document.querySelector('[data-sol]').textContent === '48', 6000));
  await setTime(12.5); await sleep(500);
  check('sim: lamps return in the morning', await until(() => window.__MINIPLANT__.state.lightMode === 'veg', 3000));

  const clear = await get(() => window.__MINIPLANT__.state.energy.solar);
  await p.locator('[data-dock="storm"]').click(); await p.locator('[data-dock="shell"]').click(); await sleep(4000);
  const storm = await get(() => { const m = window.__MINIPLANT__; return { solar: m.state.energy.solar, shell: m.world.habitat.shell.group.visible }; });
  check('sim: storm cuts solar output', storm.solar < clear * 0.4, clear.toFixed(2) + ' -> ' + storm.solar.toFixed(2) + ' kW');
  check('sim: pressure shell is shown', storm.shell === true);
  await grab(p, '16-storm-shell');
  await p.locator('[data-dock="storm"]').click(); await p.locator('[data-dock="shell"]').click();

  // Harvest a ripe plant with the drone.
  await get(() => { const M = window.__MINIPLANT__; M.state.plants['raft-0-1'].growth = 1; M.actions.onSpecies('lettuce-red'); });
  await cameraSettled(p); await sleep(300);
  const id = await get(() => { const m = window.__MINIPLANT__.state; m.plants[m.selectedId].growth = 1; return m.selectedId; });
  await sleep(500);
  await p.locator('[data-action="harvest"]').click();
  const picked = await until(() => window.__MINIPLANT__.state.basket.count === 1, 12000);
  const crop = await get((i) => { const m = window.__MINIPLANT__.state; return { kg: m.basket.kg, growth: m.plants[i].growth, hud: document.getElementById('basket-kg').textContent }; }, id);
  check('sim: drone harvests the plant and it regrows', picked && crop.kg > 0.05 && crop.growth < 0.4, JSON.stringify(crop));
  await sleep(400);
  await grab(p, '17-drone-harvest');
  await p.locator('[data-action="close"]').click(); await sleep(300);

  // Yard: rover sortie, Earth message, panel cleaning.
  await p.locator('[data-camera="yard"]').click(); await cameraSettled(p); await sleep(500);
  const yard = await get(() => [...document.querySelectorAll('.hotspot:not(.is-hidden)')].map((e) => e.dataset.hotspot).sort().join());
  check('sim: yard view shows only outdoor hotspots', yard === 'comms,rover,solar', yard);
  await grab(p, '18-yard');
  await p.locator('[data-hotspot="solar"]').click(); await sleep(400);
  check('sim: panels are cleaned', await get(() => window.__MINIPLANT__.state.panelDust < 0.1));
  await p.locator('[data-hotspot="comms"]').click(); await sleep(300);
  check('sim: report is on its way to Earth', await get(() => window.__MINIPLANT__.state.messages.length === 1));
  const z0 = await get(() => window.__MINIPLANT__.world.mars.rover.position.z);
  await p.locator('[data-hotspot="rover"]').click(); await sleep(300);
  await p.locator('[data-dock="fast"]').click();
  check('sim: Earth answers after 24 simulated minutes', await until(() => window.__MINIPLANT__.state.log.some((l) => l.text.startsWith('Земля:')), 15000));
  await sleep(1500);
  const z1 = await get(() => window.__MINIPLANT__.world.mars.rover.position.z);
  check('sim: rover drives away', z1 < z0 - 2, z0.toFixed(1) + ' -> ' + z1.toFixed(1));
  check('sim: rover returns to its bay', await until(() => window.__MINIPLANT__.world.mars.rover.mode === 'park', 45000));
  check('no page errors during simulation flow', report.pageErrors.length === 0, report.pageErrors.join(' | '));
  await p.close(); await sctx.close();
}

// A flow that throws is one failed check; the others still finish.
const guard = (name, flow) => flow().catch((e) => check(name + ' flow completed', false, e.message.split('\n')[0]));
await Promise.all([guard('desktop', desktopFlow), guard('simulation', simulationFlow), guard('mobile', mobileFlow)]);

await browser.close();
report.finishedAt = new Date().toISOString();
await writeFile(path.join(SHOTS, REPORT_NAME), JSON.stringify(report, null, 2));
console.log('\n=== SUMMARY ===');
console.log('Checks: ' + report.checks.filter((c) => c.ok).length + '/' + report.checks.length + ' passed');
console.log('Console errors: ' + report.consoleErrors.length + ' | page errors: ' + report.pageErrors.length + ' | failed requests: ' + report.requestsFailed.length);
if (report.consoleErrors.length) console.log('CONSOLE ERRORS:\n' + report.consoleErrors.join('\n'));
if (report.pageErrors.length) console.log('PAGE ERRORS:\n' + report.pageErrors.join('\n'));
if (report.requestsFailed.length) console.log('FAILED REQUESTS:\n' + report.requestsFailed.join('\n'));
if (report.failures.length) console.log('FAILURES:\n - ' + report.failures.join('\n - '));
shutdown();
process.exit(report.failures.length || report.consoleErrors.length || report.pageErrors.length || report.requestsFailed.length ? 1 : 0);
