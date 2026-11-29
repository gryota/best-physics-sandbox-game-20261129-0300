// Scrapworks challenges: the goals beyond free play. Each one builds its
// own starting scene out of platforms and parts, then watches the world
// every frame for its win condition — a ball past a flag, crates off a
// pedestal, an egg resting gently in a nest.

import { WORLD } from './config.js';
import {
  makeBallPart, makeCratePart, makeEggPart, makePlatform, makeRopePart,
  makeWheelPart,
} from './parts.js';
import { makeConstraint } from './physics.js';

export const FLAG = { x: 0, y: 0 }; // set by the bridge setup, read by render

export function buildBridgeChallenge(world) {
  const ground = WORLD.groundY;
  // Left cliff and right cliff with a ravine between them.
  makePlatform(world.physics, 0, ground, 470, ground, 24);
  makePlatform(world.physics, 810, ground, WORLD.width, ground, 24);
  // A sheer drop: the ravine floor is below, so a failed bridge is lost.
  makePlatform(world.physics, 470, ground + 60, 810, ground + 60, 10);
  // The test ball waits on the left cliff; the flag stands on the right.
  const ball = world.addPart(makeBallPart(world.physics, 120, ground - 60, 22));
  ball.testBall = true;
  FLAG.x = 1080;
  FLAG.y = ground;
  return { hint: 'Pin beams to the cliff edges, then roll the ball across.' };
}

export function buildTowerChallenge(world) {
  const ground = WORLD.groundY;
  makePlatform(world.physics, 0, ground, WORLD.width, ground, 24);
  // Pedestal in the middle, tower of crates on it.
  makePlatform(world.physics, 560, ground - 16, 820, ground - 16, 16);
  const crates = [];
  const rows = [4, 3, 2, 1];
  rows.forEach((count, row) => {
    for (let i = 0; i < count; i++) {
      const x = 690 - (count - 1) * 24 + i * 48;
      const y = ground - 50 - row * 46;
      const c = world.addPart(makeCratePart(world.physics, x, y, 44));
      c.towerCrate = true;
      crates.push(c);
    }
  });
  // The wrecking ball hangs from a rope under a crane arm on the left.
  makePlatform(world.physics, 60, 96, 340, 96, 12);
  const rope = makeRopePart(world.physics, 250, 100, 250, 210, 6);
  rope.particles[0].pinned = true;
  world.addPart(rope);
  const ball = world.addPart(makeBallPart(world.physics, 250, 244, 34));
  ball.wrecking = true;
  const link = makeConstraint(rope.particles[rope.particles.length - 1], ball.particles[0], 'rope', 1, Infinity, ball.id);
  link.partId = ball.id;
  world.physics.addConstraint(link);
  return { hint: 'Grab the wrecking ball, drag it back, let go!' };
}

export function buildEggChallenge(world) {
  const ground = WORLD.groundY;
  makePlatform(world.physics, 0, ground, WORLD.width, ground, 24);
  // A ramp cliff on the left, the nest ring on the right.
  makePlatform(world.physics, 0, ground, 300, ground, 24);
  makePlatform(world.physics, 300, ground - 150, 560, ground - 150, 14);
  makePlatform(world.physics, 980, ground, WORLD.width, ground, 24);
  const egg = world.addPart(makeEggPart(world.physics, 130, ground - 40));
  egg.precious = true;
  // The nest is a real cup, not just a drawing: two short lips the egg can
  // roll into and settle in, so the win check has something to find.
  makePlatform(world.physics, 1085, ground, 1102, ground - 40, 8);
  makePlatform(world.physics, 1155, ground, 1138, ground - 40, 8);
  return {
    hint: 'Build a ramp from the high ledge and roll the egg into the nest.',
    nest: { x: 1120, y: ground - 30, r: 52 },
  };
}

export function buildFreeChallenge(world) {
  const ground = WORLD.groundY;
  makePlatform(world.physics, 0, ground, WORLD.width, ground, 24);
  // A starter pile so the yard never looks empty: a crate stack, a wheel,
  // and a beam leaning on a barrel.
  world.addPart(makeCratePart(world.physics, 880, ground - 38, 44));
  world.addPart(makeCratePart(world.physics, 880, ground - 84, 44));
  world.addPart(makeCratePart(world.physics, 924, ground - 38, 44));
  const wheel = world.addPart(makeWheelPart(world.physics, 300, ground - 34, 24));
  wheel.motor = true;
  return { hint: 'Every tool is yours. Build, then break.' };
}

// Win checks, run once a frame. Each returns true the moment it is won.
export function checkBridgeWin(world) {
  for (const part of world.parts.values()) {
    if (!part.testBall) continue;
    const p = part.particles[0];
    if (p.x > FLAG.x - 20 && p.y > WORLD.groundY - 120) return true;
  }
  return false;
}

export function checkTowerWin(world) {
  let down = 0;
  for (const part of world.parts.values()) {
    if (!part.towerCrate) continue;
    const c = partCenterOf(part);
    // A crate counts as toppled once it has fallen to the ground or been
    // shoved clear off the pedestal (560..820).
    if (c.y > WORLD.groundY - 30 || c.x < 540 || c.x > 840) down += 1;
  }
  world.cratesToppled = down;
  return down >= 8;
}

export function checkEggWin(world, nest) {
  if (!nest) return false;
  for (const part of world.parts.values()) {
    if (!part.precious) continue;
    const p = part.particles[0];
    const d = Math.hypot(p.x - nest.x, p.y - nest.y);
    const speed = Math.hypot(p.x - p.px, p.y - p.py);
    if (d < nest.r && speed < 1.2) return true;
    if (speed > 9 && !part.cracked) {
      part.cracked = true;
      world.log('The egg cracked! Too fast. Try a gentler ramp.');
    }
  }
  return false;
}

function partCenterOf(part) {
  const ps = part.particles;
  let x = 0;
  let y = 0;
  for (const p of ps) { x += p.x; y += p.y; }
  return { x: x / ps.length, y: y / ps.length };
}
