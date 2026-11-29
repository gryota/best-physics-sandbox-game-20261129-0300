// Scrapworks — mouse + keyboard input: tools, drag placement, grab, pin.
import {
  makeBeamPart, makeBallPart, makeWheelPart, makeCratePart,
  makeRopePart, makeSpringPart, makeBombPart,
} from './parts.js';
import { makeParticle, makeConstraint } from './physics.js';
import { TOOLS } from './config.js';

export class InputHandler {
  constructor(canvas, world, ui) {
    this.canvas = canvas;
    this.world = world;
    this.ui = ui; // { sound, setTool, currentTool, onAction }
    this.mouse = { x: 0, y: 0, down: false };
    this.dragStart = null;
    this.grabLink = null;
    this.grabAnchor = null;
    this.grabPart = null;

    canvas.addEventListener('mousedown', (e) => this.onDown(e));
    canvas.addEventListener('mousemove', (e) => this.onMove(e));
    canvas.addEventListener('mouseup', (e) => this.onUp(e));
    canvas.addEventListener('mouseleave', () => this.onUp(null));
    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  toWorld(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 1280,
      y: ((e.clientY - rect.top) / rect.height) * 800,
    };
  }

  nearestParticle(x, y, maxDist, includeStatic = false) {
    let best = null;
    let bestD = maxDist;
    for (const p of this.world.physics.particles) {
      if (p.invMass === 0 && !includeStatic) continue;
      if (includeStatic) {
        const part = this.world.parts.get(p.partId);
        if (part && part.kind === 'platform') continue;
      }
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  nearestPart(x, y, maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const part of this.world.parts.values()) {
      const c = this.world.partCenter(part);
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < bestD) { bestD = d; best = part; }
    }
    return best;
  }

  onDown(e) {
    const pos = this.toWorld(e);
    this.mouse.x = pos.x;
    this.mouse.y = pos.y;
    this.mouse.down = true;
    const tool = this.ui.currentTool;
    const ph = this.world.physics;

    if (tool === 'grab') {
      const p = this.nearestParticle(pos.x, pos.y, 60);
      if (p) {
        this.grabAnchor = makeParticle(pos.x, pos.y, 0, 0);
        ph.addParticle(this.grabAnchor);
        this.grabLink = makeConstraint(this.grabAnchor, p, 'beam', 0.4, Infinity, 0);
        ph.addConstraint(this.grabLink);
        this.grabPart = p;
      }
      return;
    }
    if (tool === 'beam' || tool === 'steel' || tool === 'rope' || tool === 'spring') {
      this.dragStart = pos;
      return;
    }
    if (tool === 'ball') {
      this.world.addPart(makeBallPart(ph, pos.x, pos.y, 20));
      this.ui.sound.play('place', pos.x, 0.8);
      return;
    }
    if (tool === 'wheel') {
      this.world.addPart(makeWheelPart(ph, pos.x, pos.y, 22));
      this.ui.sound.play('place', pos.x, 0.8);
      return;
    }
    if (tool === 'crate') {
      this.world.addPart(makeCratePart(ph, pos.x, pos.y, 44));
      this.ui.sound.play('place', pos.x, 0.8);
      return;
    }
    if (tool === 'bomb') {
      this.world.addPart(makeBombPart(ph, pos.x, pos.y));
      this.ui.sound.play('place', pos.x, 0.8);
      return;
    }
    if (tool === 'pin') {
      const p = this.nearestParticle(pos.x, pos.y, 30, true);
      if (p) {
        p.pinned = !p.pinned;
        // A user-pinned joint must hold: park its inverse mass at 0 so
        // constraints cannot drag it, and restore it on unpin.
        if (p.pinned) {
          p._savedInvMass = p.invMass;
          p.invMass = 0;
        } else if (p._savedInvMass !== undefined) {
          p.invMass = p._savedInvMass;
          delete p._savedInvMass;
        }
        this.ui.sound.play('click', pos.x, 0.8);
        this.world.log(p.pinned ? 'Joint pinned.' : 'Joint unpinned.');
      }
      return;
    }
    if (tool === 'erase') {
      const part = this.nearestPart(pos.x, pos.y, 60);
      if (part && part.kind !== 'platform') {
        this.world.removePart(part.id);
        this.ui.sound.play('click', pos.x, 0.8);
        this.world.log(`Removed a ${part.kind}.`);
      }
      return;
    }
  }

  onMove(e) {
    const pos = this.toWorld(e);
    this.mouse.x = pos.x;
    this.mouse.y = pos.y;
    if (this.grabAnchor) {
      this.grabAnchor.x = pos.x;
      this.grabAnchor.y = pos.y;
      this.grabAnchor.px = pos.x;
      this.grabAnchor.py = pos.y;
    }
  }

  onUp(e) {
    if (e) {
      const pos = this.toWorld(e);
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
    }
    this.mouse.down = false;
    if (this.grabLink) {
      this.world.physics.constraints =
        this.world.physics.constraints.filter((c) => c !== this.grabLink);
      this.world.physics.particles =
        this.world.physics.particles.filter((p) => p !== this.grabAnchor);
      this.grabLink = null;
      this.grabAnchor = null;
      this.grabPart = null;
    }
    if (this.dragStart) {
      const a = this.dragStart;
      const b = { x: this.mouse.x, y: this.mouse.y };
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      this.dragStart = null;
      if (len < 14) return;
      const ph = this.world.physics;
      const tool = this.ui.currentTool;
      if (tool === 'beam' || tool === 'steel') {
        const minLen = 18;
        const t = Math.max(1, minLen / len);
        const bx = a.x + (b.x - a.x) * t;
        const by = a.y + (b.y - a.y) * t;
        this.world.addPart(makeBeamPart(ph, a.x, a.y, bx, by, tool === 'steel' ? 'steel' : 'wood'));
      } else if (tool === 'rope') {
        const segs = Math.max(4, Math.min(14, Math.round(len / 26)));
        this.world.addPart(makeRopePart(ph, a.x, a.y, b.x, b.y, segs));
      } else if (tool === 'spring') {
        this.world.addPart(makeSpringPart(ph, a.x, a.y, b.x, b.y));
      }
      this.ui.sound.play('place', b.x, 0.8);
    }
  }

  onKey(e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const key = e.key.toLowerCase();
    const tool = TOOLS.find((t) => t.hotkey.toLowerCase() === key);
    if (tool) {
      this.ui.setTool(tool.id);
      return;
    }
    if (key === ' ') { e.preventDefault(); this.ui.onAction('pause'); }
    else if (key === 'c') this.ui.onAction('clear');
    else if (key === 'm') this.ui.onAction('mute');
    else if (key === 'w') this.ui.onAction('wind');
  }

  // Lines the renderer draws: the current drag preview and the grab tether.
  overlay() {
    let dragLine = null;
    let grabLine = null;
    if (this.dragStart && this.mouse.down) {
      dragLine = { x1: this.dragStart.x, y1: this.dragStart.y, x2: this.mouse.x, y2: this.mouse.y };
    }
    if (this.grabAnchor && this.grabPart) {
      grabLine = { x1: this.grabAnchor.x, y1: this.grabAnchor.y, x2: this.grabPart.x, y2: this.grabPart.y };
    }
    return { dragLine, grabLine };
  }
}
