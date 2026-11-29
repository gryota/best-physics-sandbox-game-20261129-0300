// Scrapworks — canned scenes for the ?shot= screenshots. Each builds a
// lively moment out of the challenge builders plus a few staged parts.
import { makeConstraint } from './physics.js';
import {
  makeBeamPart, makeBallPart, makeWheelPart, makeCratePart, makePlatform,
} from './parts.js';

// Weld two beam joints that share a coordinate so a deck acts as one
// structure: rest 1, unbreakable, thin.
function weld(physics, pA, pB, partId) {
  const c = makeConstraint(pA, pB, 'beam', 1, Infinity, partId);
  c.rest = 1;
  c.thickness = 2;
  physics.addConstraint(c);
  return c;
}

function moveParticle(p, x, y, px, py) {
  p.x = x; p.y = y;
  p.px = px !== undefined ? px : x;
  p.py = py !== undefined ? py : y;
}

export function loadScene(world, name) {
  const ph = world.physics;
  if (name === 'start') {
    world.loadChallenge('free');
    const b1 = makeBeamPart(ph, 560, 700, 640, 592, 'wood');
    const b2 = makeBeamPart(ph, 720, 700, 640, 592, 'wood');
    world.addPart(b1);
    world.addPart(b2);
    weld(ph, b1.particles[1], b2.particles[1], b1.id);
    world.addPart(makeBallPart(ph, 640, 562, 20));
    world.addPart(makeWheelPart(ph, 980, 678, 22));
    return {};
  }

  if (name === 'bridge') {
    world.loadChallenge('bridge');
    const deck = [
      world.addPart(makeBeamPart(ph, 470, 700, 560, 700, 'wood')),
      world.addPart(makeBeamPart(ph, 560, 700, 650, 700, 'wood')),
      world.addPart(makeBeamPart(ph, 650, 700, 740, 700, 'wood')),
      world.addPart(makeBeamPart(ph, 740, 700, 810, 700, 'wood')),
    ];
    for (let i = 0; i < 3; i++) {
      weld(ph, deck[i].particles[1], deck[i + 1].particles[0], deck[i].id);
    }
    // Braces, nailed: unbreakable, or the sagging deck compresses them
    // past wood's 0.14 breakStrain and they snap.
    const brace1 = world.addPart(makeBeamPart(ph, 560, 700, 500, 760, 'wood'));
    const brace2 = world.addPart(makeBeamPart(ph, 740, 700, 800, 760, 'wood'));
    brace1.constraints[0].breakStrain = Infinity;
    brace2.constraints[0].breakStrain = Infinity;
    weld(ph, brace1.particles[0], deck[0].particles[1], brace1.id);
    weld(ph, brace2.particles[0], deck[2].particles[1], brace2.id);
    deck[0].particles[0].pinned = true;
    deck[3].particles[1].pinned = true;
    // Pin the middle joint too: a 4-beam chain spanning 340 with 360 of
    // beam sags ~60px into the ravine and the ball gets stuck in the dip.
    // With the middle pinned each half is taut and the deck stays flat.
    deck[1].particles[1].pinned = true;
    deck[2].particles[0].pinned = true;
    // Roll the test ball across.
    const ball = world.challengeMeta.testBall;
    ball.particles[0].px -= 12;
    return {};
  }

  if (name === 'collapse') {
    world.loadChallenge('tower');
    const wrecker = world.challengeMeta.wrecker;
    const p = wrecker.particles[0];
    // Stage a ballistic smash: with the rope properly pinned, a pendulum
    // released at (420,300) can never reach the tower (its swing tops out
    // at x~380), so the wrecker is unhooked from its rope and hurled at
    // the tower instead. The rope stays hanging from the crane.
    const hang = wrecker.constraints.find((c) => c.type === 'rope');
    if (hang) {
      ph.constraints = ph.constraints.filter((c) => c !== hang);
      wrecker.constraints = wrecker.constraints.filter((c) => c !== hang);
    }
    moveParticle(p, 420, 300, 420 - 14, 300 - 12); // vx +14, vy +12, into the tower
    const loose = world.addPart(makeCratePart(ph, 780, 552, 44));
    for (const cp of loose.particles) { cp.px = cp.x - 4; cp.py = cp.y + 2; }
    return {};
  }

  if (name === 'vehicle') {
    world.clear();
    world.challengeId = 'free';
    world.challengeMeta = {};
    world.addPart(makePlatform(ph, 0, 712, 620, 712, 24));
    world.addPart(makePlatform(ph, 620, 712, 780, 582, 14)); // ramp
    world.addPart(makePlatform(ph, 980, 712, 1280, 712, 24)); // far side
    const chassis = world.addPart(makeBeamPart(ph, 700, 522, 820, 522, 'steel'));
    const w1 = world.addPart(makeWheelPart(ph, 720, 552, 22));
    const w2 = world.addPart(makeWheelPart(ph, 800, 552, 22));
    // Axle links: chassis ends to wheels, unbreakable.
    for (const [end, wheel] of [
      [chassis.particles[0], w1],
      [chassis.particles[1], w2],
    ]) {
      const axle = makeConstraint(end, wheel.particles[0], 'beam', 1, Infinity, wheel.id);
      axle.thickness = 3;
      ph.addConstraint(axle);
      wheel.constraints.push(axle);
    }
    // Launch!
    for (const part of [chassis, w1, w2]) {
      for (const pt of part.particles) { pt.px = pt.x - 6; pt.py = pt.y + 7; }
    }
    world.addPart(makeCratePart(ph, 1060, 674, 44));
    world.addPart(makeCratePart(ph, 1060, 628, 44));
    world.addPart(makeCratePart(ph, 1104, 674, 44));
    return {};
  }

  if (name === 'egg') {
    world.loadChallenge('egg');
    const r1 = world.addPart(makeBeamPart(ph, 560, 562, 700, 652, 'wood'));
    const r2 = world.addPart(makeBeamPart(ph, 700, 652, 880, 692, 'wood'));
    const r3 = world.addPart(makeBeamPart(ph, 880, 692, 1080, 700, 'wood'));
    weld(ph, r1.particles[1], r2.particles[0], r1.id);
    weld(ph, r2.particles[1], r3.particles[0], r2.id);
    r1.particles[0].pinned = true;
    r1.particles[1].pinned = true; // middle joints pinned
    r2.particles[1].pinned = true;
    const egg = world.challengeMeta.egg;
    const ep = egg.particles[0];
    moveParticle(ep, 640, 522, 640 - 7, 522 + 1);
    return { nest: world.challengeMeta.nest };
  }

  world.loadChallenge('free');
  return {};
}
