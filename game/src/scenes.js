// Scrapworks scenes: staged yards for the screenshots, and the starting
// state of each challenge. A scene builds parts, lets the physics run, and
// freezes the moment the picture wants: a bridge with a ball rolling across
// it, a tower mid-collapse under a swinging wrecker, a wheeled cart flying
// off a ramp. The ?shot= parameter picks one; without it the game opens on
// the title yard.

import { WORLD } from './config.js';
import {
  buildBridgeChallenge, buildEggChallenge, buildFreeChallenge,
  buildTowerChallenge,
} from './challenges.js';
import {
  makeBallPart, makeBeamPart, makeCratePart, makePlatform, makeWheelPart,
} from './parts.js';
import { makeConstraint } from './physics.js';

export function loadScene(world, name) {
  if (name === 'bridge') return sceneBridge(world);
  if (name === 'collapse') return sceneCollapse(world);
  if (name === 'vehicle') return sceneVehicle(world);
  if (name === 'egg') return sceneEgg(world);
  return sceneStart(world);
}

// Weld two particles from different parts together at a joint: a short,
// unbreakable link that makes chained beams behave as one structure instead
// of separate sticks that fall apart.
function weld(world, pA, pB, partId) {
  const link = makeConstraint(pA, pB, 'beam', 1, Infinity, partId);
  link.rest = 1;
  link.thickness = 2;
  world.physics.addConstraint(link);
  return link;
}

function sceneStart(world) {
  buildFreeChallenge(world);
  const ground = WORLD.groundY;
  // A small showpiece in the middle: a beam tripod with a ball on top.
  const a = makeBeamPart(world.physics, 560, ground - 12, 640, ground - 120, 'wood');
  const b = makeBeamPart(world.physics, 720, ground - 12, 640, ground - 120, 'wood');
  world.addPart(a);
  world.addPart(b);
  weld(world, a.particles[1], b.particles[1], a.id);
  world.addPart(makeBallPart(world.physics, 640, ground - 150, 20));
  world.addPart(makeWheelPart(world.physics, 980, ground - 34, 22));
  return { title: true };
}

function sceneBridge(world) {
  buildBridgeChallenge(world);
  const ground = WORLD.groundY;
  const deckY = ground - 12; // deck rests on the cliff tops, not inside them
  // A finished bridge, already built: planks across the ravine, welded at
  // the joints so they act as one deck, braced down to the ravine floor.
  const deck = [
    [470, deckY, 560, deckY],
    [560, deckY, 650, deckY],
    [650, deckY, 740, deckY],
    [740, deckY, 810, deckY],
  ];
  const beams = deck.map(([x1, y1, x2, y2]) => world.addPart(makeBeamPart(world.physics, x1, y1, x2, y2, 'wood')));
  for (let i = 0; i < beams.length - 1; i++) {
    weld(world, beams[i].particles[1], beams[i + 1].particles[0], beams[i].id);
  }
  // Braces down to the ravine floor.
  const brace1 = makeBeamPart(world.physics, 560, deckY, 500, ground + 48, 'wood');
  const brace2 = makeBeamPart(world.physics, 740, deckY, 800, ground + 48, 'wood');
  // The staged braces are nailed: they hold the deck up for the picture.
  brace1.constraints[0].breakStrain = Infinity;
  brace2.constraints[0].breakStrain = Infinity;
  world.addPart(brace1);
  world.addPart(brace2);
  weld(world, brace1.particles[0], beams[0].particles[1], brace1.id);
  weld(world, brace2.particles[0], beams[2].particles[1], brace2.id);
  // Pin the deck ends to the cliffs so it holds while the ball rolls.
  beams[0].particles[0].pinned = true;
  beams[3].particles[1].pinned = true;
  // The test ball starts rolling: give it a push toward the flag.
  for (const part of world.parts.values()) {
    if (part.testBall) part.particles[0].px -= 12;
  }
  return { title: false };
}

function sceneCollapse(world) {
  buildTowerChallenge(world);
  const ground = WORLD.groundY;
  // The wrecker is already swung back and released: it is flying at the tower.
  for (const part of world.parts.values()) {
    if (part.wrecking) {
      const p = part.particles[0];
      p.x = 420;
      p.y = 300;
      p.px = 428;
      p.py = 296;
    }
  }
  // One crate already knocked loose, flying off to the right.
  const loose = world.addPart(makeCratePart(world.physics, 780, ground - 160, 44));
  loose.particles.forEach((p) => { p.px = p.x - 4; p.py = p.y + 2; });
  return { title: false };
}

function sceneVehicle(world) {
  const ground = WORLD.groundY;
  makePlatform(world.physics, 0, ground, 620, ground, 24);
  // A ramp the cart launches from.
  makePlatform(world.physics, 620, ground, 780, ground - 130, 14);
  makePlatform(world.physics, 980, ground, WORLD.width, ground, 24);
  // The cart: a steel chassis on two motor wheels, caught mid-flight.
  const chassis = makeBeamPart(world.physics, 700, ground - 190, 820, ground - 190, 'steel');
  world.addPart(chassis);
  const w1 = makeWheelPart(world.physics, 720, ground - 160, 22);
  const w2 = makeWheelPart(world.physics, 800, ground - 160, 22);
  world.addPart(w1);
  world.addPart(w2);
  const c = chassis.particles;
  const l1 = makeConstraint(c[0], w1.particles[0], 'beam', 1, Infinity, chassis.id);
  const l2 = makeConstraint(c[1], w2.particles[0], 'beam', 1, Infinity, chassis.id);
  world.physics.addConstraint(l1);
  world.physics.addConstraint(l2);
  // Fling it: upward and to the right, wheels spinning.
  for (const p of [...c, w1.particles[0], w2.particles[0]]) {
    p.px = p.x - 6;
    p.py = p.y + 7;
  }
  // A few crates waiting on the far side to be smashed into.
  world.addPart(makeCratePart(world.physics, 1060, ground - 38, 44));
  world.addPart(makeCratePart(world.physics, 1060, ground - 84, 44));
  world.addPart(makeCratePart(world.physics, 1104, ground - 38, 44));
  return { title: false };
}

function sceneEgg(world) {
  const info = buildEggChallenge(world);
  const ground = WORLD.groundY;
  // A ramp already built from the high ledge down toward the nest.
  const r1 = makeBeamPart(world.physics, 560, ground - 150, 700, ground - 60, 'wood');
  const r2 = makeBeamPart(world.physics, 700, ground - 60, 880, ground - 20, 'wood');
  const r3 = makeBeamPart(world.physics, 880, ground - 20, 1080, ground - 12, 'wood');
  world.addPart(r1);
  world.addPart(r2);
  world.addPart(r3);
  weld(world, r1.particles[1], r2.particles[0], r1.id);
  weld(world, r2.particles[1], r3.particles[0], r2.id);
  r1.particles[0].pinned = true;
  // Nail the ramp's middle joints so the staged ramp holds its shape.
  r1.particles[1].pinned = true;
  r2.particles[1].pinned = true;
  // The egg is already rolling down the ramp.
  for (const part of world.parts.values()) {
    if (part.precious) {
      const p = part.particles[0];
      p.x = 640;
      p.y = ground - 190;
      p.px = p.x - 7;
      p.py = p.y + 1;
    }
  }
  return { title: false, nest: info.nest };
}
