// Scrapworks — challenge builders + win checks.
// Spawn heights matter: a part resting on a platform must sit so its
// particles are exactly at capsule rest distance, or the spawn pop
// compresses links past breakStrain. Ground platform (thickness 24, half
// 12, top surface y=700): crate center y = 712-38 = 674; ball/wheel center
// = 712-34 = 678. Pedestal (thickness 16, half 8): crate row 0 center =
// 712-50 = 662, rows step 46.
import {
  makePlatform, makeBallPart, makeCratePart, makeRopePart,
  makeWheelPart, makeEggPart,
} from './parts.js';
import { makeConstraint } from './physics.js';

function ground(physics) {
  return makePlatform(physics, 0, 712, 1280, 712, 24);
}

export function buildBridgeChallenge(world) {
  const ph = world.physics;
  world.addPart(makePlatform(ph, 0, 712, 470, 712, 24)); // left cliff
  world.addPart(makePlatform(ph, 810, 712, 1280, 712, 24)); // right cliff
  world.addPart(makePlatform(ph, 470, 772, 810, 772, 10)); // ravine floor
  ph.floorGap = { x1: 470, x2: 810 };
  const ball = makeBallPart(ph, 120, 652, 22);
  ball.testBall = true;
  world.addPart(ball);
  return { flag: { x: 1080, y: 712 }, testBall: ball };
}

export function buildTowerChallenge(world) {
  const ph = world.physics;
  world.addPart(ground(ph));
  world.addPart(makePlatform(ph, 560, 696, 820, 696, 16)); // pedestal
  const crates = [];
  const rows = [4, 3, 2, 1];
  rows.forEach((count, row) => {
    const y = 662 - row * 46;
    for (let i = 0; i < count; i++) {
      const x = 690 + (i - (count - 1) / 2) * 48;
      const c = makeCratePart(ph, x, y, 44);
      c.towerCrate = true;
      world.addPart(c);
      crates.push(c);
    }
  });
  world.addPart(makePlatform(ph, 60, 96, 340, 96, 12)); // crane arm
  const rope = makeRopePart(ph, 250, 100, 250, 210, 6);
  rope.particles[0].pinned = true;
  world.addPart(rope);
  const wrecker = makeBallPart(ph, 250, 244, 34);
  wrecker.wrecking = true;
  world.addPart(wrecker);
  // Hang the wrecking ball off the rope end.
  const hang = makeConstraint(rope.particles[rope.particles.length - 1],
    wrecker.particles[0], 'rope', 1, Infinity, wrecker.id);
  hang.thickness = 2;
  ph.addConstraint(hang);
  wrecker.constraints.push(hang);
  return { crates, wrecker };
}

export function buildEggChallenge(world) {
  const ph = world.physics;
  world.addPart(ground(ph));
  world.addPart(makePlatform(ph, 300, 562, 560, 562, 14)); // high ledge
  world.addPart(makePlatform(ph, 980, 712, 1280, 712, 24)); // right platform
  const egg = makeEggPart(ph, 130, 672);
  egg.precious = true;
  world.addPart(egg);
  // Nest cup lips.
  world.addPart(makePlatform(ph, 1085, 712, 1102, 672, 8));
  world.addPart(makePlatform(ph, 1155, 712, 1138, 672, 8));
  return { egg, nest: { x: 1120, y: 682, r: 52 } };
}

export function buildFreeChallenge(world) {
  const ph = world.physics;
  world.addPart(ground(ph));
  world.addPart(makeCratePart(ph, 880, 674, 44));
  world.addPart(makeCratePart(ph, 880, 628, 44));
  world.addPart(makeCratePart(ph, 924, 674, 44));
  const wheel = makeWheelPart(ph, 300, 678, 24);
  world.addPart(wheel);
  return { wheel };
}

export const CHALLENGE_BUILDERS = {
  bridge: buildBridgeChallenge,
  tower: buildTowerChallenge,
  egg: buildEggChallenge,
  free: buildFreeChallenge,
};

function ballSpeed(ball) {
  const p = ball.particles[0];
  return Math.hypot(p.x - p.px, p.y - p.py);
}

export const CHALLENGE_CHECKS = {
  bridge(world) {
    const ball = world.challengeMeta.testBall;
    if (!ball) return false;
    const p = ball.particles[0];
    return p.x > 1060 && p.y > 592;
  },
  tower(world) {
    const crates = world.challengeMeta.crates || [];
    let knocked = 0;
    for (const c of crates) {
      const ctr = world.partCenter(c);
      if (ctr.y > 682 || ctr.x < 540 || ctr.x > 840) knocked++;
    }
    return knocked >= 8;
  },
  egg(world) {
    const { egg, nest } = world.challengeMeta;
    if (!egg || !nest) return false;
    const p = egg.particles[0];
    const speed = ballSpeed(egg);
    if (speed > 9 && !egg.cracked) {
      egg.cracked = true;
      world.log('Careful! The egg cracked — slow down.');
    }
    return Math.hypot(p.x - nest.x, p.y - nest.y) < nest.r && speed < 1.2;
  },
  free() { return false; }, // free build has no win condition
};
