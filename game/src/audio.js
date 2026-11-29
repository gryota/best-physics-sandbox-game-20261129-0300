// Scrapworks audio: every sound is synthesized with WebAudio — no audio
// files, no network. Thuds are filtered noise, snaps are short cracks, the
// boom is a low sine drop, and the win is a little three-note chime.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastThud = 0;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  play(name, x, strength = 0.5) {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx || this.ctx.state === 'suspended') {
      if (this.ctx) this.ctx.resume().catch(() => {});
      if (!this.ctx || this.ctx.state !== 'running') return;
    }
    // Pan by horizontal position so a crash on the left sounds left.
    const pan = Math.max(-0.8, Math.min(0.8, (x / 1280) * 2 - 1));
    const now = this.ctx.currentTime;
    if (name === 'thud') {
      if (now - this.lastThud < 0.05) return;
      this.lastThud = now;
      this.noiseBurst(now, 0.12, 300 + strength * 300, 0.25 * strength, pan);
    } else if (name === 'snap') {
      this.noiseBurst(now, 0.07, 1800, 0.4, pan);
      this.tone(now, 220, 0.06, 'square', 0.12, pan);
    } else if (name === 'boom') {
      this.tone(now, 90, 0.5, 'sine', 0.7, pan, 30);
      this.noiseBurst(now, 0.4, 500, 0.5, pan);
    } else if (name === 'click') {
      this.tone(now, 660, 0.05, 'sine', 0.15, 0);
    } else if (name === 'win') {
      [523, 659, 784].forEach((f, i) => this.tone(now + i * 0.12, f, 0.22, 'triangle', 0.3, 0));
    } else if (name === 'place') {
      this.tone(now, 440, 0.05, 'triangle', 0.18, pan);
    }
  }

  tone(when, freq, dur, type, vol, pan, slideTo) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const panner = this.ctx.createStereoPanner();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, when + dur);
    gain.gain.setValueAtTime(vol, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + dur);
    panner.pan.value = pan;
    osc.connect(gain).connect(panner).connect(this.ctx.destination);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  }

  noiseBurst(when, dur, cutoff, vol, pan) {
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + dur);
    const panner = this.ctx.createStereoPanner();
    panner.pan.value = pan;
    src.connect(filter).connect(gain).connect(panner).connect(this.ctx.destination);
    src.start(when);
  }
}
