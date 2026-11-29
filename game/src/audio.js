// audio.js — Wreckyard's sounds, synthesised with WebAudio. No audio files.
// One job: turn game events (thud, snap, boom, click) into short sounds.
// The context is created on the first user gesture; silent until then.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.master = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  unlock() { this.ensure(); }

  tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(slideTo, 1), t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, gain, lowpass) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  click() { this.tone(660, 0.06, 'square', 0.12); }
  place() { this.tone(320, 0.09, 'triangle', 0.2, 180); }
  thud(power = 0.5) { this.tone(90, 0.12, 'sine', 0.25 * power + 0.08, 45); this.noise(0.08, 0.1 * power, 400); }
  snap() { this.noise(0.09, 0.3, 2400); this.tone(180, 0.07, 'sawtooth', 0.1, 90); }
  boom() {
    this.noise(0.7, 0.6, 500);
    this.tone(70, 0.6, 'sine', 0.5, 28);
    this.tone(140, 0.25, 'square', 0.12, 50);
  }
  win() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.22, 'triangle', 0.22), i * 110);
    });
  }
  lose() { this.tone(220, 0.4, 'sawtooth', 0.12, 110); }
}
