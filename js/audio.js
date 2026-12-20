const MUTE_KEY = "strybok-muted";

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = localStorage.getItem(MUTE_KEY) === "1";
    this.musicTimer = null;
    this.step = 0;
    this.biome = "day";
    this.nextNote = 0;
    this.primed = false;
  }

  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.comp = this.ctx.createDynamicsCompressor();
      this.comp.threshold.value = -18;
      this.comp.knee.value = 12;
      this.comp.ratio.value = 3.2;
      this.comp.attack.value = 0.003;
      this.comp.release.value = 0.16;
      this.musicGain.gain.value = 0.2;
      this.sfxGain.gain.value = 0.92;
      this.musicGain.connect(this.master);
      this.sfxGain.connect(this.master);
      this.master.connect(this.comp);
      this.comp.connect(this.ctx.destination);
      this.applyMute();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    if (!this.primed && this.ctx.state === "running") {
      const buffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(this.ctx.destination);
      src.start(0);
      this.primed = true;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    this.applyMute();
  }

  toggle() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  applyMute() {
    if (!this.master) return;
    this.master.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.015);
  }

  ready() {
    this.unlock();
    return this.ctx && !this.muted;
  }

  env(gain, t, a, d, peak) {
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  tone(freq, dur, type, peak, slide, delay = 0) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + dur);
    this.env(gain, t, 0.006, dur, peak);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  noise(dur, peak, hp, delay = 0) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = hp || 400;
    const gain = this.ctx.createGain();
    this.env(gain, t, 0.003, dur, peak);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  jump() {
    this.tone(240, 0.16, "square", 0.22, 680);
    this.tone(480, 0.1, "triangle", 0.12, 920, 0.02);
    this.noise(0.05, 0.08, 1400);
  }

  doubleJump() {
    this.tone(360, 0.18, "sawtooth", 0.16, 980);
    this.tone(720, 0.14, "triangle", 0.16, 1280, 0.03);
    this.noise(0.08, 0.1, 900);
  }

  coin(combo = 0) {
    const climb = Math.pow(2, Math.min(combo, 10) / 12);
    const a = 988 * climb;
    const b = 1480 * climb;
    this.tone(a, 0.07, "square", 0.2);
    this.tone(b, 0.12, "triangle", 0.18, null, 0.045);
    this.tone(b * 1.25, 0.08, "sine", 0.1, null, 0.08);
  }

  bump() {
    this.tone(160, 0.12, "square", 0.24, 70);
    this.noise(0.06, 0.16, 300);
  }

  stomp() {
    this.noise(0.09, 0.32, 180);
    this.tone(120, 0.14, "sawtooth", 0.26, 48);
  }

  splat() {
    this.tone(520, 0.08, "triangle", 0.16, 880);
    this.tone(240, 0.1, "square", 0.12, 120);
    this.noise(0.06, 0.12, 1400);
  }

  crunch() {
    this.tone(360, 0.07, "square", 0.12, 180);
    this.noise(0.05, 0.1, 900);
  }

  death() {
    this.tone(420, 0.12, "triangle", 0.16, 180);
    this.tone(220, 0.22, "square", 0.14, 90, 0.06);
    this.tone(140, 0.28, "sine", 0.12, 70, 0.12);
  }

  power() {
    [392, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, "triangle", 0.18, null, i * 0.07));
  }

  hurt() {
    this.tone(260, 0.18, "sawtooth", 0.22, 70);
    this.noise(0.1, 0.18, 400);
  }

  spring() {
    this.tone(220, 0.18, "square", 0.2, 760);
    this.tone(440, 0.12, "triangle", 0.12, 980, 0.04);
  }

  dash() {
    this.noise(0.1, 0.18, 700);
    this.tone(420, 0.12, "sawtooth", 0.14, 140);
  }

  fire() {
    this.tone(520, 0.12, "sawtooth", 0.18, 140);
    this.noise(0.08, 0.12, 600);
  }

  pistol() {
    this.noise(0.055, 0.46, 1100);
    this.tone(190, 0.07, "square", 0.3, 70);
    this.tone(980, 0.045, "sawtooth", 0.14, 240);
    this.tone(140, 0.09, "triangle", 0.16, 50, 0.01);
  }

  rifle() {
    this.noise(0.04, 0.34, 1400);
    this.tone(150, 0.05, "square", 0.24, 55);
    this.tone(720, 0.035, "sawtooth", 0.1, 180);
  }

  empty() {
    this.tone(210, 0.035, "square", 0.12, 90);
    this.noise(0.03, 0.08, 1800);
  }

  reload(kind) {
    this.tone(380, 0.05, "square", 0.16, 160);
    this.noise(0.04, 0.14, 700, 0.07);
    this.tone(240, 0.06, "triangle", 0.12, 120, 0.16);
    const rack = kind === "rifle" ? 0.95 : 0.62;
    this.tone(300, 0.06, "square", 0.18, 110, rack);
    this.noise(0.05, 0.16, 500, rack + 0.03);
  }

  reloadDone(kind) {
    this.tone(kind === "rifle" ? 180 : 260, 0.05, "square", 0.2, 80);
    this.noise(0.035, 0.12, 900);
  }

  pickupGun() {
    this.tone(520, 0.08, "triangle", 0.16);
    this.tone(780, 0.12, "sine", 0.14, null, 0.06);
    this.tone(1040, 0.1, "triangle", 0.1, null, 0.12);
  }

  checkpoint() {
    this.tone(523, 0.12, "sine", 0.16);
    this.tone(784, 0.18, "triangle", 0.16, null, 0.08);
  }

  bossHit() {
    this.crunch();
    this.tone(98, 0.28, "sawtooth", 0.26, 42);
    this.tone(196, 0.16, "square", 0.14, 70, 0.05);
  }

  fanfare() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => {
      this.tone(f, 0.2, "triangle", 0.2, null, i * 0.11);
      this.tone(f * 0.5, 0.2, "sine", 0.1, null, i * 0.11);
    });
  }

  saw() { this.noise(0.05, 0.06, 1800); }

  charge() {
    this.tone(640, 0.08, "square", 0.08, 980);
  }

  enemyShot() {
    this.noise(0.04, 0.22, 900);
    this.tone(240, 0.06, "square", 0.16, 90);
  }

  spit() {
    this.tone(180, 0.08, "sine", 0.14, 90);
    this.noise(0.05, 0.1, 400);
  }

  iceCrack() {
    this.noise(0.07, 0.2, 2200);
    this.tone(880, 0.05, "triangle", 0.08, 420);
  }

  crumble() {
    this.noise(0.12, 0.22, 240);
    this.tone(90, 0.1, "square", 0.12, 40);
  }

  meteor() {
    this.tone(420, 0.1, "sawtooth", 0.1, 140);
  }

  startMusic(biome) {
    this.biome = biome || "day";
    this.unlock();
    if (!this.ctx) return;
    this.stopMusic();
    this.step = 0;
    this.nextNote = this.ctx.currentTime + 0.05;
    this.musicTimer = setInterval(() => this.schedule(), 40);
  }

  stopMusic() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  schedule() {
    if (!this.ctx || this.muted) return;
    const tempo = this.biome === "lava" ? 0.18 : this.biome === "night" ? 0.28 : this.biome === "winter" ? 0.24 : 0.2;
    while (this.nextNote < this.ctx.currentTime + 0.2) {
      this.playStep(this.nextNote, this.step);
      this.nextNote += tempo;
      this.step++;
    }
  }

  playStep(t, step) {
    const scales = {
      day: [262, 294, 330, 392, 440, 523, 587],
      night: [220, 247, 262, 330, 349, 392, 440],
      winter: [294, 330, 370, 440, 494, 554, 659],
      lava: [196, 220, 233, 262, 294, 311, 349]
    };
    const scale = scales[this.biome] || scales.day;
    const bass = scale[0] / 2;
    if (step % 2 === 0) this.musicTone(t, bass, 0.16, "sine", 0.22);
    if (step % 4 === 0) this.musicTone(t, scale[(step / 4) % scale.length], 0.22, this.biome === "lava" ? "sawtooth" : "triangle", 0.12);
    if (step % 8 === 6) this.musicTone(t, scale[(step + 3) % scale.length] * 2, 0.12, "sine", 0.06);
    if (this.biome === "night" && step % 8 === 2) this.musicTone(t, scale[4] * 2, 0.3, "sine", 0.04);
  }

  musicTone(t, freq, dur, type, peak) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
}
