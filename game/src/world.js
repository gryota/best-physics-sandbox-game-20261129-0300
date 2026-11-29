// Scrapworks world: the parts in the yard, the score, the dust and sparks,
// and the per-frame chores that are not physics — bomb fuses ticking down,
// motor wheels driving, and the yard keeping its own tally.

import { SCORE } from './config.js';
import { PhysicsWorld } from './physics.js';

export class GameWorld {
  constructor() {
    this.physics = new PhysicsWorld();
    this.parts = new Map(); // partId -> part record
    this.effects = []; // {x, y, vx, vy, life, maxLife, size, color, kind}
    this.score = 0;
    this.partsPlaced = 0;
    this.beamsBroken = 0;
    this.cratesToppled = 0;
    this.challenge = null; // {id, title, blurb, goal, won, ...}
    this.challengeWon = false;
    this.motorDirection = 1;
    this.windOn = false;
    this.lowGravity = false;
    this.flash = 0; // bomb flash, 0..1, decays
    this.shake = 0; // screen shake, decays
    this.events = []; // recent feed lines for the status bar

    this.physics.onBreak = (c, x, y) => this.onLinkBreak(c, x, y);
    this.physics.onImpact = (x, y, strength) => this.onImpact(x, y, strength);
  }

  addPart(part) {
    if (!part) return null;
    this.parts.set(part.id, part);
    this.partsPlaced += 1;
    this.score += SCORE.partPlaced;
    return part;
  }

  removePart(partId) {
    const part = this.parts.get(partId);
    if (!part) return;
    this.physics.removePart(partId);
    this.parts.delete(partId);
    this.burst(partCenter(part).x, partCenter(part).y, 6, '#c9a06a', 'dust');
  }

  clear() {
    this.physics.clearAll();
    this.parts.clear();
    this.effects = [];
    this.challenge = null;
    this.challengeWon = false;
    this.cratesToppled = 0;
  }

  loadChallenge(challenge) {
    this.clear();
    this.challenge = { ...challenge, won: false };
  }

  onLinkBreak(c, x, y) {
    this.beamsBroken += 1;
    this.score += SCORE.beamBroken;
    this.burst(x, y, 10, '#d9a55e', 'splinter');
    this.burst(x, y, 5, '#8a8a8a', 'dust');
    this.log('A beam snapped!');
    if (this.onSound) this.onSound('snap', x, y);
  }

  onImpact(x, y, strength) {
    if (strength < 0.08) return;
    this.burst(x, y, 2, '#b9a98c', 'dust');
    if (this.onSound) this.onSound('thud', x, y, Math.min(1, strength * 4));
  }

  // Dust, sparks and splinters: purely visual, no physics.
  burst(x, y, n, color, kind) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 0.5 + Math.random() * 2.4;
      this.effects.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1,
        life: 22 + Math.random() * 18,
        maxLife: 40,
        size: 2 + Math.random() * 4,
        color,
        kind,
      });
    }
    if (this.effects.length > 400) this.effects.splice(0, this.effects.length - 400);
  }

  detonate(bomb) {
    const { x, y } = bomb.p;
    this.physics.explode(x, y, 190, 16);
    this.burst(x, y, 26, '#ff9d2e', 'spark');
    this.burst(x, y, 18, '#5a5a5a', 'dust');
    this.flash = 1;
    this.shake = 10;
    this.log('BOOM!');
    if (this.onSound) this.onSound('boom', x, y);
    this.removePart(bomb.partId);
  }

  // Wheels with a motor drive forward when they touch the ground.
  driveWheels() {
    for (const part of this.parts.values()) {
      if (part.kind !== 'wheel' || !part.motor) continue;
      const p = part.particles[0];
      if (!p.grounded) continue;
      p.px -= 0.55 * this.motorDirection; // push the previous position back = roll
      part.spin += 0.18 * this.motorDirection;
    }
  }

  tick() {
    // Bomb fuses.
    for (const bomb of [...this.physics.bombs]) {
      bomb.fuse -= 1;
      if (bomb.fuse === 40) this.burst(bomb.p.x, bomb.p.y, 3, '#ff5a2e', 'spark');
      if (bomb.fuse <= 0) this.detonate(bomb);
    }
    this.driveWheels();
    this.physics.step();
    // Effects age.
    for (const e of this.effects) {
      e.x += e.vx;
      e.y += e.vy;
      e.vy += 0.06;
      e.life -= 1;
    }
    this.effects = this.effects.filter((e) => e.life > 0);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - 0.06);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.5);
  }

  winChallenge() {
    if (!this.challenge || this.challenge.won) return;
    this.challenge.won = true;
    this.challengeWon = true;
    this.score += SCORE.challengeWon;
    this.log(`Challenge complete: ${this.challenge.title}! +${SCORE.challengeWon}`);
    if (this.onSound) this.onSound('win', 640, 300);
    if (this.onWin) this.onWin(this.challenge);
  }

  log(line) {
    this.events.unshift(line);
    if (this.events.length > 4) this.events.pop();
  }
}

export function partCenter(part) {
  const ps = part.particles;
  let x = 0;
  let y = 0;
  for (const p of ps) { x += p.x; y += p.y; }
  return { x: x / ps.length, y: y / ps.length };
}
