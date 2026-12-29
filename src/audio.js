// Synthesised audio: Master <- Music, SFX. No sound files.
export class AudioSys {
  constructor() {
    this.ctx = null;
    this.vol = 0.7;
    this.last = {};
    this.intensity = 0;
    this.streak = 0;
    this.streakT = 0;
    this.step = 0;
    this.nextT = 0;
  }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const ctx = (this.ctx = new C());
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -8; limiter.ratio.value = 12;
    limiter.attack.value = 0.003; limiter.release.value = 0.2;
    this.master = ctx.createGain();
    this.master.connect(limiter).connect(ctx.destination);
    this.sfx = ctx.createGain(); this.sfx.gain.value = 0.8; this.sfx.connect(this.master);
    this.duck = ctx.createGain(); this.duck.connect(this.master);
    this.music = ctx.createGain(); this.music.gain.value = 0.32; this.music.connect(this.duck);
    const len = ctx.sampleRate;
    this.noiseBuf = ctx.createBuffer(1, len, len);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.setVol(this.vol);
    this.nextT = ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 50);
  }

  setVol(v) {
    this.vol = v;
    if (this.master) this.master.gain.value = v * v; // squared slider feels even
  }

  setPaused(p) {
    if (this.duck) this.duck.gain.setTargetAtTime(p ? 0.25 : 1, this.ctx.currentTime, 0.1);
  }

  osc(type, f0, f1, dur, vol, delay = 0, bus = this.sfx) {
    const ctx = this.ctx, t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus);
    o.start(t); o.stop(t + dur + 0.02);
  }

  noise(dur, vol, freq, type = 'bandpass', delay = 0, bus = this.sfx) {
    const ctx = this.ctx, t = ctx.currentTime + delay;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = this.noiseBuf; s.loop = true;
    f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(bus);
    s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }

  // Rate-limited one-shots so a crowd of hits does not turn into a wall of noise.
  play(name) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime, def = SFX[name];
    if (now - (this.last[name] ?? -1) < def.gap) return;
    this.last[name] = now;
    def.fn(this, 1 + (Math.random() - 0.5) * 0.12);
  }

  gem() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.streakT > 0.8) this.streak = 0;
    if (now - this.streakT < 0.03) return;
    this.streakT = now;
    this.streak = Math.min(this.streak + 1, 14);
    this.osc('sine', 620 * Math.pow(2, this.streak / 12), 620 * Math.pow(2, this.streak / 12), 0.09, 0.14);
  }

  // Music: 112 BPM, 4-bar loop. Layers come in with intensity (0..1).
  schedule() {
    const ctx = this.ctx;
    if (ctx.state !== 'running') return;
    if (this.nextT < ctx.currentTime) this.nextT = ctx.currentTime + 0.05;
    const stepLen = 60 / 112 / 4;
    while (this.nextT < ctx.currentTime + 0.2) {
      this.playStep(this.step, this.nextT - ctx.currentTime);
      this.step = (this.step + 1) % 64;
      this.nextT += stepLen;
    }
  }

  playStep(step, delay) {
    const bar = step >> 4, s = step & 15, I = this.intensity, m = this.music;
    const root = [110, 87.31, 130.81, 98][bar];
    const third = bar === 0 ? 1.189 : 1.26;
    if (s % 4 === 0) this.osc('sine', 150, 45, 0.14, 0.9, delay, m);
    if ([0, 3, 6, 10, 12, 14].includes(s)) this.osc('sawtooth', root, root, 0.16, 0.22, delay, m);
    if (I > 0.12 && s % 2 === 0) {
      const n = [1, third, 1.5, 2, 1.5, third, 2, 1.5][s / 2];
      this.osc('triangle', root * 2 * n, root * 2 * n, 0.12, 0.2 * Math.min(1, I * 1.6), delay, m);
    }
    if (I > 0.35 && s % 2 === 1) this.noise(0.04, 0.12 * I, 7000, 'highpass', delay, m);
    if (I > 0.6 && [0, 6, 8, 11].includes(s)) {
      const n = [2, 1.5, third * 2, 3][[0, 6, 8, 11].indexOf(s)];
      this.osc('square', root * 2 * n, root * 2 * n, 0.2, 0.07 * I, delay, m);
    }
    if (I > 0.35 && s % 8 === 4) this.noise(0.09, 0.2 * I, 1800, 'bandpass', delay, m);
  }
}

const SFX = {
  shoot: { gap: 0.05, fn: (a, p) => a.osc('square', 820 * p, 380 * p, 0.07, 0.06) },
  hit: { gap: 0.045, fn: (a, p) => a.noise(0.05, 0.14, 1900 * p) },
  kill: { gap: 0.05, fn: (a, p) => { a.osc('triangle', 320 * p, 110, 0.13, 0.16); a.noise(0.08, 0.1, 900); } },
  coin: { gap: 0.05, fn: (a) => { a.osc('square', 1250, 1250, 0.06, 0.06); a.osc('square', 1660, 1660, 0.1, 0.06, 0.06); } },
  heal: { gap: 0.1, fn: (a) => { a.osc('sine', 520, 780, 0.2, 0.16); a.osc('sine', 780, 1040, 0.25, 0.12, 0.1); } },
  hurt: { gap: 0.15, fn: (a) => { a.osc('sawtooth', 220, 70, 0.28, 0.22); a.noise(0.18, 0.2, 500, 'lowpass'); } },
  level: { gap: 0.2, fn: (a) => [523, 659, 784, 1047].forEach((f, i) => a.osc('triangle', f, f, 0.22, 0.16, i * 0.07)) },
  pick: { gap: 0.05, fn: (a) => { a.osc('triangle', 660, 990, 0.12, 0.14); } },
  nova: { gap: 0.2, fn: (a) => { a.osc('sine', 150, 40, 0.45, 0.3); a.noise(0.3, 0.12, 600, 'lowpass'); } },
  zap: { gap: 0.08, fn: (a, p) => { a.osc('sawtooth', 1700 * p, 260, 0.12, 0.08); a.noise(0.08, 0.08, 4500, 'highpass'); } },
  boom: { gap: 0.07, fn: (a, p) => { a.noise(0.28, 0.24, 380 * p, 'lowpass'); a.osc('sine', 110, 40, 0.22, 0.2); } },
  blade: { gap: 0.07, fn: (a, p) => a.noise(0.05, 0.08, 3200 * p) },
  boss: { gap: 1, fn: (a) => { a.osc('sawtooth', 82, 55, 1.1, 0.3); a.osc('sawtooth', 123, 82, 1.1, 0.18); a.noise(0.8, 0.12, 300, 'lowpass'); } },
  bossDie: { gap: 1, fn: (a) => { a.noise(0.9, 0.35, 260, 'lowpass'); [392, 523, 659, 784, 1047].forEach((f, i) => a.osc('triangle', f, f, 0.3, 0.16, 0.15 + i * 0.08)); } },
  over: { gap: 1, fn: (a) => [392, 330, 262, 196].forEach((f, i) => a.osc('triangle', f, f, 0.4, 0.2, i * 0.18)) },
};
