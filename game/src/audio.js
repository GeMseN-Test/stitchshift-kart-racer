// audio.js — tiny WebAudio synth: engine hum, countdown, pickups, boosts, hits.
// No audio files, everything is oscillators; M mutes.
export class GameAudio {
  constructor() { this.ctx = null; this.muted = false; this.engine = null; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth'; osc.frequency.value = 55; gain.gain.value = 0;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 420;
      osc.connect(filter).connect(gain).connect(this.ctx.destination);
      osc.start();
      this.engine = { osc, gain, filter };
    } catch { this.ctx = null; }
  }
  setEngine(speedFrac, racing) {
    if (!this.engine || this.muted) { if (this.engine) this.engine.gain.gain.value = 0; return; }
    const t = this.ctx.currentTime;
    this.engine.osc.frequency.setTargetAtTime(52 + speedFrac * 165, t, 0.06);
    this.engine.filter.frequency.setTargetAtTime(380 + speedFrac * 900, t, 0.08);
    this.engine.gain.gain.setTargetAtTime(racing ? 0.028 + speedFrac * 0.03 : 0, t, 0.09);
  }
  tone(freq, dur = 0.14, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  play(event) {
    if (!this.ctx || this.muted) return;
    switch (event.type) {
      case 'count': this.tone(440, 0.16, 'square', 0.07); break;
      case 'go': this.tone(880, 0.4, 'square', 0.09); this.tone(1320, 0.4, 'sine', 0.08, null, 0.05); break;
      case 'pickup': this.tone(740, 0.1, 'sine', 0.1, 1180); break;
      case 'itemReady': this.tone(990, 0.12, 'triangle', 0.11); this.tone(1480, 0.16, 'triangle', 0.09, null, 0.09); break;
      case 'boost': case 'ripcord': this.tone(320, 0.45, 'sawtooth', 0.06, 980); break;
      case 'driftBoost': this.tone(420, 0.5, 'sawtooth', 0.07, event.tier === 'PINK' ? 1560 : 1100); break;
      case 'throw': this.tone(900, 0.18, 'sine', 0.08, 420); break;
      case 'drop': this.tone(520, 0.16, 'sine', 0.08, 260); break;
      case 'shield': this.tone(660, 0.25, 'triangle', 0.1, 990); break;
      case 'blocked': this.tone(1180, 0.2, 'triangle', 0.12); break;
      case 'hitPlayer': this.tone(220, 0.35, 'square', 0.1, 90); break;
      case 'hitRival': this.tone(560, 0.2, 'square', 0.07, 180); break;
      case 'bump': this.tone(150, 0.12, 'square', 0.08, 90); break;
      case 'lap': this.tone(784, 0.16, 'triangle', 0.1); this.tone(1046, 0.22, 'triangle', 0.1, null, 0.13); break;
      case 'finish':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.12, null, i * 0.15));
        break;
      default: break;
    }
  }
}
