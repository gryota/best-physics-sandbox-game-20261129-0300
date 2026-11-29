// Scrapworks — GameWorld: owns the physics, parts, score, effects,
// challenge state and the event feed.
import { PhysicsWorld } from './physics.js';
import { SCORE } from './config.js';
import { CHALLENGE_BUILDERS } from './challenges.js';

export class GameWorld {
  constructor(sound) {
    this.physics = new PhysicsWorld();
    this.sound = sound;
    this.parts = new Map();
    this.effects = [];
    this.score = 0;
    this.snapped = 0;
    this.partsBuilt = 0;
    this.challengeId = null;
    this.challengeMeta = {};
    this.challengeWon = false;
    this.windOn = false;
    this.flash = 0;
    this.shake = 0;
    this.time = 0;
    this.motorDirection = 1;
    this.feed = [];
    this.onWin = null; // (challengeId) => void, wired by main.js

    this.physics.onBreak = (c) => this.onLinkBreak(c);
    this.physics.onImpact = (x, y, speed) => this.onImpact(x, y, speed);
  }

  addPart(part) {
    for (const p of part.particles) p.partId = part.id;
    for (const c of part.constraints) c.partId = part.id;
    this.parts.set(part.id, part);
    this.score += SCORE.part;
    this.partsBuilt++;
    return part;
  }

  removePart(id) {
    const part = this.parts.get(id);
    if (!part) return;
    this.parts.delete(id);
    const dead = new Set(part.particles);
    this.physics.particles = this.physics.particles.filter((p) => !dead.has(p));
    const deadLinks = new Set(part.constraints);
    this.physics.constraints = this.physics.constraints.filter((c) => !deadLinks.has(c));
    this.physics.bombs = this.physics.bombs.filter((b) => b.part.id !== id);
  }

  clear() {
    this.parts.clear();
    this.physics.particles = [];
    this.physics.constraints = [];
    this.physics.bombs = [];
    this.physics.floorGap = null;
    this.effects = [];
    this.challengeWon = false;
    this.flash = 0;
    this.shake = 0;
  }

  loadChallenge(id) {
    this.clear();
    this.challengeId = id;
    this.challengeMeta = CHALLENGE_BUILDERS[id](this) || {};
  }

  onLinkBreak(c) {
    this.score += SCORE.beamBroken;
    this.snapped++;
    const mx = (c.a.x + c.b.x) / 2;
    const my = (c.a.y + c.b.y) / 2;
    this.burst(mx, my, 10, '#d8a35a', 'splinter');
    if (this.sound) this.sound.play('snap', mx, 0.8);
    this.log(`Snap! A beam broke. +${SCORE.beamBroken}`);
  }

  onImpact(x, y, speed) {
    if (speed < 6) return;
    this.burst(x, y - 4, Math.min(8, Math.floor(speed)), '#b99c72', 'dust');
    if (this.sound) this.sound.play('thud', x, Math.min(1, speed / 12));
  }

  burst(x, y, n, color, kind) {
    for (let i = 0; i < n; i++) {
      if (this.effects.length > 400) return;
      const a = Math.random() * Math.PI * 2;
      const sp = 1 + Math.random() * 3;
      this.effects.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1,
        life: 0, maxLife: 24 + Math.random() * 20,
        color, size: 2 + Math.random() * 3, kind,
      });
    }
  }

  detonate(bombPart) {
    const p = bombPart.particles[0];
    this.physics.explode(p.x, p.y, 190, 16);
    this.burst(p.x, p.y, 26, '#ffb347', 'spark');
    this.burst(p.x, p.y, 14, '#8a8a8a', 'dust');
    this.flash = 1;
    this.shake = 14;
    if (this.sound) this.sound.play('boom', p.x, 1);
    this.log('BOOM!');
    this.removePart(bombPart.id);
  }

  driveWheels() {
    for (const part of this.parts.values()) {
      if (part.kind !== 'wheel' || !part.motor) continue;
      const p = part.particles[0];
      if (p.grounded) {
        p.px -= 0.55 * this.motorDirection;
        part.spin += 0.18 * this.motorDirection;
      }
    }
  }

  tick() {
    this.time++;
    // Bomb fuses.
    const due = [];
    for (const b of this.physics.bombs) {
      b.fuse--;
      if (b.fuse <= 0) due.push(b.part);
    }
    for (const part of due) this.detonate(part);
    this.driveWheels();
    this.physics.wind = this.windOn ? Math.sin(this.time * 0.02) * 0.06 : 0;
    this.physics.step();
    for (const e of this.effects) {
      e.life++;
      e.x += e.vx;
      e.y += e.vy;
      e.vy += e.kind === 'dust' ? -0.02 : 0.12;
      e.vx *= 0.98;
    }
    this.effects = this.effects.filter((e) => e.life < e.maxLife);
    this.flash *= 0.9;
    this.shake *= 0.88;
    if (this.shake < 0.2) this.shake = 0;
  }

  winChallenge() {
    if (this.challengeWon) return;
    this.challengeWon = true;
    this.score += SCORE.challengeWon;
    this.log(`Challenge complete! +${SCORE.challengeWon}`);
    if (this.sound) this.sound.play('win', 640, 1);
    if (this.onWin) this.onWin(this.challengeId);
  }

  log(msg) {
    this.feed.unshift(msg);
    if (this.feed.length > 4) this.feed.pop();
  }

  partCenter(part) {
    let x = 0, y = 0;
    for (const p of part.particles) { x += p.x; y += p.y; }
    const n = part.particles.length || 1;
    return { x: x / n, y: y / n };
  }
}
