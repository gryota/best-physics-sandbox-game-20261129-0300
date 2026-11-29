// Scrapworks — world constants, materials, tools, challenges, scoring.
// Written fresh for the make.fun best-physics-sandbox-game bounty.

export const WORLD = {
  width: 1280,
  height: 800,
  groundY: 712,
  gravity: 0.45,
  constraintIterations: 4,
  maxParticles: 900,
  maxConstraints: 1200,
};

export const MATERIALS = {
  wood: {
    color: '#a5713a', dark: '#7c4f22', light: '#c99a5b',
    density: 1, breakStrain: 0.14, thickness: 10, cost: 1,
  },
  steel: {
    color: '#8d9bb5', dark: '#5b6a84', light: '#c2cfe2',
    density: 2.2, breakStrain: 0.05, thickness: 8, cost: 3,
  },
  rubber: {
    color: '#b8452f', dark: '#8a2f1e', light: '#d96a4e',
    density: 0.8, breakStrain: 0.6, thickness: 8, cost: 2,
  },
  crate: {
    color: '#c08a4a', dark: '#8a5f2c', light: '#dda96a',
    density: 1, breakStrain: Infinity, thickness: 8, cost: 2,
  },
};

// 11 build tools. Hotkeys 1..0 switch tools, X is erase.
export const TOOLS = [
  { id: 'grab', name: 'Grab', icon: '✋', hotkey: '1', hint: 'Drag parts around' },
  { id: 'beam', name: 'Wood Beam', icon: '🪵', hotkey: '2', hint: 'Drag to place a wooden beam' },
  { id: 'steel', name: 'Steel Beam', icon: '🔩', hotkey: '3', hint: 'Drag to place a steel beam' },
  { id: 'rope', name: 'Rope', icon: '🪢', hotkey: '4', hint: 'Drag to hang a rope' },
  { id: 'spring', name: 'Spring', icon: '〰️', hotkey: '5', hint: 'Drag to place a spring' },
  { id: 'ball', name: 'Ball', icon: '⚽', hotkey: '6', hint: 'Click to drop a heavy ball' },
  { id: 'wheel', name: 'Wheel', icon: '🛞', hotkey: '7', hint: 'Click to place a motor wheel' },
  { id: 'crate', name: 'Crate', icon: '📦', hotkey: '8', hint: 'Click to drop a crate' },
  { id: 'bomb', name: 'Bomb', icon: '💣', hotkey: '9', hint: 'Click to plant a bomb (2s fuse)' },
  { id: 'pin', name: 'Pin', icon: '📌', hotkey: '0', hint: 'Click a joint to pin / unpin it' },
  { id: 'erase', name: 'Erase', icon: '🧽', hotkey: 'X', hint: 'Click a part to remove it' },
];

export const CHALLENGES = [
  {
    id: 'bridge',
    title: 'Bridge the Gap',
    goal: 'Roll the ball past the green flag',
    hint: 'Build a deck across the ravine. Wood bends — brace it, pin the ends.',
  },
  {
    id: 'tower',
    title: 'Topple the Tower',
    goal: 'Knock 8 crates off the pedestal',
    hint: 'Grab the wrecking ball and swing it into the tower. Or bomb it.',
  },
  {
    id: 'egg',
    title: 'Egg Rescue',
    goal: 'Roll the egg gently into the nest',
    hint: 'Build a soft ramp. Too fast and the egg cracks!',
  },
  {
    id: 'free',
    title: 'Free Build',
    goal: 'Build anything — no rules, just physics',
    hint: 'Motor wheels drive on their own. Try a cart, a catapult, a crane.',
  },
];

export const SCORE = {
  part: 5,
  beamBroken: 15,
  challengeWon: 500,
};
