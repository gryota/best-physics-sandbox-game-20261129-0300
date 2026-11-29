// Scrapworks parts: every thing a player can build with, as a factory that
// drops particles and links into the physics world and hands back a part
// record the renderer and the tools can recognise. Parts are the game's
// vocabulary: beams that snap, balls that smash, wheels that drive, ropes
// that swing, springs that fling, crates that stack, bombs that clear.

import { MATERIALS } from './config.js';
import { makeParticle, makeConstraint, newPartId } from './physics.js';

function register(world, partId, particles, constraints) {
  for (const p of particles) {
    p.partId = partId;
    world.addParticle(p);
  }
  for (const c of constraints) {
    c.partId = partId;
    if (c.type === 'beam') c.thickness = c.thickness || 5;
    world.addConstraint(c);
  }
  return { id: partId, particles, constraints };
}

function invMassFor(material, size) {
  // Heavier material and bigger size mean a smaller inverse mass.
  return 1 / (MATERIALS[material].density * Math.max(0.4, size / 40));
}

export function makeBeamPart(world, x1, y1, x2, y2, material) {
  const mat = MATERIALS[material];
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 18) return null;
  const partId = newPartId();
  const inv = invMassFor(material, len);
  // Beam joints are points, not balls: radius 0, so two beams sharing a
  // joint never shove each other apart in circle collision while their weld
  // holds them together. The beam still collides as a capsule (its link).
  const a = makeParticle(x1, y1, 0, inv);
  const b = makeParticle(x2, y2, 0, inv);
  const link = makeConstraint(a, b, 'beam', 1, mat.breakStrain, partId);
  link.thickness = mat.thickness / 2;
  const part = register(world, partId, [a, b], [link]);
  part.kind = 'beam';
  part.material = material;
  part.length = len;
  return part;
}

export function makeBallPart(world, x, y, radius = 20) {
  const partId = newPartId();
  const p = makeParticle(x, y, radius, 1 / (2.2 * (radius / 20)));
  const part = register(world, partId, [p], []);
  part.kind = 'ball';
  part.material = 'steel';
  part.radius = radius;
  return part;
}

export function makeWheelPart(world, x, y, radius = 22) {
  const partId = newPartId();
  const p = makeParticle(x, y, radius, 1 / (1.4 * (radius / 22)));
  const part = register(world, partId, [p], []);
  part.kind = 'wheel';
  part.material = 'rubber';
  part.radius = radius;
  part.spin = 0;
  part.motor = true;
  return part;
}

export function makeCratePart(world, x, y, size = 44) {
  const partId = newPartId();
  const h = size / 2;
  const inv = invMassFor('crate', size);
  const tl = makeParticle(x - h, y - h, 4, inv);
  const tr = makeParticle(x + h, y - h, 4, inv);
  const br = makeParticle(x + h, y + h, 4, inv);
  const bl = makeParticle(x - h, y + h, 4, inv);
  const edges = [
    [tl, tr], [tr, br], [br, bl], [bl, tl],
    [tl, br], [tr, bl], // diagonals keep the crate square
  ];
  // A crate is a rigid box: its links never snap. Crates topple, they do
  // not disintegrate — the tower stays readable while it falls.
  const links = edges.map(([a, b]) => makeConstraint(a, b, 'beam', 1, Infinity, partId));
  const part = register(world, partId, [tl, tr, br, bl], links);
  part.kind = 'crate';
  part.material = 'crate';
  part.size = size;
  part.cx = () => (tl.x + tr.x + br.x + bl.x) / 4;
  part.cy = () => (tl.y + tr.y + br.y + bl.y) / 4;
  return part;
}

export function makeRopePart(world, x1, y1, x2, y2, segments = 8) {
  const partId = newPartId();
  const particles = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = makeParticle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 3, 1.4);
    particles.push(p);
  }
  const links = [];
  for (let i = 0; i < segments; i++) {
    links.push(makeConstraint(particles[i], particles[i + 1], 'rope', 1, Infinity, partId));
  }
  const part = register(world, partId, particles, links);
  part.kind = 'rope';
  part.material = 'wood';
  return part;
}

export function makeSpringPart(world, x1, y1, x2, y2) {
  const partId = newPartId();
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 18) return null;
  const a = makeParticle(x1, y1, 5, 1);
  const b = makeParticle(x2, y2, 5, 1);
  const link = makeConstraint(a, b, 'spring', 0.35, Infinity, partId);
  const part = register(world, partId, [a, b], [link]);
  part.kind = 'spring';
  part.material = 'steel';
  part.length = len;
  return part;
}

export function makeBombPart(world, x, y) {
  const partId = newPartId();
  const p = makeParticle(x, y, 14, 1);
  const part = register(world, partId, [p], []);
  part.kind = 'bomb';
  part.material = 'steel';
  part.radius = 14;
  part.fuse = 120; // frames until it blows
  world.bombs.push({ partId, p, fuse: 120 });
  return part;
}

export function makeEggPart(world, x, y) {
  const partId = newPartId();
  const p = makeParticle(x, y, 16, 1 / 0.7);
  const part = register(world, partId, [p], []);
  part.kind = 'egg';
  part.material = 'rubber';
  part.radius = 16;
  part.cracked = false;
  return part;
}

// A static platform: two pinned particles and a thick link the world treats
// as ground. Used for cliffs, pedestals and ramps in the challenges.
export function makePlatform(world, x1, y1, x2, y2, thickness = 14) {
  const partId = newPartId();
  const a = makeParticle(x1, y1, 0, 0);
  const b = makeParticle(x2, y2, 0, 0);
  a.static = true;
  b.static = true;
  a.pinned = true;
  b.pinned = true;
  const link = makeConstraint(a, b, 'beam', 1, Infinity, partId);
  link.thickness = thickness / 2;
  const part = register(world, partId, [a, b], [link]);
  part.kind = 'platform';
  part.material = 'steel';
  part.static = true;
  return part;
}
