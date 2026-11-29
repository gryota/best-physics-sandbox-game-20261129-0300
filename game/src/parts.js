// Scrapworks — part factories. Each registers particles + links in the
// physics world and returns a part record the GameWorld owns.
import { makeParticle, makeConstraint } from './physics.js';
import { MATERIALS } from './config.js';

let nextId = 1;
function newPart(kind, material, particles, constraints, extra = {}) {
  return { id: nextId++, kind, material, particles, constraints, ...extra };
}

function link(physics, a, b, type, stiffness, breakStrain, thickness) {
  const c = makeConstraint(a, b, type, stiffness, breakStrain, 0);
  c.thickness = thickness;
  physics.addConstraint(c);
  return c;
}

// A beam: two radius-0 particles + one weldable link. Radius 0 matters:
// beams sharing a joint must not shove each other apart in circle collision.
export function makeBeamPart(physics, x1, y1, x2, y2, material) {
  const m = MATERIALS[material];
  const a = physics.addParticle(makeParticle(x1, y1, 0, 1 / m.density));
  const b = physics.addParticle(makeParticle(x2, y2, 0, 1 / m.density));
  const c = link(physics, a, b, 'beam', 1, m.breakStrain, m.thickness / 2);
  return newPart('beam', material, [a, b], [c]);
}

export function makeBallPart(physics, x, y, r = 20) {
  const p = physics.addParticle(makeParticle(x, y, r, 0.25)); // heavy steel ball
  return newPart('ball', 'steel', [p], []);
}

export function makeWheelPart(physics, x, y, r = 22) {
  const p = physics.addParticle(makeParticle(x, y, r, 0.3));
  return newPart('wheel', 'rubber', [p], [], { spin: 0, motor: true });
}

// A rigid crate: 4 corners + 6 links (edges + diagonals), breakStrain
// Infinity — crates topple but never disintegrate.
export function makeCratePart(physics, x, y, size = 44) {
  const h = size / 2;
  const tl = physics.addParticle(makeParticle(x - h, y - h, 4, 0.5));
  const tr = physics.addParticle(makeParticle(x + h, y - h, 4, 0.5));
  const br = physics.addParticle(makeParticle(x + h, y + h, 4, 0.5));
  const bl = physics.addParticle(makeParticle(x - h, y + h, 4, 0.5));
  const cs = [
    link(physics, tl, tr, 'beam', 1, Infinity, 3),
    link(physics, tr, br, 'beam', 1, Infinity, 3),
    link(physics, br, bl, 'beam', 1, Infinity, 3),
    link(physics, bl, tl, 'beam', 1, Infinity, 3),
    link(physics, tl, br, 'beam', 1, Infinity, 3),
    link(physics, tr, bl, 'beam', 1, Infinity, 3),
  ];
  return newPart('crate', 'crate', [tl, tr, br, bl], cs);
}

export function makeRopePart(physics, x1, y1, x2, y2, segments) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    pts.push(physics.addParticle(
      makeParticle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 3, 0.8)));
  }
  const cs = [];
  for (let i = 0; i < segments; i++) {
    cs.push(link(physics, pts[i], pts[i + 1], 'rope', 1, Infinity, 2));
  }
  return newPart('rope', 'rubber', pts, cs);
}

export function makeSpringPart(physics, x1, y1, x2, y2) {
  const a = physics.addParticle(makeParticle(x1, y1, 4, 0.7));
  const b = physics.addParticle(makeParticle(x2, y2, 4, 0.7));
  const c = link(physics, a, b, 'spring', 0.35, Infinity, 2);
  return newPart('spring', 'rubber', [a, b], [c]);
}

export function makeBombPart(physics, x, y) {
  const p = physics.addParticle(makeParticle(x, y, 14, 0.5));
  const part = newPart('bomb', 'rubber', [p], [], { fuse: 120 });
  physics.bombs.push({ part, fuse: 120 });
  return part;
}

export function makeEggPart(physics, x, y) {
  const p = physics.addParticle(makeParticle(x, y, 16, 0.4));
  return newPart('egg', 'rubber', [p], [], { cracked: false });
}

// Static scenery: two pinned particles + an unbreakable beam link.
export function makePlatform(physics, x1, y1, x2, y2, thickness) {
  const a = physics.addParticle(makeParticle(x1, y1, 0, 0));
  const b = physics.addParticle(makeParticle(x2, y2, 0, 0));
  a.pinned = true;
  b.pinned = true;
  const c = link(physics, a, b, 'beam', 1, Infinity, thickness / 2);
  return newPart('platform', 'wood', [a, b], [c]);
}
