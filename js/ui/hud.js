// MINIPLANT — HUD controller: telemetry, journal, inspector cards, species catalogue,
// dock state, projected 3D hotspots, tooltips, toasts and the entry curtain.
// Pure DOM: no Three.js rendering here, only projection of anchor points.

import { Vector3 } from 'three';
import {
  LIGHT_MODES, SPECIES, SPECIES_ORDER, INTERACTIVE, HOTSPOTS, LOADING_STEPS,
} from '../config.js';
import { INTERACTIVE_ANCHORS, ZONES } from '../layout.js';
import { formatClockSeconds, isRipe } from '../state.js';

const SHORT_NAMES = {
  'lettuce-green': 'Салат', 'lettuce-red': 'Лолло росса', 'tomato-cherry': 'Томат черри',
  strawberry: 'Земляника', 'basil-green': 'Базилик', 'basil-purple': 'Базилик фиол.',
  wheat: 'Пшеница', mint: 'Мята', 'chili-pepper': 'Перец чили',
};
const HOTSPOT_NUDGE = {
  growlights: [0, -10], mist: [-16, 8], pump: [-66, -18], console: [0, -8], scan: [10, 8], drone: [0, 0], rover: [0, 0], comms: [0, 0], solar: [0, 0],
};
const fmt = {
  temp: (v) => v.toFixed(1),
  humidity: (v) => v.toFixed(1),
  ppfd: (v) => String(Math.round(v)),
  water: (v) => v.toFixed(1),
  ph: (v) => v.toFixed(2),
  ec: (v) => v.toFixed(2),
  co2: (v) => String(Math.round(v)),
  battery: (v) => String(Math.round(v)),
  solar: (v) => v.toFixed(1),
  load: (v) => v.toFixed(1),
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function initHUD(ctx, actions) {
  const state = ctx.state;
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (name, cls = '') => '<svg class="icon ' + cls + '" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';

  const els = {
    clock: $('#hud-clock'),
    intro: $('#intro'),
    introBar: $('#intro-bar-fill'),
    introStep: $('#intro-step'),
    introPercent: $('#intro-percent'),
    enterBtn: $('#enter-btn'),
    envStatus: $('#env-status'),
    envFoot: $('.telemetry__foot'),
    logList: $('#log-list'),
    logCount: $('#log-count'),
    inspector: $('#inspector'),
    inspectorBody: $('#inspector-body'),
    speciesList: $('#species-list'),
    catalogue: $('#catalogue'),
    catalogueToggle: $('#catalogue-toggle'),
    catalogueToggleLabel: $('#catalogue-toggle-label'),
    app: $('#app'),
    hotspots: $('#hotspots'),
    hoverTip: $('#hover-tip'),
    hoverDot: $('#hover-tip-dot'),
    hoverText: $('#hover-tip-text'),
    hoverHint: $('#hover-tip-hint'),
    toasts: $('#toast-stack'),
    soundBtn: $('#btn-sound'),
    brand: $('#brand-home'),
    dock: $('#dock'),
    btnLight: $('[data-dock="light"]'),
    btnMist: $('[data-dock="mist"]'),
    btnPump: $('[data-dock="pump"]'),
    btnTour: $('[data-dock="tour"]'),
    lightLabel: $('#dock-light-label'),
    mistLabel: $('#dock-mist-label'),
    pumpLabel: $('#dock-pump-label'),
    tourLabel: $('#dock-tour-label'),
    cams: $$('[data-camera]'),
    solbar: $('#solbar'), timeInput: $('#time-input'), sols: $$('[data-sol]'), basket: $('#basket-kg'),
    btnStorm: $('[data-dock="storm"]'), btnFast: $('[data-dock="fast"]'), btnShell: $('[data-dock="shell"]'),
    values: {},
    sparkLine: {},
    sparkFill: {},
  };
  $$('[data-value]').forEach((n) => { els.values[n.dataset.value] = n; });
  $$('[data-spark-line]').forEach((n) => { els.sparkLine[n.dataset.sparkLine] = n; });
  $$('[data-spark-fill]').forEach((n) => { els.sparkFill[n.dataset.sparkFill] = n; });

  // -------------------------------------------------------------------------
  // State tracking & timing
  // -------------------------------------------------------------------------
  let lastTelemetryAt = -1;
  let lastControlsAt = -1;
  let lastLogVersion = -1;
  let lastInspectorKey = '';
  let lastSelectedSpecies = null;
  let entered = false;
  let introDone = false;
  let ready = false;
  let progress = 4;
  let progressTimer = null;
  let autoEnterTimer = null;
  const prev = { mode: state.lightMode, mist: state.mistBoost, pump: state.pumpActive };
  const hotspotEls = {};
  const anchorVec = new Vector3();
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // -------------------------------------------------------------------------
  // Intro curtain
  // -------------------------------------------------------------------------
  document.body.classList.add('is-loading');
  els.enterBtn.disabled = true;

  function stepForProgress(p) {
    const idx = clamp(Math.floor((p / 100) * LOADING_STEPS.length), 0, LOADING_STEPS.length - 1);
    return LOADING_STEPS[idx];
  }
  function paintProgress() {
    const v = Math.round(clamp(progress, 0, 100));
    els.introBar.style.width = v + '%';
    els.introPercent.textContent = v + '%';
    if (!ready) els.introStep.textContent = stepForProgress(v);
  }
  function startProgress() {
    if (reducedMotion) { progress = 62; paintProgress(); return; }
    progressTimer = setInterval(() => {
      if (ready) return;
      progress = Math.min(91, progress + (92 - progress) * 0.055 + 0.2);
      paintProgress();
    }, 95);
  }
  startProgress();

  function enterNow() {
    if (entered || !ready) return;
    entered = true;
    if (autoEnterTimer) clearTimeout(autoEnterTimer);
    els.intro.classList.add('is-leaving');
    els.enterBtn.disabled = true;
    document.body.classList.remove('is-loading');
    setTimeout(() => { els.intro.classList.add('is-done'); }, 880);
    if (actions.onIntroDone) actions.onIntroDone();
    if (window.matchMedia && window.matchMedia('(max-width: 860px), (max-width: 960px) and (max-height: 500px)').matches) {
      setTimeout(() => { toast('Нажмите на маркер или растение — оранжерея откликнется', 'info', 3600); }, 1600);
    }
  }

  function setReady() {
    if (ready) return;
    ready = true;
    progress = 100;
    paintProgress();
    els.introStep.textContent = 'Среда готова · доступ открыт';
    els.enterBtn.disabled = false;
    introDone = true;
    if (progressTimer) { clearInterval(progressTimer); progressTimer = null; }
    autoEnterTimer = setTimeout(enterNow, reducedMotion ? 450 : 720);
  }

  function setError(message) {
    ready = false;
    if (progressTimer) { clearInterval(progressTimer); progressTimer = null; }
    if (autoEnterTimer) clearTimeout(autoEnterTimer);
    els.introStep.textContent = message || 'Не удалось запустить 3D-среду';
    els.introPercent.textContent = 'ERR';
    els.introBar.style.background = '#ff6450';
    els.introBar.style.width = '100%';
    els.enterBtn.disabled = true;
    document.body.classList.remove('is-loading');
  }

  els.enterBtn.addEventListener('click', enterNow);

  // -------------------------------------------------------------------------
  // Events (delegated + direct)
  // -------------------------------------------------------------------------
  els.brand.addEventListener('click', (e) => { e.preventDefault(); if (actions.onBrand) actions.onBrand(); });
  els.soundBtn.addEventListener('click', async () => {
    if (actions.onSoundToggle) await actions.onSoundToggle();
    syncControls(state);
    if (document.activeElement === els.soundBtn) els.soundBtn.blur();
  });
  const releaseFocus = (e) => {
    if (e && e.detail > 0) {
      const a = document.activeElement;
      if (a && (a.tagName === 'BUTTON' || a.tagName === 'A')) a.blur();
    }
  };
  els.dock.addEventListener('click', (e) => {
    const dockBtn = e.target.closest('[data-dock]');
    if (dockBtn) { if (actions.onDock) actions.onDock(dockBtn.dataset.dock); releaseFocus(e); return; }
    const camBtn = e.target.closest('[data-camera]');
    if (camBtn) { if (actions.onCamera) actions.onCamera(camBtn.dataset.camera); }
    releaseFocus(e);
  });
  els.solbar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-dock]');
    if (b && actions.onDock) { actions.onDock(b.dataset.dock); syncControls(); releaseFocus(e); }
  });
  let scrubbing = false;
  els.timeInput.addEventListener('pointerdown', () => { scrubbing = true; });
  window.addEventListener('pointerup', () => { if (scrubbing) { scrubbing = false; els.timeInput.blur(); } });
  els.timeInput.addEventListener('input', () => { if (actions.onTime) actions.onTime(Number(els.timeInput.value)); });
  els.speciesList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-species]');
    if (btn && actions.onSpecies) actions.onSpecies(btn.dataset.species);
    releaseFocus(e);
  });
  if (els.catalogueToggle) {
    els.catalogueToggle.addEventListener('click', () => {
      const collapsed = els.catalogue.classList.toggle('is-collapsed');
      els.catalogueToggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      if (els.catalogueToggleLabel) els.catalogueToggleLabel.textContent = collapsed ? '9 видов' : 'свернуть';
      els.catalogueToggle.blur();
    });
  }
  els.inspectorBody.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const a = btn.dataset.action;
    if (a === 'close' && actions.onCloseSelection) actions.onCloseSelection();
    else if (a === 'primary' && actions.onPrimary) actions.onPrimary();
    else if (a === 'secondary' && actions.onSecondary) actions.onSecondary();
    else if (a === 'harvest' && actions.onHarvest) actions.onHarvest();
    releaseFocus(e);
  });

  // -------------------------------------------------------------------------
  // Species catalogue
  // -------------------------------------------------------------------------
  els.speciesList.innerHTML = SPECIES_ORDER.map((id) => {
    const sp = SPECIES[id];
    return '<button class="species-btn" type="button" data-species="' + id + '" style="--sc:' + sp.color + '" aria-label="Найти растение: ' + esc(sp.name) + '">' +
      '<span class="species-btn__dot"></span>' +
      '<span class="species-btn__txt"><span class="species-btn__name">' + esc(SHORT_NAMES[id]) + '</span><span class="species-btn__zone">' + esc(sp.zone) + '</span></span>' +
      '</button>';
  }).join('');

  // -------------------------------------------------------------------------
  // 3D hotspots
  // -------------------------------------------------------------------------
  els.hotspots.innerHTML = HOTSPOTS.map((h) => {
    const meta = h.type === 'interactive' ? INTERACTIVE[h.id] : { accent: '#a9f2c8', name: 'Сканер культур' };
    return '<button class="hotspot" type="button" data-hotspot="' + h.id + '" style="--hc:' + meta.accent + '" aria-label="' + esc(h.label) + ' — ' + esc(meta.name) + '">' +
      '<span class="hotspot__ring">' + icon(h.icon) + '</span><span class="hotspot__label">' + esc(h.label) + '</span></button>';
  }).join('');
  $$('.hotspot').forEach((el) => { hotspotEls[el.dataset.hotspot] = el; });
  els.hotspots.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-hotspot]');
    if (btn && actions.onHotspot) actions.onHotspot(btn.dataset.hotspot);
    releaseFocus(e);
  });

  // Markers behind a panel are hidden: they would be unclickable and muddle the text.
  let panelRects = [], panelsAt = 0;
  function coveredByPanel(x, y) {
    const now = performance.now();
    if (now - panelsAt > 300) {
      panelsAt = now;
      panelRects = $$('.hero, .telemetry, .journal, .inspector, .catalogue').map((el) => (getComputedStyle(el).visibility === 'hidden' ? null : el.getBoundingClientRect())).filter((r) => r && r.width > 0);
    }
    return panelRects.some((r) => x > r.left - 14 && x < r.right + 14 && y > r.top - 14 && y < r.bottom + 14);
  }

  function updateHotspots() {
    const cam = ctx.camera;
    if (!cam) return;
    const w = window.innerWidth, h = window.innerHeight;
    const show = entered || !document.body.classList.contains('is-loading');
    for (const hDef of HOTSPOTS) {
      const el = hotspotEls[hDef.id];
      if (!el) continue;
      const a = INTERACTIVE_ANCHORS[hDef.id];
      if (!a || (hDef.view || '') !== (state.cameraPreset === 'yard' ? 'yard' : '')) { el.classList.add('is-hidden'); continue; }
      anchorVec.set(a[0], a[1], a[2]);
      anchorVec.project(cam);
      const x = (anchorVec.x * 0.5 + 0.5) * w;
      const y = (-anchorVec.y * 0.5 + 0.5) * h;
      const nudge = HOTSPOT_NUDGE[hDef.id] || [0, 0];
      const visible = show && anchorVec.z > -1 && anchorVec.z < 1 && x > -40 && x < w + 40 && y > -30 && y < h + 30 && !coveredByPanel(x + nudge[0], y + nudge[1]);
      el.classList.toggle('is-hidden', !visible);
      if (visible) el.style.transform = 'translate3d(' + (x + nudge[0]).toFixed(1) + 'px,' + (y + nudge[1]).toFixed(1) + 'px,0) translate(-50%,-50%)';
    }
  }

  // -------------------------------------------------------------------------
  // Toasts & tooltip
  // -------------------------------------------------------------------------
  function toast(text, tone = 'ok', duration = 2700) {
    if (!els.toasts) return;
    const node = document.createElement('div');
    node.className = 'toast toast--' + tone;
    node.innerHTML = '<span class="toast__dot"></span><span>' + esc(text) + '</span>';
    els.toasts.appendChild(node);
    while (els.toasts.children.length > 3) els.toasts.removeChild(els.toasts.firstElementChild);
    setTimeout(() => { node.classList.add('is-leaving'); setTimeout(() => node.remove(), 320); }, duration);
  }

  function showTooltip(opts) {
    if (!els.hoverTip) return;
    els.hoverText.textContent = opts.label || '';
    els.hoverHint.textContent = opts.hint || 'клик';
    els.hoverTip.style.setProperty('--ht', opts.accent || '#a9f2c8');
    const w = window.innerWidth, h = window.innerHeight;
    const tw = Math.min(320, 40 + (opts.label || '').length * 7.2);
    const x = clamp((opts.x || 0) + 18, 8, Math.max(8, w - tw - 8));
    const y = clamp((opts.y || 0) + 18, 8, Math.max(8, h - 48));
    els.hoverTip.style.transform = 'translate3d(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px,0)';
    els.hoverTip.classList.add('is-visible');
    els.hoverTip.setAttribute('aria-hidden', 'false');
  }
  function hideTooltip() {
    if (!els.hoverTip) return;
    els.hoverTip.classList.remove('is-visible');
    els.hoverTip.setAttribute('aria-hidden', 'true');
  }

  // -------------------------------------------------------------------------
  // Inspector rendering
  // -------------------------------------------------------------------------
  function sparkPaths(values) {
    const n = values.length;
    let lo = Infinity, hi = -Infinity;
    for (const v of values) { if (v < lo) lo = v; if (v > hi) hi = v; }
    if (hi - lo < 1e-6) { hi += 1; lo -= 1; }
    const pad = (hi - lo) * 0.18;
    lo -= pad; hi += pad;
    let d = '';
    for (let i = 0; i < n; i += 1) {
      const x = (i / (n - 1)) * 100;
      const y = 21 - ((values[i] - lo) / (hi - lo)) * 17;
      d += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2);
    }
    return { line: d, fill: d + 'L100 25L0 25Z' };
  }

  function pulseMetric(key) {
    const card = document.querySelector('.metric[data-metric="' + key + '"]');
    if (!card) return;
    card.classList.remove('is-pulsing');
    void card.offsetWidth;
    card.classList.add('is-pulsing');
    setTimeout(() => card.classList.remove('is-pulsing'), 760);
  }

  function syncTelemetry(force = false) {
    const now = performance.now();
    if (!force && now - lastTelemetryAt < 100) return;
    lastTelemetryAt = now;
    const env = { ...state.env, ...state.energy };
    for (const key of Object.keys(els.values)) {
      const fn = fmt[key];
      if (fn) els.values[key].textContent = fn(env[key]);
    }
    for (const key of ['temp', 'humidity', 'ppfd', 'water']) {
      const hist = state.history[key];
      if (!hist || !hist.length) continue;
      const p = sparkPaths(hist);
      if (els.sparkLine[key]) els.sparkLine[key].setAttribute('d', p.line);
      if (els.sparkFill[key]) els.sparkFill[key].setAttribute('d', p.fill);
    }
    if (els.clock) els.clock.textContent = formatClockSeconds(state);
    els.sols.forEach((n) => { const v = String(state.sol); if (n.textContent !== v) n.textContent = v; });
    if (els.basket) els.basket.textContent = state.basket.kg.toFixed(2);
    if (!scrubbing) els.timeInput.value = (state.clock / 3600).toFixed(2);
    els.timeInput.setAttribute('aria-valuetext', formatClockSeconds(state).slice(0, 5));
    // Inspector live fragments (values, statuses, action labels change only here)
    syncLiveFragments();
    // Env status line
    let status = 'Контуры стабильны · цель 22 °C / 68%';
    let cls = '';
    if (state.pumpActive) { status = 'Цикл питания: дозирование A/B · насос работает'; cls = 'is-warn'; }
    else if (state.mistBoost) { status = 'Аэрозольный контур активен · цель RH 84%'; cls = 'is-cool'; }
    else if (state.energy.battery < 12) { status = 'Энергосбережение · батарея ' + Math.round(state.energy.battery) + '%'; cls = 'is-warn'; }
    else if (state.stormOn) { status = 'Пыльная буря · выработка панелей снижена'; cls = 'is-warn'; }
    else if (state.lightMode === 'night') { status = 'Дежурный свет · ' + Math.round(state.env.ppfd) + ' µmol'; cls = 'is-cool'; }
    else if (state.lightMode === 'bloom') { status = 'Спектр цветения · упор на плодоношение'; }
    if (els.envStatus) els.envStatus.textContent = status;
    if (els.envFoot) els.envFoot.className = 'telemetry__foot' + (cls ? ' ' + cls : '');
  }

  function syncLiveFragments() {
    const env = state.env;
    const nodes = els.inspectorBody.querySelectorAll('[data-live]');
    nodes.forEach((n) => {
      const k = n.dataset.live;
      if (k === 'humidity') n.textContent = env.humidity.toFixed(0) + '%';
      else if (k === 'temp') n.textContent = env.temp.toFixed(1) + ' °C';
      else if (k === 'ph') n.textContent = env.ph.toFixed(2);
      else if (k === 'ec') n.textContent = env.ec.toFixed(2);
      else if (k === 'ppfd') n.textContent = Math.round(env.ppfd) + ' µmol';
      else if (k === 'clock') n.textContent = formatClockSeconds(state).slice(0, 5);
    });
    const plant = state.selectedKind === 'plant' ? state.plants[state.selectedId] : null;
    if (plant) {
      for (const key of ['growth', 'water']) {
        const pct = Math.floor(plant[key] * 100) + '%';
        const num = els.inspectorBody.querySelector('[data-plant="' + key + '"]'), bar = els.inspectorBody.querySelector('[data-plant-bar="' + key + '"]');
        if (num) num.textContent = pct;
        if (bar) bar.style.setProperty('--v', pct);
      }
      const btn = els.inspectorBody.querySelector('[data-action="harvest"]');
      if (btn) { btn.disabled = !isRipe(plant); btn.lastChild.textContent = isRipe(plant) ? 'Собрать урожай' : 'Растёт…'; }
    }
    const st = els.inspectorBody.querySelector('[data-live-status]');
    if (st) {
      if (state.selectedKind === 'interactive' && state.selectedId === 'growlights') {
        st.textContent = 'Режим: ' + LIGHT_MODES[state.lightMode].label + ' · ' + Math.round(env.ppfd) + ' µmol';
      } else if (state.selectedKind === 'interactive' && state.selectedId === 'mist') {
        st.textContent = 'RH ' + env.humidity.toFixed(0) + '% · ' + (state.mistBoost ? 'туман усилен' : 'дежурное распыление');
      } else if (state.selectedKind === 'interactive' && state.selectedId === 'pump') {
        st.textContent = state.pumpActive ? 'Насос работает · дозирование A/B' : 'pH ' + env.ph.toFixed(2) + ' · EC ' + env.ec.toFixed(2) + ' · контур готов';
      } else if (state.selectedKind === 'interactive' && state.selectedId === 'console') {
        st.textContent = 'Смена Sol ' + state.sol + ' · ' + formatClockSeconds(state).slice(0, 5) + ' LMST · 12 каналов';
      } else if (state.selectedKind === 'plant') {
        st.textContent = 'Сканер: ' + state.selectedId + ' · ' + (plant.water < 0.25 ? 'нужен полив' : isRipe(plant) ? 'готово к сбору' : 'вегетация');
      } else if (state.selectedKind === 'interactive' && state.selectedId === 'solar') {
        st.textContent = 'Пыль ' + Math.round(state.panelDust * 100) + '% · ' + state.energy.solar.toFixed(1) + ' кВт';
      } else if (state.selectedKind === 'interactive' && state.selectedId === 'comms') {
        st.textContent = state.messages.length ? 'В пути сообщений: ' + state.messages.length : 'Канал свободен';
      } else if (state.selectedKind === 'interactive' && state.selectedId === 'rover') {
        st.textContent = { park: 'На стоянке BAY-02', out: 'Едет к дюнам', sample: 'Берёт пробу грунта', back: 'Возвращается' }[ctx.roverMode ? ctx.roverMode() : 'park'];
      }
    }
  }

  function renderInspector() {
    let html = '';
    let accent = '#ffbf6e';
    let open = false;
    if (state.selectedKind === 'plant' && SPECIES[state.selectedSpecies]) {
      const sp = SPECIES[state.selectedSpecies];
      accent = sp.color;
      open = true;
      const zoneLabel = (ZONES[state.selectedZone] && ZONES[state.selectedZone].label) || sp.zone;
      html = [
        '<div class="inspector__head"><div>',
        '<div class="inspector__kicker">' + icon('scan') + 'Растение · ' + esc(sp.group) + '</div>',
        '<h2>' + esc(sp.name) + '</h2>',
        '<div class="inspector__latin"><em>' + esc(sp.latin) + '</em> · ' + esc(sp.cultivar) + '</div>',
        '</div><button class="inspector__close" type="button" data-action="close" aria-label="Закрыть карточку">' + icon('close') + '</button></div>',
        '<div class="chips"><span class="chip chip--accent">' + esc(zoneLabel) + '</span><span class="chip">Sol ' + state.sol + '</span><span class="chip">Гидропоника</span></div>',
        '<p class="inspector__desc">' + esc(sp.note) + '</p>',
        '<div class="stats">',
        '<div class="stat"><div class="stat__top"><span>Зрелость</span><strong data-plant="growth"></strong></div><div class="stat__bar"><i data-plant-bar="growth"></i></div></div>',
        '<div class="stat stat--cyan"><div class="stat__top"><span>Влага субстрата</span><strong data-plant="water"></strong></div><div class="stat__bar"><i data-plant-bar="water"></i></div></div>',
        '<div class="stat stat--mint"><div class="stat__top"><span>Биомасса зрелого растения</span><strong>' + sp.biomass + ' г</strong></div><div class="stat__bar"><i style="--v:' + clamp(Math.round(sp.biomass / 1500 * 100), 16, 100) + '%"></i></div></div>',
        '</div>',
        '<div class="facts"><div class="fact"><span>Сорт</span><strong>' + esc(sp.cultivar) + '</strong></div><div class="fact"><span>Цикл</span><strong>' + esc(sp.cycle) + '</strong></div><div class="fact"><span>Урожай</span><strong>' + esc(sp.yield) + '</strong></div></div>',
        '<div class="inspector__note"><b>Световой рецепт:</b> ' + (sp.light === '#ffb45e' || sp.light === '#ffc27a' ? 'янтарный, «Цветение»' : 'розовый, «Вегетация»') + '. <b>Узел:</b> ' + esc(state.selectedId) + '.</div>',
        '<div class="inspector__actions"><button class="btn btn--primary" type="button" data-action="harvest">' + icon('leaf') + '<span>Собрать урожай</span></button></div>',
        '<div class="inspector__actions"><button class="btn btn--ghost btn--wide" type="button" data-action="primary">' + icon('focus') + 'Показать крупнее</button><button class="btn btn--ghost" type="button" data-action="secondary" aria-label="Следующее растение">' + icon('arrow') + '</button></div>',
        '<div class="inspector__status"><i></i><span data-live-status>Сканер: ' + esc(state.selectedId || '') + '</span></div>',
      ].join('');
    } else if (state.selectedKind === 'interactive' && INTERACTIVE[state.selectedId]) {
      const meta = INTERACTIVE[state.selectedId];
      accent = meta.accent;
      open = true;
      let actionLabel = meta.action;
      let actionIcon = meta.icon;
      if (meta.id === 'mist' && state.mistBoost) actionLabel = 'Снизить туман';
      if (meta.id === 'pump' && state.pumpActive) actionLabel = 'Цикл идёт…';
      if (meta.id === 'console') actionIcon = 'focus';
      const facts = meta.facts.map((f) => '<div class="fact"><span>' + esc(f[0]) + '</span><strong>' + esc(f[1]) + '</strong></div>').join('');
      html = [
        '<div class="inspector__head"><div>',
        '<div class="inspector__kicker">' + icon(meta.icon) + esc(meta.kicker) + '</div>',
        '<h2>' + esc(meta.name) + '</h2>',
        '</div><button class="inspector__close" type="button" data-action="close" aria-label="Закрыть карточку">' + icon('close') + '</button></div>',
        '<div class="chips"><span class="chip chip--accent">' + esc(meta.short) + '</span><span class="chip">Интерактивно</span><span class="chip">ARES-04</span></div>',
        '<p class="inspector__desc">' + esc(meta.description) + '</p>',
        '<div class="facts">' + facts + '</div>',
        '<div class="inspector__actions"><button class="btn btn--primary" type="button" data-action="primary">' + icon(actionIcon) + esc(actionLabel) + '</button></div>',
        '<div class="inspector__status"><i></i><span data-live-status></span></div>',
      ].join('');
    } else {
      accent = '#ffbf6e';
      html = [
        '<div class="inspector__head"><div>',
        '<div class="inspector__kicker">' + icon('leaf') + 'Путеводитель · ARES-04</div>',
        '<h2>Оранжерея ждёт вас</h2>',
        '</div></div>',
        '<p class="inspector__desc">Нажмите на <b>светящийся маркер</b> или предмет: лампы, туман, насос и растения откликнутся. Время сола можно двигать ползунком сверху, ровер и мачта ждут на виде «Двор».</p>',
        '<div class="quick-hints">',
        '<span class="quick-hint">' + icon('sun') + 'Свет · туман · полив</span>',
        '<span class="quick-hint">' + icon('scan') + 'Скан и урожай</span>',
        '<span class="quick-hint">' + icon('orbit') + 'Облёт сцены</span>',
        '</div>',
        '<div class="inspector__status"><i></i><span>Система готова · выберите объект</span></div>',
      ].join('');
    }

    els.inspector.style.setProperty('--accent', accent);
    els.inspector.classList.toggle('is-open', open);
    els.inspectorBody.innerHTML = html;
    els.inspectorBody.classList.remove('is-swap');
    void els.inspectorBody.offsetWidth;
    els.inspectorBody.classList.add('is-swap');
    lastSelectedSpecies = state.selectedKind === 'plant' ? state.selectedSpecies : null;
    $$('.species-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.species === lastSelectedSpecies));
    syncLiveFragments();
  }

  // -------------------------------------------------------------------------
  // Log & controls
  // -------------------------------------------------------------------------
  function syncLog() {
    if (state.logVersion === lastLogVersion) return;
    lastLogVersion = state.logVersion;
    const entries = state.log.slice(0, 3);
    els.logList.innerHTML = entries.map((e, i) => {
      return '<li class="log-item' + (i === 0 && e.fresh ? ' is-fresh' : '') + '" data-tone="' + e.tone + '"><span class="log-item__dot"></span><span>' + esc(e.text) + '</span><time>' + esc(e.time) + '</time></li>';
    }).join('');
    const n = state.log.length;
    const mod10 = n % 10, mod100 = n % 100;
    const word = mod10 === 1 && mod100 !== 11 ? 'запись' : (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) ? 'записи' : 'записей';
    els.logCount.textContent = String(n).padStart(2, '0') + ' ' + word;
  }

  function syncControls() {
    const mode = LIGHT_MODES[state.lightMode] || LIGHT_MODES.veg;
    if (els.lightLabel) els.lightLabel.textContent = mode.label;
    if (els.btnLight) els.btnLight.style.setProperty('--mode-color', mode.accent);
    if (els.btnMist) {
      els.btnMist.classList.toggle('is-active', state.mistBoost);
      els.btnMist.setAttribute('aria-pressed', state.mistBoost ? 'true' : 'false');
      if (els.mistLabel) els.mistLabel.textContent = state.mistBoost ? 'усилен' : 'дежурный';
    }
    if (els.btnPump) {
      els.btnPump.classList.toggle('is-active', state.pumpActive);
      els.btnPump.setAttribute('aria-pressed', state.pumpActive ? 'true' : 'false');
      if (els.pumpLabel) els.pumpLabel.textContent = state.pumpActive ? 'идёт цикл' : 'готов';
    }
    if (els.btnTour) {
      els.btnTour.classList.toggle('is-active', state.autoRotate);
      els.btnTour.setAttribute('aria-pressed', state.autoRotate ? 'true' : 'false');
      if (els.tourLabel) els.tourLabel.textContent = state.autoRotate ? 'вкл' : 'пауза';
    }
    for (const [btn, on] of [[els.btnStorm, state.stormOn], [els.btnFast, state.timeFast], [els.btnShell, state.shell]]) {
      btn.classList.toggle('is-active', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    els.cams.forEach((b) => b.classList.toggle('is-active', b.dataset.camera === state.cameraPreset));
    if (els.soundBtn) {
      els.soundBtn.setAttribute('aria-pressed', state.audioOn ? 'true' : 'false');
      els.soundBtn.setAttribute('aria-label', state.audioOn ? 'Выключить звук оранжереи' : 'Включить звук оранжереи');
    }
    if (els.app) els.app.classList.toggle('view-mars', state.cameraPreset === 'mars');
    // hotspots active states
    for (const hDef of HOTSPOTS) {
      const el = hotspotEls[hDef.id];
      if (!el) continue;
      const active = (state.selectedKind === 'interactive' && state.selectedId === hDef.id) || (hDef.id === 'scan' && state.selectedKind === 'plant');
      el.classList.toggle('is-active', active);
    }
  }

  // -------------------------------------------------------------------------
  // Public update loop
  // -------------------------------------------------------------------------
  function update(dt, time) {
    void dt; void time;
    syncTelemetry();
    updateHotspots();
    const now = performance.now();
    if (now - lastControlsAt > 90) {
      lastControlsAt = now;
      syncControls();
      syncLog();
      const key = [state.selectedKind || '', state.selectedId || '', state.selectedSpecies || '', state.mistBoost, state.pumpActive, state.lightMode, state.selectedZone || ''].join('|');
      if (key !== lastInspectorKey) {
        lastInspectorKey = key;
        renderInspector();
      }
      // Detect mode changes to pulse matching telemetry cards.
      if (prev.mode !== state.lightMode) { pulseMetric('ppfd'); prev.mode = state.lightMode; }
      if (prev.mist !== state.mistBoost) { pulseMetric('humidity'); prev.mist = state.mistBoost; }
      if (prev.pump !== state.pumpActive) { pulseMetric('ppfd'); prev.pump = state.pumpActive; }
    }
  }

  // First paint before the render loop starts:
  syncTelemetry(true);
  syncLog();
  syncControls();
  renderInspector();
  paintProgress();

  return {
    update, setReady, setError, enterNow, toast, showTooltip, hideTooltip,
    isEntered: () => entered,
    isIntroDone: () => introDone,
    refreshInspector: () => { lastInspectorKey = ''; renderInspector(); syncControls(); },
    syncControls,
    syncTelemetry,
  };
}
