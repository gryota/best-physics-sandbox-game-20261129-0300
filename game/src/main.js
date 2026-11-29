// Scrapworks — DOM wiring + game loop.
import { TOOLS, CHALLENGES } from './config.js';
import { CHALLENGE_CHECKS } from './challenges.js';
import { GameWorld } from './world.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { InputHandler } from './input.js';
import { loadScene } from './scenes.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const debugMode = params.get('debug') === '1';

const canvas = document.getElementById('game');
const sound = new SoundBank();
const world = new GameWorld(sound);
const renderer = new Renderer(canvas);

const state = {
  tool: 'grab',
  paused: false,
  muted: false,
  frames: 0,
  fps: 0,
  lastFpsTime: performance.now(),
};

const $ = (id) => document.getElementById(id);

function setTool(id) {
  state.tool = id;
  document.querySelectorAll('#toolbar .tool-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === id);
  });
  const tool = TOOLS.find((t) => t.id === id);
  $('hint').textContent = tool ? tool.hint : '';
  sound.play('click', 640, 0.5);
}

function updateScore() {
  $('score').textContent = world.score;
  $('parts-count').textContent = world.partsBuilt;
  $('snapped-count').textContent = world.snapped;
  const feed = $('feed');
  feed.innerHTML = world.feed.map((m) => `<div>${m}</div>`).join('') ||
    '<div>Welcome to the yard. Build something!</div>';
}

function showBanner(title, sub) {
  const banner = $('win-banner');
  banner.querySelector('h2').textContent = title;
  banner.querySelector('p').textContent = sub;
  banner.classList.remove('hidden');
  setTimeout(() => banner.classList.add('hidden'), 5000);
}

function loadChallenge(id) {
  world.loadChallenge(id);
  const def = CHALLENGES.find((c) => c.id === id);
  if (def) {
    $('challenge-title').textContent = def.title;
    $('challenge-goal').textContent = def.goal;
    $('challenge-hint').textContent = def.hint;
  }
  document.querySelectorAll('#challenges .challenge-card').forEach((card) => {
    card.classList.toggle('active', card.dataset.challenge === id);
  });
  $('status').textContent = `Challenge: ${def ? def.title : id}`;
  updateScore();
}

function togglePause() {
  state.paused = !state.paused;
  $('btn-pause').textContent = state.paused ? '▶ Resume' : '⏸ Pause';
  $('status').textContent = state.paused ? 'Paused — press Space to resume' : 'Running';
}

function toggleWind() {
  world.windOn = !world.windOn;
  $('btn-wind').classList.toggle('active', world.windOn);
  $('status').textContent = world.windOn ? 'Wind is blowing!' : 'Wind calm';
}

function toggleMute() {
  state.muted = sound.toggleMute();
  $('btn-sound').textContent = state.muted ? '🔇 Muted' : '🔊 Sound';
}

function clearYard() {
  loadChallenge(world.challengeId || 'free');
  world.log('Yard cleared.');
}

// Toolbar buttons from TOOLS.
for (const tool of TOOLS) {
  const btn = document.createElement('button');
  btn.className = 'tool-btn';
  btn.dataset.tool = tool.id;
  btn.innerHTML = `<span class="tool-icon">${tool.icon}</span>` +
    `<span class="tool-name">${tool.name}</span>` +
    `<span class="tool-key">${tool.hotkey}</span>`;
  btn.title = `${tool.name} — ${tool.hint}`;
  btn.addEventListener('click', () => setTool(tool.id));
  $('toolbar').appendChild(btn);
}

// Challenge cards.
for (const def of CHALLENGES) {
  const card = document.createElement('button');
  card.className = 'challenge-card';
  card.dataset.challenge = def.id;
  card.innerHTML = `<strong>${def.title}</strong><span>${def.goal}</span>`;
  card.addEventListener('click', () => loadChallenge(def.id));
  $('challenges').appendChild(card);
}

$('btn-pause').addEventListener('click', togglePause);
$('btn-wind').addEventListener('click', toggleWind);
$('btn-clear').addEventListener('click', clearYard);
$('btn-sound').addEventListener('click', toggleMute);

world.onWin = (id) => {
  const def = CHALLENGES.find((c) => c.id === id);
  showBanner('🏆 Challenge Complete!', def ? `${def.title} — +500 points` : '+500 points');
  updateScore();
};

const input = new InputHandler(canvas, world, {
  sound,
  setTool,
  get currentTool() { return state.tool; },
  onAction(action) {
    if (action === 'pause') togglePause();
    else if (action === 'clear') clearYard();
    else if (action === 'mute') toggleMute();
    else if (action === 'wind') toggleWind();
  },
});

// Title overlay: click to hide; auto-hide after 9s on a normal load.
const overlay = $('title-overlay');
overlay.addEventListener('click', () => overlay.classList.add('hidden'));

// Screenshot scenes.
if (shot) {
  const meta = loadScene(world, shot);
  const shotTitles = {
    start: ['free', 'Scrapworks', 'Junkyard physics sandbox'],
    bridge: ['bridge', 'Bridge the Gap', 'Roll the ball past the green flag'],
    collapse: ['tower', 'Topple the Tower', 'Knock 8 crates off the pedestal'],
    vehicle: ['free', 'Free Build', 'A cart, mid-flight'],
    egg: ['egg', 'Egg Rescue', 'Roll the egg gently into the nest'],
  };
  const [challengeId, title, goal] = shotTitles[shot] || ['free', 'Scrapworks', ''];
  world.challengeId = challengeId;
  if (meta && meta.nest) world.challengeMeta.nest = meta.nest;
  $('challenge-title').textContent = title;
  $('challenge-goal').textContent = goal;
  document.querySelectorAll('#challenges .challenge-card').forEach((card) => {
    card.classList.toggle('active', card.dataset.challenge === challengeId);
  });
  if (shot === 'start') overlay.classList.remove('hidden');
  else overlay.classList.add('hidden');
} else {
  loadChallenge('bridge');
  setTimeout(() => overlay.classList.add('hidden'), 9000);
}

setTool('grab');
updateScore();

// Exposed for headless probes (score / fps / part positions).
window.__scrapworks = { world, state, input };

// One fixed physics step per animation frame.
function loop() {
  if (!state.paused) {
    world.tick();
    const check = CHALLENGE_CHECKS[world.challengeId];
    if (check && !world.challengeWon && check(world)) {
      world.winChallenge();
      updateScore();
    }
  }
  const view = input.overlay();
  renderer.draw({ world, dragLine: view.dragLine, grabLine: view.grabLine });
  state.frames++;
  const now = performance.now();
  if (now - state.lastFpsTime >= 1000) {
    state.fps = Math.round((state.frames * 1000) / (now - state.lastFpsTime));
    state.frames = 0;
    state.lastFpsTime = now;
    $('fps').textContent = `${state.fps} fps`;
    updateScore();
  }
  if (debugMode && state.frames % 30 === 0) {
    const ball = world.challengeMeta.testBall;
    const egg = world.challengeMeta.egg;
    $('debug').textContent = JSON.stringify({
      score: world.score,
      parts: world.parts.size,
      particles: world.physics.particles.length,
      constraints: world.physics.constraints.length,
      snapped: world.snapped,
      challenge: world.challengeId,
      won: world.challengeWon,
      fps: state.fps,
      ball: ball ? { x: Math.round(ball.particles[0].x), y: Math.round(ball.particles[0].y) } : null,
      egg: egg ? { x: Math.round(egg.particles[0].x), y: Math.round(egg.particles[0].y) } : null,
    });
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
