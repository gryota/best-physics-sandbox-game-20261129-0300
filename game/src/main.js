// Scrapworks main: the loop, the toolbar, the challenge panel and the
// scoreboard. It wires the physics world, the renderer, the input and the
// sounds together, and it is the only file that touches the DOM.

import { CHALLENGES, TOOLS } from './config.js';
import { SoundBank } from './audio.js';
import {
  buildBridgeChallenge, buildEggChallenge, buildFreeChallenge,
  buildTowerChallenge, checkBridgeWin, checkEggWin, checkTowerWin,
} from './challenges.js';
import { InputHandler } from './input.js';
import { Renderer } from './render.js';
import { loadScene } from './scenes.js';
import { GameWorld } from './world.js';

const canvas = document.getElementById('game');
const toolbarEl = document.getElementById('toolbar');
const challengeEl = document.getElementById('challenges');
const scoreEl = document.getElementById('score');
const statusEl = document.getElementById('status');
const hintEl = document.getElementById('hint');
const bannerEl = document.getElementById('banner');
const titleEl = document.getElementById('title');

const world = new GameWorld();
const renderer = new Renderer(canvas);
const sounds = new SoundBank();
world.onSound = (name, x, strength) => sounds.play(name, x, strength);
world.onWin = () => showBanner();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const challengeId = params.get('challenge') || 'free';

let currentChallenge = CHALLENGES.find((c) => c.id === challengeId) || CHALLENGES[3];
let nest = null;
let paused = false;

const input = new InputHandler(canvas, world, {
  onSound: (name, x) => sounds.play(name, x),
  onToolChange: (id) => markTool(id),
  onTogglePause: () => togglePause(),
  onClear: () => clearYard(),
  onToggleMute: () => toggleMute(),
  onToggleWind: () => toggleWind(),
  onPlace: () => updateScore(),
});

// ---- toolbar -------------------------------------------------------------
for (const tool of TOOLS) {
  const btn = document.createElement('button');
  btn.className = 'tool';
  btn.id = `tool-${tool.id}`;
  btn.title = `${tool.label} (${tool.hotkey}) — ${tool.hint}`;
  btn.innerHTML = `<span class="icon">${tool.icon}</span><span class="name">${tool.label}</span><span class="key">${tool.hotkey}</span>`;
  btn.addEventListener('click', () => {
    input.setTool(tool.id);
    sounds.play('click', 640);
  });
  toolbarEl.appendChild(btn);
}

const pauseBtn = document.createElement('button');
pauseBtn.className = 'tool action';
pauseBtn.id = 'btn-pause';
pauseBtn.innerHTML = '<span class="icon">⏸️</span><span class="name">Pause</span><span class="key">Space</span>';
pauseBtn.addEventListener('click', () => togglePause());
toolbarEl.appendChild(pauseBtn);

const windBtn = document.createElement('button');
windBtn.className = 'tool action';
windBtn.id = 'btn-wind';
windBtn.innerHTML = '<span class="icon">🌬️</span><span class="name">Wind</span><span class="key">W</span>';
windBtn.addEventListener('click', () => toggleWind());
toolbarEl.appendChild(windBtn);

const clearBtn = document.createElement('button');
clearBtn.className = 'tool action';
clearBtn.id = 'btn-clear';
clearBtn.innerHTML = '<span class="icon">🧹</span><span class="name">Clear</span><span class="key">C</span>';
clearBtn.addEventListener('click', () => clearYard());
toolbarEl.appendChild(clearBtn);

const muteBtn = document.createElement('button');
muteBtn.className = 'tool action';
muteBtn.id = 'btn-mute';
muteBtn.innerHTML = '<span class="icon">🔊</span><span class="name">Sound</span><span class="key">M</span>';
muteBtn.addEventListener('click', () => toggleMute());
toolbarEl.appendChild(muteBtn);

function markTool(id) {
  for (const el of toolbarEl.querySelectorAll('.tool')) el.classList.remove('active');
  const el = document.getElementById(`tool-${id}`);
  if (el) el.classList.add('active');
}
markTool('grab');

// ---- challenge panel -----------------------------------------------------
for (const ch of CHALLENGES) {
  const card = document.createElement('button');
  card.className = 'challenge';
  card.id = `challenge-${ch.id}`;
  card.innerHTML = `<b>${ch.title}</b><span>${ch.blurb}</span>`;
  card.addEventListener('click', () => {
    loadChallenge(ch.id);
    sounds.play('click', 640);
  });
  challengeEl.appendChild(card);
}

function markChallenge(id) {
  for (const el of challengeEl.querySelectorAll('.challenge')) el.classList.remove('active');
  const el = document.getElementById(`challenge-${id}`);
  if (el) el.classList.add('active');
}

function loadChallenge(id) {
  const ch = CHALLENGES.find((c) => c.id === id) || CHALLENGES[3];
  currentChallenge = ch;
  nest = null;
  let info = { hint: ch.goal };
  if (id === 'bridge') {
    world.loadChallenge(ch);
    info = buildBridgeChallenge(world);
  } else if (id === 'tower') {
    world.loadChallenge(ch);
    info = buildTowerChallenge(world);
  } else if (id === 'egg') {
    world.loadChallenge(ch);
    info = buildEggChallenge(world);
    nest = info.nest;
  } else {
    world.loadChallenge(ch);
    info = buildFreeChallenge(world);
  }
  hintEl.textContent = info.hint || ch.goal;
  bannerEl.classList.add('hidden');
  markChallenge(id);
  updateScore();
}

function clearYard() {
  const keep = currentChallenge.id;
  loadChallenge(keep);
  world.log('Yard cleared.');
  updateScore();
}

function togglePause() {
  paused = !paused;
  world.physics.paused = paused;
  pauseBtn.querySelector('.name').textContent = paused ? 'Play' : 'Pause';
  pauseBtn.querySelector('.icon').textContent = paused ? '▶️' : '⏸️';
}

function toggleWind() {
  world.windOn = !world.windOn;
  world.physics.wind = world.windOn ? 0.35 : 0;
  windBtn.classList.toggle('active', world.windOn);
  world.log(world.windOn ? 'Wind picking up!' : 'Wind died down.');
}

function toggleMute() {
  sounds.muted = !sounds.muted;
  muteBtn.querySelector('.icon').textContent = sounds.muted ? '🔇' : '🔊';
}

function showBanner() {
  bannerEl.innerHTML = `<b>🏆 ${currentChallenge.title} complete!</b><span>+500 points — pick another challenge or keep building.</span>`;
  bannerEl.classList.remove('hidden');
}

function updateScore() {
  scoreEl.textContent = `Score ${world.score} · Parts ${world.partsPlaced} · Beams snapped ${world.beamsBroken}`;
  const last = world.events[0];
  statusEl.textContent = last || `${currentChallenge.title} — ${currentChallenge.goal}`;
}

// ---- boot ----------------------------------------------------------------
if (shot) {
  const scene = loadScene(world, shot);
  const shotInfo = {
    bridge: { title: 'Bridge the Gap', goal: 'A bridge, a ball, a flag — physics does the rest.', card: 'bridge' },
    collapse: { title: 'Topple the Tower', goal: 'The wrecker is loose. The tower never stood a chance.', card: 'tower' },
    vehicle: { title: 'Free Build', goal: 'A cart with motor wheels, caught mid-flight.', card: 'free' },
    egg: { title: 'Launch the Egg', goal: 'Roll the egg gently down the ramp and into the nest.', card: 'egg' },
  }[shot] || { title: shot, goal: 'Build, break, rebuild.', card: 'free' };
  currentChallenge = { id: shot, title: shotInfo.title, blurb: '', goal: shotInfo.goal };
  if (scene.nest) nest = scene.nest;
  if (scene.title) titleEl.classList.remove('hidden');
  hintEl.textContent = shotInfo.goal;
  markChallenge(shotInfo.card);
} else {
  loadChallenge(currentChallenge.id);
  titleEl.classList.remove('hidden');
  setTimeout(() => titleEl.classList.add('hidden'), 9000);
}

// Title overlay: click anywhere on it to start building.
titleEl.addEventListener('click', () => titleEl.classList.add('hidden'));

// ---- loop ----------------------------------------------------------------
let last = performance.now();
let fps = 60;
let frameCount = 0;
const debugEl = document.getElementById('debug');
const debugOn = params.get('debug') === '1';
function frame(now) {
  const dt = now - last;
  last = now;
  fps = fps * 0.95 + (1000 / Math.max(1, dt)) * 0.05;
  frameCount += 1;
  // Fixed steps keep the physics identical at any frame rate.
  world.tick();
  // Challenge win checks.
  if (world.challenge && !world.challenge.won) {
    const id = world.challenge.id;
    let won = false;
    if (id === 'bridge') won = checkBridgeWin(world);
    else if (id === 'tower') won = checkTowerWin(world);
    else if (id === 'egg') won = checkEggWin(world, nest);
    if (won) world.winChallenge();
  }
  renderer.draw({
    world,
    challengeId: world.challenge ? world.challenge.id : shot,
    nest,
    ...input.overlay(),
  });
  if (debugOn && frameCount % 30 === 0) {
    const balls = [...world.parts.values()].filter((p) => p.kind === 'ball');
    const b = balls.map((p) => {
      const q = p.particles[0];
      return { x: Math.round(q.x), y: Math.round(q.y), vx: +(q.x - q.px).toFixed(2) };
    });
    const beams = [...world.parts.values()].filter((p) => p.kind === 'beam').map((p) => {
      const c = p.constraints[0];
      return c ? { strain: +c.strain.toFixed(3), broken: c.broken } : null;
    });
    debugEl.textContent = JSON.stringify({
      t: frameCount, score: world.score, broken: world.beamsBroken,
      balls: b, beams,
    });
  }
  updateScore();
  document.getElementById('fps').textContent = `${Math.round(fps)} fps`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
