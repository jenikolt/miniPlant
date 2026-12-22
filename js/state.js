// MINIPLANT — application state and live environment simulation.
// Pure data + deterministic-ish drift. No DOM and no Three.js here.

import { INITIAL_LOG } from './config.js';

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
  const ppfdBase = mode === 'bloom' ? 724 : mode === 'night' ? 38 : 612;
  const co2Base = mode === 'night' ? 905 : mode === 'bloom' ? 780 : 842;
  const o2Base = mode === 'night' ? 20.68 : 20.84;
  return { tempBase, humBase, ppfdBase, co2Base, o2Base };
}

// Advances clock, physical-ish telemetry drift, pump cycle and rolling history.
export function stepEnvironment(state, dt, rng = Math.random) {
  state.elapsed += dt;
  state.clock = (state.clock + dt * 2.4) % 86400;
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
  env.water = Math.max(52, env.water - dt * draw);
  if (state.mistBoost && state.log.length && !state.mistLogged) state.mistLogged = true;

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

export function registerMistStart(state) {
  state.mistLogged = false;
}
