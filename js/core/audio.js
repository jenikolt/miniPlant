// MINIPLANT — tiny generative soundscape (Web Audio, zero audio files).
// Starts only after a user gesture (sound toggle), so autoplay policies are respected.

export class AudioEngine {
  constructor() {
    this.enabled = false;
    this.ctx = null;
    this.master = null;
    this.nodes = [];
    this.chirpTimer = null;
    this.mode = 'veg';
    // iOS stops the context when the app goes to the background.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.enabled && this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    });
  }

  async enable() {
    if (!this.ctx) this._build();
    if (this.ctx.state !== 'running') await this.ctx.resume();
    this.enabled = true;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0.55, now, 0.4);
    this._startChirps();
    this.click(660);
  }

  disable() {
    this.enabled = false;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0.0001, now, 0.25);
    if (this.chirpTimer) { clearInterval(this.chirpTimer); this.chirpTimer = null; }
  }

  async toggle() {
    if (this.enabled) { this.disable(); return false; }
    await this.enable();
    return true;
  }

  _build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    this.ctx = ctx;
    const master = ctx.createGain();
    master.gain.value = 0.0001;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 3;
    master.connect(comp); comp.connect(ctx.destination);
    this.master = master;

    // Warm ventilation rumble: filtered pink-ish noise.
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf; noise.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240; lp.Q.value = 0.6;
    const ng = ctx.createGain(); ng.gain.value = 0.2;
    noise.connect(lp); lp.connect(ng); ng.connect(master); noise.start();
    this.rumbleFilter = lp;

    // Electrical hum of grow lamps.
    const hum = ctx.createOscillator(); hum.type = 'sine'; hum.frequency.value = 58;
    const hum2 = ctx.createOscillator(); hum2.type = 'triangle'; hum2.frequency.value = 116.4;
    const hg = ctx.createGain(); hg.gain.value = 0.035;
    const hg2 = ctx.createGain(); hg2.gain.value = 0.012;
    hum.connect(hg); hg.connect(master);
    hum2.connect(hg2); hg2.connect(master);
    hum.start(); hum2.start();
    this.humGain = hg;
    this.nodes.push(noise, hum, hum2);
  }

  _startChirps() {
    if (this.chirpTimer) clearInterval(this.chirpTimer);
    this.chirpTimer = setInterval(() => {
      if (!this.enabled || !this.ctx) return;
      const notes = [523.25, 659.25, 783.99, 880, 987.77];
      const f = notes[Math.floor(Math.random() * notes.length)];
      this._tone(f, 0.07, 'sine', 0.022, 0.6);
      if (Math.random() > 0.55) setTimeout(() => this._tone(f * 1.5, 0.06, 'sine', 0.015, 0.4), 160);
    }, 5200);
  }

  _tone(freq, dur = 0.12, type = 'sine', vol = 0.08, when = 0) {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  click(freq = 420) {
    if (!this.enabled) return;
    this._tone(freq, 0.055, 'triangle', 0.05);
    this._tone(freq * 1.5, 0.04, 'sine', 0.025, 0.03);
  }

  notify(kind = 'ok') {
    if (!this.enabled) return;
    const base = kind === 'ok' ? 523.25 : kind === 'warn' ? 392 : 440;
    this._tone(base, 0.12, 'sine', 0.055);
    this._tone(base * (kind === 'ok' ? 1.5 : 1.25), 0.16, 'sine', 0.045, 0.09);
  }

  mist(on) {
    if (!this.enabled || !this.ctx) return;
    const t0 = this.ctx.currentTime;
    this.rumbleFilter.frequency.cancelScheduledValues(t0);
    this.rumbleFilter.frequency.setTargetAtTime(on ? 520 : 240, t0, 0.35);
    this._tone(on ? 760 : 420, 0.22, 'sine', 0.028);
  }

  pump() {
    if (!this.enabled) return;
    for (let i = 0; i < 3; i += 1) this._tone(180 + i * 34, 0.16, 'sawtooth', 0.024, i * 0.14);
    this._tone(680, 0.14, 'sine', 0.035, 0.46);
  }

  setMode(mode) {
    this.mode = mode;
    if (!this.enabled || !this.ctx) return;
    const t0 = this.ctx.currentTime;
    const gain = mode === 'night' ? 0.018 : mode === 'bloom' ? 0.036 : 0.03;
    this.humGain.gain.setTargetAtTime(gain, t0, 0.3);
    this.notify('ok');
  }
}

export const audio = new AudioEngine();
