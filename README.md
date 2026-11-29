# Scrapworks — Junkyard Physics Sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/gryota/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/gryota/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

**Scrapworks** is a 2D physics sandbox set in a junkyard at sunset. Build with
wood and steel beams, ropes, springs, crates, motor wheels, balls and bombs —
all simulated by a verlet physics engine written from scratch, no libraries.
Drag parts with the mouse, pin joints, blow things up, and rebuild.

## Play

- **4 challenges:** Bridge the Gap (roll a ball across a ravine), Topple the
  Tower (swing the wrecking ball), Egg Rescue (roll an egg gently into its
  nest), and Free Build.
- **11 tools:** grab, wood beam, steel beam, rope, spring, ball, wheel,
  crate, bomb, pin, erase — hotkeys `1`–`0` and `X`.
- **Feel:** beams strain and glow red before they snap, crates topple,
  wheels drive on their own, bombs blast with screen shake and flash.
- **Sound:** fully synthesized WebAudio effects (thuds, snaps, booms, win
  arpeggio) — no audio files, no network. `M` mutes, `W` toggles wind.

## Run it

Serve the `game/` folder with any static server and open `index.html` in
desktop Chrome:

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

Or with the included server: `node serve.ts`.

No build step, no network requests — everything is a file under `game/`.

## How it is built

- `game/src/physics.js` — verlet engine: particles, constraints, ropes that
  only pull, capsule collision, explosions, bounds.
- `game/src/parts.js` — part factories (beams, balls, wheels, crates, ropes,
  springs, bombs, eggs, platforms).
- `game/src/world.js` — game state, score, effects, bombs, win handling.
- `game/src/challenges.js` — the four challenge builders and win checks.
- `game/src/scenes.js` — staged moments for the screenshots.
- `game/src/render.js` — sunset junkyard rendering, strain glow, effects.
- `game/src/audio.js` — synthesized WebAudio sounds.
- `game/src/input.js` — mouse + keyboard tools.
- `game/src/main.js` — DOM wiring and the game loop.

`main.ts` hands the game to make.fun: it copies `game/` and `screenshots/`
to the output directory and writes `dossier.json`.

<sub>Entered on [make.fun](https://make.fun/?ref=7mqjt4kw&utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
