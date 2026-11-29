// Scrapworks — synthesized WebAudio sounds. No audio files, no network.
// Every AudioContext use is guarded: headless Chrome has none.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastThud = 0;
  }

  ensure() {
    if (this.ctx) return this.ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    } catch (e) {
      this.ctx = null;
    }
    return this.ctx;
  }

  pan(x) {
    const ctx = this.ensure();
    if (!ctx || !ctx.createStereoPanner) return null;
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, (x - 640) / 640));
    p.connect(ctx.destination);
    return p;
  }

  noiseBurst(dur, filterFreq, gainVal, out) {
    const ctx = this.ctx;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.value = gainVal;
    src.connect(filter);
    filter.connect(g);
    g.connect(out || ctx.destination);
    src.start();
  }

  tone(freq, dur, type, gainVal, out, slideTo) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainVal, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g);
    g.connect(out || ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  }

  play(name, x = 640, strength = 1) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const out = this.pan(x);
    try {
      switch (name) {
        case 'thud': {
          const now = performance.now();
          if (now - this.lastThud < 50) return; // throttle
          this.lastThud = now;
          this.noiseBurst(0.12, 300, 0.25 * strength, out);
          break;
        }
        case 'snap':
          this.noiseBurst(0.08, 2400, 0.3 * strength, out);
          this.tone(880, 0.06, 'square', 0.12 * strength, out, 220);
          break;
        case 'boom':
          this.tone(90, 0.6, 'sine', 0.6 * strength, out, 32);
          this.noiseBurst(0.5, 500, 0.5 * strength, out);
          break;
        case 'click':
          this.tone(1200, 0.04, 'square', 0.08, out);
          break;
        case 'place':
          this.tone(520, 0.07, 'triangle', 0.15 * strength, out);
          break;
        case 'win':
          [523, 659, 784].forEach((f, i) => {
            setTimeout(() => this.tone(f, 0.22, 'triangle', 0.2, this.pan(x)), i * 110);
          });
          break;
        default:
          break;
      }
    } catch (e) {
      // Audio must never break the game.
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
