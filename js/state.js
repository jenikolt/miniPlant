// MINIPLANT — application state and live environment simulation.
// Pure data + deterministic-ish drift. No DOM and no Three.js here.

import { INITIAL_LOG, SPECIES } from './config.js';
import { SITES } from './layout.js';

export const TIME_LIVE = 2.4;   // simulated seconds per real second
export const TIME_FAST = 900;   // one sol in 96 s
export const BATTERY_KWH = 36;
const RTG_KW = 1.3, PV_PEAK_KW = 4.8;
const LAMP_KW = { veg: 2.0, bloom: 2.2, night: 0.2 };

// Sun direction in scene axes for the site latitude (25° N, winter declination −10°).
// The panorama faces west: x = north, y = up, z = east. Sunset lands in the window.
export function sunDirection(clock) {
  const H = ((clock / 3600 - 12) / 12) * Math.PI, lat = 25.1 * Math.PI / 180, dec = -10 * Math.PI / 180;
  const up = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H);
  const south = Math.sin(lat) * Math.cos(dec) * Math.cos(H) - Math.cos(lat) * Math.sin(dec);
  return [-south, up, -Math.cos(dec) * Math.sin(H)];
}
export function daylight(clock) {
  const k = Math.max(0, Math.min(1, (sunDirection(clock)[1] + 0.07) / 0.27));
  return k * k * (3 - 2 * k);
}
export const isRipe = (p) => p.growth >= 0.98;

export const HISTORY_KEYS = ['temp', 'humidity', 'co2', 'ph', 'ec', 'water', 'ppfd', 'o2'];
const HISTORY_LEN = 32;

export function formatClock(state) {
  const s = Math.floor(state.clock);
  const hh = String(Math.floor(s / 3600) % 24).padStart(2, '0');
  const mm = String(Math.floor(s / 60) % 60).padStart(2, '0');
  return hh + ':' + mm;
}

export function formatClockSeconds(state) {
  const s = Math.floor(state.clock);
  const hh = String(Math.floor(s / 3600) % 24).padStart(2, '0');
  const mm = String(Math.floor(s / 60) % 60).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return hh + ':' + mm + ':' + ss;
}

export function createState() {
  const state = {
    elapsed: 0,
    clock: 14 * 3600 + 32 * 60 + 8,
    sol: 47,
    timeFast: false,
    lampRest: false,
    powerSave: false,
    stormOn: false,
    storm: 0,
    shell: false,
    panelDust: 0.18,
    energy: { battery: 82, solar: 0, load: 0 },
    basket: { kg: 0, count: 0 },
    plants: {},
    messages: [],
    events: [],
    roverTrip: 0,
    dronePhase: 'dock',
    autoRotate: true,
    audioOn: false,
    lightMode: 'veg',
    mistBoost: false,
    pumpActive: false,
    pumpTimeLeft: 0,
    pumpDone: 0,
    selectedId: null,
    selectedKind: null,
    scanIndex: 0,
    cameraPreset: 'overview',
    log: [],
    logSeq: 1,
    logVersion: 0,
    hintSeen: false,
    env: {
      temp: 22.6, humidity: 68.4, co2: 842, ph: 6.12, ec: 1.82,
      water: 74.6, ppfd: 612, o2: 20.82,
    },
    history: {},
    historyTick: 0,
  };

  SITES.forEach((site, i) => {
    const r = (Math.imul(i + 3, 2654435761) >>> 0) / 4294967296;
    state.plants[site.id] = { growth: r > 0.45 ? 1 : 0.62 + r * 0.7, water: 0.62 + ((r * 7) % 1) * 0.36 };
  });

  const presets = {
    temp: [22.4, 22.5, 22.6, 22.6, 22.7, 22.6, 22.5, 22.6],
    humidity: [67, 68, 69, 70, 69, 68, 69, 68],
    co2: [850, 840, 835, 842, 850, 838, 845, 842],
    ph: [6.1, 6.12, 6.11, 6.13, 6.12, 6.1, 6.11, 6.12],
    ec: [1.8, 1.81, 1.82, 1.81, 1.82, 1.83, 1.82, 1.82],
    water: [75.2, 75.1, 75.0, 74.9, 74.8, 74.7, 74.7, 74.6],
    ppfd: [615, 608, 620, 611, 616, 609, 613, 612],
    o2: [20.8, 20.81, 20.82, 20.82, 20.81, 20.82, 20.83, 20.82],
  };
  for (const key of HISTORY_KEYS) {
    state.history[key] = Array.from({ length: HISTORY_LEN }, (_, i) => {
      const arr = presets[key];
      const base = arr[i % arr.length];
      return Number((base + Math.sin(i * 1.7 + key.length) * (key === 'co2' ? 8 : key === 'ppfd' ? 5 : 0.04)).toFixed(3));
    });
  }

  state.log = INITIAL_LOG.map((entry, i) => ({
    id: state.logSeq++,
    text: entry.text,
    tone: entry.tone,
    time: ['14:28', '14:30', '14:31'][i] || '14:31',
    fresh: false,
  })).reverse();
  state.logVersion = 1;
  return state;
}

export function pushLog(state, text, tone = 'info') {
  state.log.unshift({
    id: state.logSeq++,
    text, tone,
    time: formatClock(state),
    fresh: true,
  });
  if (state.log.length > 8) state.log.length = 8;
  state.logVersion += 1;
  return state.log[0];
}

export function environmentTargets(state) {
  const mode = state.lightMode;
  const tempBase = mode === 'bloom' ? 23.1 : mode === 'night' ? 20.6 : 22.6;
  const humBase = state.mistBoost ? 84.5 : mode === 'night' ? 70.5 : 68.2;
  const sunIn = 44 * daylight(state.clock) * (1 - state.storm * 0.8); // what the window adds
  const ppfdBase = (mode === 'bloom' ? 680 : mode === 'night' ? 18 : 568) + sunIn;
  const co2Base = mode === 'night' ? 905 : mode === 'bloom' ? 780 : 842;
  const o2Base = mode === 'night' ? 20.68 : 20.84;
  return { tempBase, humBase, ppfdBase, co2Base, o2Base };
}

// Advances clock, physical-ish telemetry drift, pump cycle and rolling history.
export function stepEnvironment(state, dt, rng = Math.random) {
  state.elapsed += dt;
  const simDt = dt * (state.timeFast ? TIME_FAST : TIME_LIVE);
  advanceClock(state, simDt);
  stepEnergy(state, dt, simDt / 3600);
  stepPlants(state, dt);
  const env = state.env;
  const t = state.elapsed;
  const tg = environmentTargets(state);

  // Pump countdown
  if (state.pumpActive) {
    state.pumpTimeLeft -= dt;
    if (state.pumpTimeLeft <= 0) {
      state.pumpActive = false;
      state.pumpTimeLeft = 0;
      state.pumpDone += 1;
    }
  }

  const smooth = (cur, target, rate) => cur + (target - cur) * Math.min(1, dt * rate);
  const pulse = state.pumpActive ? 0.4 : 0;
  env.temp = smooth(env.temp, tg.tempBase + Math.sin(t * 0.23) * 0.16 + Math.sin(t * 1.31) * 0.04 - pulse * 0.2, 0.65);
  env.humidity = smooth(env.humidity, tg.humBase + Math.sin(t * 0.41 + 1.2) * 0.85 + Math.sin(t * 1.7) * 0.16, state.mistBoost ? 0.72 : 0.5);
  env.ppfd = smooth(env.ppfd, tg.ppfdBase + Math.sin(t * 0.6) * 6 + pulse * 24, 2.6);
  env.co2 = smooth(env.co2, tg.co2Base + Math.sin(t * 0.19) * 14 + Math.sin(t * 0.77) * 5, 0.45);
  env.o2 = smooth(env.o2, tg.o2Base + Math.sin(t * 0.17 + 0.5) * 0.018, 0.35);
  env.ph = smooth(env.ph, 6.12 + Math.sin(t * 0.11) * 0.035 + (state.pumpActive ? -0.015 : 0), 0.4);
  env.ec = smooth(env.ec, 1.82 + Math.sin(t * 0.09 + 2) * 0.03 + (state.pumpActive ? 0.045 : 0), 0.45);

  // Water is consumed by mist and dosing; show a slow, believable draw.
  const draw = (state.mistBoost ? 0.018 : 0.0035) + (state.pumpActive ? 0.03 : 0);
  // Transpired water condenses on the dehumidifier and returns to the tanks (94 % loop).
  env.water = Math.max(52, Math.min(75, env.water + dt * (0.0052 - draw)));

  // Rolling history every 0.35 s (pushed with small jitter for a live graph).
  state.historyTick += dt;
  if (state.historyTick >= 0.35) {
    state.historyTick = 0;
    const jitter = (amp) => (rng() - 0.5) * amp;
    pushHistory(state, 'temp', env.temp + jitter(0.06));
    pushHistory(state, 'humidity', env.humidity + jitter(0.35));
    pushHistory(state, 'co2', env.co2 + jitter(7));
    pushHistory(state, 'ph', env.ph + jitter(0.012));
    pushHistory(state, 'ec', env.ec + jitter(0.012));
    pushHistory(state, 'water', env.water + jitter(0.03));
    pushHistory(state, 'ppfd', env.ppfd + jitter(7));
    pushHistory(state, 'o2', env.o2 + jitter(0.008));
  }
  return state;
}

function pushHistory(state, key, value) {
  const arr = state.history[key];
  arr.push(Number(value.toFixed(3)));
  if (arr.length > HISTORY_LEN) arr.shift();
}

function advanceClock(state, simDt) {
  const before = state.clock / 3600;
  state.clock += simDt;
  if (state.clock >= 86400) { state.clock -= 86400; state.sol += 1; state.events.push({ type: 'sol' }); }
  const after = state.clock / 3600;
  const crossed = (h) => (before <= after ? before < h && after >= h : h > before || h <= after);
  // 18/6 photoperiod: lamps rest from 23:00 to 05:00.
  // Compared as a flag, so dragging the time slider switches the lamps as well.
  const rest = after >= 23 || after < 5;
  if (rest !== state.lampRest) { state.lampRest = rest; state.events.push({ type: rest ? 'lampsOff' : 'lampsOn' }); }
  if (crossed(18)) state.events.push({ type: 'sunset' });
  const now = state.sol * 86400 + state.clock;
  while (state.messages.length && state.messages[0] <= now) { state.messages.shift(); state.events.push({ type: 'reply' }); }
}

function stepEnergy(state, dt, hours) {
  state.storm += ((state.stormOn ? 1 : 0) - state.storm) * (1 - Math.exp(-dt * 0.7));
  state.panelDust = Math.min(0.9, state.panelDust + dt * (state.storm * 0.012 + 0.0002));
  const e = state.energy;
  const sun = Math.max(0, sunDirection(state.clock)[1]);
  e.solar = PV_PEAK_KW * Math.min(1, sun / 0.8) * (1 - state.storm * 0.82) * (1 - state.panelDust * 0.6);
  e.load = 0.9 + LAMP_KW[state.lightMode] + (state.mistBoost ? 0.15 : 0.03) + (state.pumpActive ? 0.75 : 0);
  const was = e.battery;
  e.battery = Math.max(3, Math.min(100, was + ((e.solar + RTG_KW - e.load) * hours * 100) / BATTERY_KWH));
  if (!state.powerSave && e.battery < 12) { state.powerSave = true; state.events.push({ type: 'lowPower' }); }
  if (state.powerSave && e.battery > 30) { state.powerSave = false; state.events.push({ type: 'powerOk' }); }
}

function stepPlants(state, dt) {
  const light = Math.min(1.1, state.env.ppfd / 600), speed = state.timeFast ? 3 : 1;
  for (const id of Object.keys(state.plants)) {
    const p = state.plants[id];
    if (state.pumpActive) p.water = Math.min(1, p.water + dt * 0.22);
    else p.water = Math.max(0.06, p.water - dt * speed * (state.mistBoost ? 0.0008 : 0.0018));
    if (p.growth < 1 && p.water > 0.2) p.growth = Math.min(1, p.growth + (dt * speed * light) / 80);
  }
}

// Picks the crop. The plant is cut back and starts growing again. Returns kilograms, 0 when unripe.
export function harvestPlant(state, id, species) {
  const p = state.plants[id];
  if (!p || !isRipe(p)) return 0;
  const kg = (SPECIES[species].biomass * 0.62) / 1000;
  p.growth = 0.12;
  state.basket.kg += kg; state.basket.count += 1;
  return kg;
}
