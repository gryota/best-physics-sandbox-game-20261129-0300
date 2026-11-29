// Scrapworks physics: a small verlet engine written for this game.
//
// Everything in the yard is a Particle (a point with a previous position, so
// velocity is implicit) joined by Constraints (distance links that pull two
// particles back to their rest length). Beams are two particles and one stiff
// link; crates are four particles and six links; ropes are chains of loose
// links that only resist stretching. Circles collide as circles, beams
// collide as capsules, and the ground and walls are hard limits. Links snap
// when stretched past their break strain, which is what makes a tower fall
// apart instead of bending forever.

import { WORLD } from './config.js';

let nextParticleId = 1;
let nextConstraintId = 1;
let nextPartId = 1;

export function makeParticle(x, y, radius, invMass) {
  return {
    id: nextParticleId++,
    x, y, px: x, py: y,
    r: radius,
    invMass,
    pinned: false,
    grounded: false,
    partId: 0,
    stress: 0,
  };
}

export function makeConstraint(a, b, type, stiffness, breakStrain, partId) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    id: nextConstraintId++,
    a, b,
    rest: Math.hypot(dx, dy),
    type, // 'beam' | 'rope' | 'spring'
    stiffness,
    breakStrain,
    partId,
    broken: false,
    strain: 0,
  };
}

export function newPartId() {
  return nextPartId++;
}

export class PhysicsWorld {
  constructor() {
    this.particles = [];
    this.constraints = [];
    this.bombs = [];
    this.gravity = WORLD.gravity;
    this.wind = 0;
    this.paused = false;
    this.time = 0;
    this.onBreak = null; // (constraint, x, y) => void
    this.onImpact = null; // (x, y, strength) => void
  }

  addParticle(p) {
    if (this.particles.length >= WORLD.maxParticles) return null;
    this.particles.push(p);
    return p;
  }

  addConstraint(c) {
    if (this.constraints.length >= WORLD.maxConstraints) return null;
    this.constraints.push(c);
    return c;
  }

  removePart(partId) {
    this.particles = this.particles.filter((p) => p.partId !== partId);
    this.constraints = this.constraints.filter((c) => c.partId !== partId);
    this.bombs = this.bombs.filter((b) => b.partId !== partId);
  }

  clearDynamic() {
    this.particles = this.particles.filter((p) => p.static);
    this.constraints = this.constraints.filter((c) => c.a.static && c.b.static);
    this.bombs = [];
  }

  clearAll() {
    this.particles = [];
    this.constraints = [];
    this.bombs = [];
  }

  // One fixed step: integrate, satisfy links, collide, settle.
  step() {
    if (this.paused) return;
    this.time += 1;
    const g = this.gravity;
    for (const p of this.particles) {
      if (p.pinned || p.static) continue;
      const vx = (p.x - p.px) * WORLD.verletDamping;
      const vy = (p.y - p.py) * WORLD.verletDamping;
      p.px = p.x;
      p.py = p.y;
      p.x += vx + this.wind * p.invMass * 0.6;
      p.y += vy + g;
      p.grounded = false;
    }
    for (let i = 0; i < WORLD.constraintIterations; i++) {
      this.satisfyConstraints();
    }
    this.collide();
    this.settleBounds();
  }

  satisfyConstraints() {
    for (const c of this.constraints) {
      if (c.broken) continue;
      const { a, b } = c;
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const strain = (dist - c.rest) / c.rest;
      c.strain = strain;
      // A rope only pulls when stretched; it never pushes.
      if (c.type === 'rope' && strain <= 0) continue;
      if (Math.abs(strain) > c.breakStrain) {
        c.broken = true;
        if (this.onBreak) this.onBreak(c, (a.x + b.x) / 2, (a.y + b.y) / 2);
        continue;
      }
      const diff = (dist - c.rest) / dist;
      const wa = a.invMass / (a.invMass + b.invMass || 1);
      const wb = b.invMass / (a.invMass + b.invMass || 1);
      const k = c.type === 'spring' ? c.stiffness * 0.5 : c.stiffness;
      if (!a.pinned && !a.static) {
        a.x += dx * diff * k * wa;
        a.y += dy * diff * k * wa;
      }
      if (!b.pinned && !b.static) {
        b.x -= dx * diff * k * wb;
        b.y -= dy * diff * k * wb;
      }
    }
    this.constraints = this.constraints.filter((c) => !c.broken);
  }

  collide() {
    const ps = this.particles;
    // Circle against circle.
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i];
      if (a.r <= 0) continue;
      for (let j = i + 1; j < ps.length; j++) {
        const b = ps[j];
        if (b.r <= 0) continue;
        if (a.partId !== 0 && a.partId === b.partId) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (min - d) / d;
        const wa = a.invMass / (a.invMass + b.invMass || 1);
        const wb = b.invMass / (a.invMass + b.invMass || 1);
        if (!a.pinned && !a.static) { a.x -= dx * push * wa; a.y -= dy * push * wa; }
        if (!b.pinned && !b.static) { b.x += dx * push * wb; b.y += dy * push * wb; }
        if (this.onImpact && Math.abs(push) > 0.02) {
          this.onImpact((a.x + b.x) / 2, (a.y + b.y) / 2, push);
        }
      }
    }
    // Particle against beam capsules (a link with thickness).
    for (const c of this.constraints) {
      if (c.type !== 'beam') continue;
      const thick = c.thickness || 5;
      for (const p of ps) {
        if (p.r <= 0 || p === c.a || p === c.b) continue;
        const cx = closestOnSegment(p.x, p.y, c.a.x, c.a.y, c.b.x, c.b.y);
        const dx = p.x - cx.x;
        const dy = p.y - cx.y;
        const min = p.r + thick;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (min - d) / d;
        if (!p.pinned && !p.static) { p.x += dx * push; p.y += dy * push; }
      }
    }
  }

  settleBounds() {
    for (const p of this.particles) {
      if (p.pinned || p.static) continue;
      // Floor.
      if (p.y + p.r > WORLD.groundY) {
        p.y = WORLD.groundY - p.r;
        p.py = p.y + (p.y - p.py) * 0.3; // small bounce back up
        p.px = p.x - (p.x - p.px) * 0.99; // light rolling friction
        p.grounded = true;
      }
      // Walls.
      if (p.x - p.r < 8) { p.x = 8 + p.r; p.px = p.x; }
      if (p.x + p.r > WORLD.width - 8) { p.x = WORLD.width - 8 - p.r; p.px = p.x; }
      // Ceiling.
      if (p.y - p.r < 8) { p.y = 8 + p.r; p.py = p.y; }
    }
  }

  // A radial blast: every loose particle inside the radius is shoved away.
  explode(x, y, radius, power) {
    for (const p of this.particles) {
      if (p.pinned || p.static) continue;
      const dx = p.x - x;
      const dy = p.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > radius) continue;
      const fall = 1 - d / radius;
      const kick = power * fall;
      p.px -= (dx / d) * kick;
      p.py -= (dy / d) * kick - kick * 0.35;
    }
    // Blast also strains nearby links past breaking.
    for (const c of this.constraints) {
      const mx = (c.a.x + c.b.x) / 2;
      const my = (c.a.y + c.b.y) / 2;
      const d = Math.hypot(mx - x, my - y);
      if (d < radius * 0.7 && Math.abs(c.strain) + 0.2 > c.breakStrain * 0.6) {
        c.broken = true;
        if (this.onBreak) this.onBreak(c, mx, my);
      }
    }
    this.constraints = this.constraints.filter((c) => !c.broken);
  }
}

export function closestOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return { x: x1 + dx * t, y: y1 + dy * t, t };
}
