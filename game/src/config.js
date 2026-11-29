// Scrapworks config: every tunable number, tool and material in one place,
// so the rest of the game reads like a recipe instead of a pile of literals.

export const WORLD = {
  width: 1280,
  height: 800,
  groundY: 712,
  gravity: 0.45,
  lowGravity: 0.16,
  airDrag: 0.999,
  verletDamping: 0.995,
  constraintIterations: 4,
  maxParticles: 900,
  maxConstraints: 1200,
};

export const MATERIALS = {
  wood: {
    label: 'Wood beam',
    color: '#b07a3e',
    dark: '#7d5527',
    light: '#d9a55e',
    density: 1.0,
    breakStrain: 0.14,
    thickness: 10,
    cost: 1,
  },
  steel: {
    label: 'Steel beam',
    color: '#8d9aa8',
    dark: '#5d6b7a',
    light: '#c3d2e0',
    density: 2.2,
    breakStrain: 0.05,
    thickness: 8,
    cost: 2,
  },
  rubber: {
    label: 'Rubber ball',
    color: '#e14b4b',
    dark: '#9c2f2f',
    light: '#ff7a6e',
    density: 0.8,
    breakStrain: Infinity,
    thickness: 0,
    cost: 1,
  },
  crate: {
    label: 'Crate',
    color: '#c98f3d',
    dark: '#8a5f22',
    light: '#e8b96a',
    density: 1.1,
    breakStrain: 0.2,
    thickness: 0,
    cost: 1,
  },
};

// The toolbar, in the order it is drawn. `kind` is what the input layer does
// with a click or a drag; `cursor` is the mouse cursor while it is active.
export const TOOLS = [
  { id: 'grab', kind: 'grab', label: 'Grab', icon: '✋', hotkey: '1', hint: 'Drag parts around' },
  { id: 'beam', kind: 'beam', material: 'wood', label: 'Wood beam', icon: '🪵', hotkey: '2', hint: 'Drag to lay a wooden beam' },
  { id: 'steel', kind: 'beam', material: 'steel', label: 'Steel beam', icon: '🔩', hotkey: '3', hint: 'Drag to lay a steel beam' },
  { id: 'ball', kind: 'ball', label: 'Steel ball', icon: '⚫', hotkey: '4', hint: 'Click to drop a heavy ball' },
  { id: 'wheel', kind: 'wheel', label: 'Wheel', icon: '🛞', hotkey: '5', hint: 'Click to drop a motor wheel' },
  { id: 'crate', kind: 'crate', label: 'Crate', icon: '📦', hotkey: '6', hint: 'Click to drop a crate' },
  { id: 'rope', kind: 'rope', material: 'wood', label: 'Rope', icon: '🪢', hotkey: '7', hint: 'Drag to hang a rope' },
  { id: 'spring', kind: 'spring', label: 'Spring', icon: '〰️', hotkey: '8', hint: 'Drag to stretch a spring' },
  { id: 'pin', kind: 'pin', label: 'Pin', icon: '📌', hotkey: '9', hint: 'Click a joint to pin or unpin it' },
  { id: 'bomb', kind: 'bomb', label: 'Bomb', icon: '💣', hotkey: '0', hint: 'Click to plant a bomb, it blows in 2s' },
  { id: 'erase', kind: 'erase', label: 'Erase', icon: '🧽', hotkey: 'X', hint: 'Click a part to remove it' },
];

export const CHALLENGES = [
  {
    id: 'bridge',
    title: 'Bridge the Gap',
    blurb: 'Span the ravine so the test ball rolls to the flag.',
    goal: 'Get the ball past the flag on the far cliff.',
  },
  {
    id: 'tower',
    title: 'Topple the Tower',
    blurb: 'The wrecking ball is yours. Bring the tower down.',
    goal: 'Knock at least 8 crates off their pedestal.',
  },
  {
    id: 'egg',
    title: 'Launch the Egg',
    blurb: 'Build a ramp, roll the egg into the nest. Do not crack it.',
    goal: 'Land the egg gently inside the nest ring.',
  },
  {
    id: 'free',
    title: 'Free Build',
    blurb: 'An empty yard, every part, no rules. Break things.',
    goal: 'Build something, then break it better.',
  },
];

export const SCORE = {
  partPlaced: 5,
  beamBroken: 15,
  challengeWon: 500,
  crateToppled: 25,
};
