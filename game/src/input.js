// Scrapworks input: the mouse and the keyboard, and every tool in the
// toolbar. Dragging lays a beam, a rope or a spring between two points;
// clicking drops a ball, a wheel, a crate or a bomb; grabbing holds a joint
// on a spring to the cursor so the player can pull a wrecking ball back and
// let it fly. Hotkeys 1-0 and X switch tools without touching the mouse.

import { TOOLS } from './config.js';
import {
  makeBallPart, makeBeamPart, makeBombPart, makeCratePart,
  makeRopePart, makeSpringPart, makeWheelPart,
} from './parts.js';
import { makeConstraint } from './physics.js';

export class InputHandler {
  constructor(canvas, world, ui) {
    this.canvas = canvas;
    this.world = world;
    this.ui = ui; // {onToolChange, onPlace, onWin...} callbacks from main
    this.tool = 'grab';
    this.mouse = { x: 0, y: 0, down: false };
    this.dragStart = null;
    this.grabbed = null; // {particle, link}
    this.hoverParticle = null;
    this.bind();
  }

  bind() {
    const canvas = this.canvas;
    canvas.addEventListener('mousedown', (e) => this.onDown(e));
    canvas.addEventListener('mousemove', (e) => this.onMove(e));
    window.addEventListener('mouseup', (e) => this.onUp(e));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  pos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (this.canvas.width / rect.width),
      y: (e.clientY - rect.top) * (this.canvas.height / rect.height),
    };
  }

  nearestParticle(x, y, maxDist = 42) {
    let best = null;
    let bestD = maxDist;
    for (const p of this.world.physics.particles) {
      if (p.static) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  nearestPart(x, y, maxDist = 48) {
    let best = null;
    let bestD = maxDist;
    for (const part of this.world.parts.values()) {
      if (part.kind === 'platform') continue;
      for (const p of part.particles) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) { bestD = d; best = part; }
      }
    }
    return best;
  }

  onDown(e) {
    const { x, y } = this.pos(e);
    this.mouse = { x, y, down: true };
    const tool = TOOLS.find((t) => t.id === this.tool);
    if (!tool) return;
    if (tool.kind === 'grab') {
      const p = this.nearestParticle(x, y, 60);
      if (p) {
        const anchor = { x, y, px: x, py: y, invMass: 0, pinned: false, static: false, r: 0, partId: 0 };
        const link = makeConstraint(anchor, p, 'spring', 0.4, Infinity, 0);
        this.world.physics.addConstraint(link);
        this.grabbed = { particle: p, anchor, link };
      }
    } else if (tool.kind === 'beam' || tool.kind === 'rope' || tool.kind === 'spring') {
      this.dragStart = { x, y };
    } else if (tool.kind === 'ball') {
      this.place(makeBallPart(this.world.physics, x, y, 20));
    } else if (tool.kind === 'wheel') {
      this.place(makeWheelPart(this.world.physics, x, y, 22));
    } else if (tool.kind === 'crate') {
      this.place(makeCratePart(this.world.physics, x, y, 44));
    } else if (tool.kind === 'bomb') {
      this.place(makeBombPart(this.world.physics, x, y));
    } else if (tool.kind === 'pin') {
      const p = this.nearestParticle(x, y, 30);
      if (p) {
        p.pinned = !p.pinned;
        this.ui.onSound('click', x);
      }
    } else if (tool.kind === 'erase') {
      const part = this.nearestPart(x, y, 60);
      if (part) this.world.removePart(part.id);
    }
  }

  onMove(e) {
    const { x, y } = this.pos(e);
    this.mouse.x = x;
    this.mouse.y = y;
    if (this.grabbed) {
      this.grabbed.anchor.x = x;
      this.grabbed.anchor.y = y;
      this.grabbed.anchor.px = x;
      this.grabbed.anchor.py = y;
    }
    if (!this.mouse.down) {
      this.hoverParticle = this.tool === 'pin' ? this.nearestParticle(x, y, 30) : null;
    }
  }

  onUp(e) {
    const { x, y } = this.pos(e);
    this.mouse.down = false;
    if (this.grabbed) {
      this.world.physics.constraints = this.world.physics.constraints.filter(
        (c) => c !== this.grabbed.link,
      );
      this.grabbed = null;
      return;
    }
    if (!this.dragStart) return;
    const tool = TOOLS.find((t) => t.id === this.tool);
    const { x: x1, y: y1 } = this.dragStart;
    this.dragStart = null;
    if (Math.hypot(x - x1, y - y1) < 14) return;
    if (tool.kind === 'beam') {
      this.place(makeBeamPart(this.world.physics, x1, y1, x, y, tool.material));
    } else if (tool.kind === 'rope') {
      const len = Math.hypot(x - x1, y - y1);
      const segs = Math.max(4, Math.min(14, Math.round(len / 26)));
      this.place(makeRopePart(this.world.physics, x1, y1, x, y, segs));
    } else if (tool.kind === 'spring') {
      this.place(makeSpringPart(this.world.physics, x1, y1, x, y));
    }
  }

  place(part) {
    if (!part) return;
    this.world.addPart(part);
    this.ui.onSound('place', part.particles[0].x);
    if (this.ui.onPlace) this.ui.onPlace(part);
  }

  onKey(e) {
    const tool = TOOLS.find((t) => t.hotkey === e.key || t.hotkey === e.key.toUpperCase());
    if (tool) {
      this.setTool(tool.id);
      return;
    }
    if (e.key === ' ') {
      e.preventDefault();
      this.ui.onTogglePause();
    } else if (e.key === 'c' || e.key === 'C') {
      this.ui.onClear();
    } else if (e.key === 'm' || e.key === 'M') {
      this.ui.onToggleMute();
    } else if (e.key === 'w' || e.key === 'W') {
      this.ui.onToggleWind();
    }
  }

  setTool(id) {
    this.tool = id;
    if (this.ui.onToolChange) this.ui.onToolChange(id);
  }

  // What the renderer draws for the current drag or grab.
  overlay() {
    if (this.dragStart && this.mouse.down) {
      return {
        dragLine: { x1: this.dragStart.x, y1: this.dragStart.y, x2: this.mouse.x, y2: this.mouse.y },
      };
    }
    if (this.grabbed) {
      return {
        grabLine: {
          x1: this.grabbed.particle.x, y1: this.grabbed.particle.y,
          x2: this.mouse.x, y2: this.mouse.y,
        },
      };
    }
    return {};
  }
}
