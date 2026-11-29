// Scrapworks — own verlet physics engine. No libraries, no network.
import { WORLD } from './config.js';

// A point mass. px/py hold the previous position (verlet integration).
export function makeParticle(x, y, r, invMass) {
  return {
    x, y, px: x, py: y,
    r, invMass,
    pinned: false, grounded: false,
    partId: 0, stress: 0,
  };
}

// A link between two particles. rest is measured at creation.
// type: 'beam' (push + pull), 'rope' (pull only), 'spring' (soft, both ways).
export function makeConstraint(a, b, type, stiffness, breakStrain, partId) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    a, b, type, stiffness, breakStrain, partId,
    rest: Math.hypot(dx, dy),
    strain: 0, broken: false, thickness: 4,
  };
}

export class PhysicsWorld {
  constructor() {
    this.particles = [];
    this.constraints = [];
    this.bombs = [];
    this.wind = 0; // horizontal acceleration, 0 = calm
    this.floorGap = null; // {x1, x2}: stretch of floor with no ground clamp (ravine)
    this.onBreak = null; // (constraint) => void
    this.onImpact = null; // (x, y, speed) => void
  }

  addParticle(p) { this.particles.push(p); return p; }
  addConstraint(c) { this.constraints.push(c); return c; }

  step() {
    const g = WORLD.gravity;
    for (const p of this.particles) p.grounded = false; // re-detected below
    for (const p of this.particles) {
      if (p.pinned || p.invMass === 0) { p.px = p.x; p.py = p.y; continue; }
      const vx = (p.x - p.px) * 0.995;
      const vy = (p.y - p.py) * 0.995;
      p.px = p.x;
      p.py = p.y;
      p.x += vx + this.wind;
      p.y += vy + g;
    }
    for (let i = 0; i < WORLD.constraintIterations; i++) this.satisfyConstraints();
    this.collide();
    this.settleBounds();
  }

  satisfyConstraints() {
    for (const c of this.constraints) {
      if (c.broken) continue;
      const dx = c.b.x - c.a.x;
      const dy = c.b.y - c.a.y;
      const len = Math.hypot(dx, dy) || 0.0001;
      const strain = (len - c.rest) / c.rest;
      c.strain = strain;
      if (Math.abs(strain) > c.breakStrain) {
        c.broken = true;
        if (this.onBreak) this.onBreak(c);
        continue;
      }
      if (c.type === 'rope' && len < c.rest) continue; // ropes only pull, never push
      const diff = ((len - c.rest) / len) * c.stiffness;
      // Pinned particles act as infinite mass: constraints must not drag them.
      const ia = c.a.pinned ? 0 : c.a.invMass;
      const ib = c.b.pinned ? 0 : c.b.invMass;
      const w = ia + ib;
      if (w === 0) continue;
      const fa = ia / w;
      const fb = ib / w;
      const ox = dx * diff;
      const oy = dy * diff;
      c.a.x += ox * fa;
      c.a.y += oy * fa;
      c.b.x -= ox * fb;
      c.b.y -= oy * fb;
    }
  }

  collide() {
    const ps = this.particles;
    // Circle vs circle. Beam particles have r = 0: two beams sharing a joint
    // must not shove each other apart while their weld holds them together.
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i];
      if (a.r <= 0) continue;
      for (let j = i + 1; j < ps.length; j++) {
        const b = ps[j];
        if (b.r <= 0) continue;
        if (a.partId && a.partId === b.partId) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const rs = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= rs * rs || d2 <= 0.0001) continue;
        const d = Math.sqrt(d2);
        const overlap = (rs - d) / d;
        const ia = a.pinned ? 0 : a.invMass;
        const ib = b.pinned ? 0 : b.invMass;
        const w = ia + ib;
        if (w === 0) continue;
        const fa = ia / w;
        const fb = ib / w;
        a.x -= dx * overlap * fa;
        a.y -= dy * overlap * fa;
        b.x += dx * overlap * fb;
        b.y += dy * overlap * fb;
      }
    }
    // Particle vs beam capsule (closest point on the segment).
    for (const c of this.constraints) {
      if (c.broken || c.type !== 'beam') continue;
      const t = c.thickness || 4;
      const ax = c.a.x, ay = c.a.y, bx = c.b.x, by = c.b.y;
      const abx = bx - ax, aby = by - ay;
      const len2 = abx * abx + aby * aby || 0.0001;
      for (const p of ps) {
        if (p.r <= 0) continue;
        if (p === c.a || p === c.b) continue;
        let s = ((p.x - ax) * abx + (p.y - ay) * aby) / len2;
        s = Math.max(0, Math.min(1, s));
        const cx = ax + abx * s;
        const cy = ay + aby * s;
        const dx = p.x - cx;
        const dy = p.y - cy;
        const rs = p.r + t;
        const d2 = dx * dx + dy * dy;
        if (d2 >= rs * rs || d2 <= 0.0001) continue;
        const d = Math.sqrt(d2);
        const push = (rs - d) / d;
        const ip = p.pinned ? 0 : p.invMass;
        const ia = c.a.pinned ? 0 : c.a.invMass;
        const ib = c.b.pinned ? 0 : c.b.invMass;
        const w = ip + ia + ib;
        if (w === 0) continue;
        // Split the overlap by inverse mass: particle out, beam yields a little.
        p.x += dx * push * (ip / w);
        p.y += dy * push * (ip / w);
        c.a.x -= dx * push * (ia / w);
        c.a.y -= dy * push * (ia / w);
        c.b.x -= dx * push * (ib / w);
        c.b.y -= dy * push * (ib / w);
        if (p.y < cy) p.grounded = true; // resting on top of a beam
      }
    }
  }

  settleBounds() {
    for (const p of this.particles) {
      if (p.pinned) continue;
      const vx = p.x - p.px;
      const vy = p.y - p.py;
      const inGap = this.floorGap && p.x > this.floorGap.x1 && p.x < this.floorGap.x2;
      if (!inGap && p.y + p.r > WORLD.groundY) {
        p.y = WORLD.groundY - p.r;
        p.py = p.y + vy * 0.3; // small bounce
        p.px = p.x - vx * 0.99; // rolling friction
        p.grounded = true;
        if (vy > 5 && this.onImpact) this.onImpact(p.x, WORLD.groundY, vy);
      } else if (inGap && p.y > WORLD.height - 8) {
        p.y = WORLD.height - 8; // bottom of the ravine
        p.py = p.y + vy * 0.3;
        p.grounded = true;
      }
      if (p.x - p.r < 8) p.x = 8 + p.r;
      if (p.x + p.r > 1272) p.x = 1272 - p.r;
      if (p.y - p.r < 8) { p.y = 8 + p.r; p.py = p.y; }
    }
  }

  // Radial blast: shove particles away and rattle nearby links.
  explode(x, y, radius, power) {
    for (const p of this.particles) {
      if (p.pinned || p.invMass === 0) continue;
      const dx = p.x - x;
      const dy = p.y - y;
      const d = Math.hypot(dx, dy);
      if (d >= radius || d <= 0.01) continue;
      const f = (1 - d / radius) * power;
      p.px -= (dx / d) * f;
      p.py -= (dy / d) * f - f * 0.35; // blasts throw things up
    }
    for (const c of this.constraints) {
      if (c.broken) continue;
      const mx = (c.a.x + c.b.x) / 2;
      const my = (c.a.y + c.b.y) / 2;
      if (Math.hypot(mx - x, my - y) < radius * 0.6) c.stress = 1;
    }
  }
}
