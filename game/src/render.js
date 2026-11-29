// Scrapworks render: everything the player sees, drawn on one canvas.
// The yard is a junkyard at sunset — a warm sky, crane and container
// silhouettes, dirt ground — and every part is drawn with its material's
// texture, so wood reads as wood and steel as steel. Beams under strain glow
// red at their joints, which is how the game shows force before a snap.

import { WORLD } from './config.js';
import { FLAG } from './challenges.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.clouds = [
      { x: 120, y: 90, s: 1.2 }, { x: 520, y: 60, s: 0.9 },
      { x: 900, y: 110, s: 1.4 }, { x: 1150, y: 70, s: 0.8 },
    ];
  }

  draw(view) {
    const { ctx } = this;
    const { world } = view;
    ctx.save();
    if (world.shake > 0) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    this.drawSky(ctx);
    this.drawBackground(ctx);
    this.drawGround(ctx);
    if (view.challengeId === 'bridge') this.drawFlag(ctx);
    if (view.nest) this.drawNest(ctx, view.nest);
    this.drawParts(ctx, world);
    this.drawEffects(ctx, world);
    if (view.dragLine) this.drawDragLine(ctx, view.dragLine);
    if (view.grabLine) this.drawGrabLine(ctx, view.grabLine);
    if (world.flash > 0) {
      ctx.fillStyle = `rgba(255, 220, 140, ${world.flash * 0.55})`;
      ctx.fillRect(-20, -20, WORLD.width + 40, WORLD.height + 40);
    }
    ctx.restore();
  }

  drawSky(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, WORLD.height);
    g.addColorStop(0, '#2b2a55');
    g.addColorStop(0.45, '#7a4a6e');
    g.addColorStop(0.75, '#e08a4c');
    g.addColorStop(1, '#f7b267');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    // Low sun.
    const sun = ctx.createRadialGradient(1010, 180, 8, 1010, 180, 120);
    sun.addColorStop(0, 'rgba(255, 236, 180, 0.95)');
    sun.addColorStop(0.4, 'rgba(255, 190, 110, 0.45)');
    sun.addColorStop(1, 'rgba(255, 190, 110, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(880, 50, 260, 260);
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.arc(1010, 180, 34, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 214, 180, 0.35)';
    for (const c of this.clouds) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 70 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 40 * c.s, c.y + 6, 50 * c.s, 13 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBackground(ctx) {
    // Distant junkyard silhouettes: a crane, stacked containers, a fence.
    ctx.fillStyle = 'rgba(43, 34, 66, 0.55)';
    // Crane.
    ctx.fillRect(80, 300, 18, 412);
    ctx.fillRect(80, 300, 260, 14);
    ctx.fillRect(300, 314, 10, 60);
    ctx.beginPath();
    ctx.moveTo(98, 300); ctx.lineTo(180, 380); ctx.lineTo(180, 396); ctx.lineTo(98, 314);
    ctx.fill();
    // Crane cable and hook block hanging from the arm tip.
    ctx.fillRect(328, 314, 3, 110);
    ctx.fillRect(316, 424, 28, 20);
    // Containers.
    ctx.fillStyle = 'rgba(58, 44, 74, 0.6)';
    ctx.fillRect(1080, 620, 150, 92);
    ctx.fillRect(1100, 548, 130, 72);
    ctx.fillRect(150, 660, 120, 52);
    ctx.fillStyle = 'rgba(255, 190, 120, 0.16)';
    for (let i = 0; i < 5; i++) ctx.fillRect(1092 + i * 28, 628, 10, 76);
    // Fence posts along the back.
    ctx.fillStyle = 'rgba(43, 34, 66, 0.5)';
    for (let x = 0; x < WORLD.width; x += 64) ctx.fillRect(x, 668, 6, 44);
    ctx.fillRect(0, 668, WORLD.width, 5);
  }

  drawGround(ctx) {
    const g = ctx.createLinearGradient(0, WORLD.groundY, 0, WORLD.height);
    g.addColorStop(0, '#6b4a2f');
    g.addColorStop(0.25, '#54371f');
    g.addColorStop(1, '#3a2413');
    ctx.fillStyle = g;
    ctx.fillRect(0, WORLD.groundY, WORLD.width, WORLD.height - WORLD.groundY);
    ctx.fillStyle = '#7d5a35';
    ctx.fillRect(0, WORLD.groundY, WORLD.width, 5);
    // Dirt speckles.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 90; i++) {
      const x = (i * 137) % WORLD.width;
      const y = WORLD.groundY + 12 + ((i * 53) % 70);
      ctx.fillRect(x, y, 3 + (i % 3), 2);
    }
    // Grass tufts on the lip.
    ctx.strokeStyle = '#5d7a3a';
    ctx.lineWidth = 2;
    for (let x = 20; x < WORLD.width; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, WORLD.groundY);
      ctx.lineTo(x - 4, WORLD.groundY - 9);
      ctx.moveTo(x + 6, WORLD.groundY);
      ctx.lineTo(x + 10, WORLD.groundY - 8);
      ctx.stroke();
    }
  }

  drawFlag(ctx) {
    const { x, y } = FLAG;
    ctx.strokeStyle = '#e8e0d0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 84);
    ctx.stroke();
    ctx.fillStyle = '#37c978';
    ctx.beginPath();
    ctx.moveTo(x, y - 84);
    ctx.lineTo(x + 44, y - 70);
    ctx.lineTo(x, y - 56);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8e0d0';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('FLAG', x - 6, y - 92);
  }

  drawNest(ctx, nest) {
    ctx.strokeStyle = '#c98f3d';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(nest.x, nest.y, nest.r, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.strokeStyle = '#8a5f22';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(nest.x, nest.y + 4, nest.r - 8, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
    ctx.fillStyle = '#e8e0d0';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('NEST', nest.x - 18, nest.y - nest.r - 8);
  }

  drawParts(ctx, world) {
    // Platforms first (they sit behind loose parts), then everything else.
    const parts = [...world.parts.values()];
    for (const part of parts) if (part.kind === 'platform') this.drawPlatform(ctx, part);
    for (const part of parts) {
      if (part.kind === 'platform') continue;
      if (part.kind === 'beam') this.drawBeam(ctx, part);
      else if (part.kind === 'ball') this.drawBall(ctx, part);
      else if (part.kind === 'wheel') this.drawWheel(ctx, part);
      else if (part.kind === 'crate') this.drawCrate(ctx, part);
      else if (part.kind === 'rope') this.drawRope(ctx, part);
      else if (part.kind === 'spring') this.drawSpring(ctx, part);
      else if (part.kind === 'bomb') this.drawBomb(ctx, part);
      else if (part.kind === 'egg') this.drawEgg(ctx, part);
    }
  }

  drawPlatform(ctx, part) {
    const [a, b] = part.particles;
    ctx.strokeStyle = '#4c3a26';
    ctx.lineCap = 'round';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.strokeStyle = '#6b5232';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - 2);
    ctx.lineTo(b.x, b.y - 2);
    ctx.stroke();
  }

  beamStyle(ctx, material, strain) {
    const hot = Math.min(1, Math.abs(strain) / 0.1);
    if (material === 'steel') {
      const g = ctx.createLinearGradient(0, 0, 0, 1);
      void g;
      return { fill: hot > 0.4 ? '#c96a5a' : '#8d9aa8', edge: '#5d6b7a', hot };
    }
    return { fill: hot > 0.4 ? '#c96a4e' : '#b07a3e', edge: '#7d5527', hot };
  }

  drawBeam(ctx, part) {
    const link = part.constraints[0];
    if (!link) return;
    const { a, b } = link;
    const mat = this.beamStyle(ctx, part.material, link.strain);
    const thick = part.material === 'steel' ? 8 : 10;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.fillStyle = mat.fill;
    ctx.strokeStyle = mat.edge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.rect(0, -thick / 2, len, thick);
    ctx.fill();
    ctx.stroke();
    // Wood grain or steel rivets along the beam.
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(6, -thick / 4);
    ctx.lineTo(len - 6, -thick / 4);
    ctx.moveTo(6, thick / 4);
    ctx.lineTo(len - 6, thick / 4);
    ctx.stroke();
    if (part.material === 'steel') {
      ctx.fillStyle = '#5d6b7a';
      for (const rx of [14, len - 14]) {
        ctx.beginPath();
        ctx.arc(rx, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    // Strain glow at the joints: redder means closer to snapping.
    if (mat.hot > 0.25) {
      ctx.fillStyle = `rgba(255, 60, 30, ${(mat.hot - 0.25) * 0.9})`;
      for (const p of [a, b]) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    this.drawJoint(ctx, a);
    this.drawJoint(ctx, b);
  }

  drawJoint(ctx, p) {
    if (p.pinned) {
      ctx.fillStyle = '#ffd94a';
      ctx.strokeStyle = '#7a5b00';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      ctx.fillStyle = '#7a5b00';
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(40, 26, 12, 0.8)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBall(ctx, part) {
    const p = part.particles[0];
    const r = part.radius;
    const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
    g.addColorStop(0, '#dfe8f2');
    g.addColorStop(0.5, '#8d9aa8');
    g.addColorStop(1, '#4c5a68');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#333f4a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(p.x - r * 0.35, p.y - r * 0.4, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    if (part.wrecking) {
      ctx.fillStyle = '#ffd94a';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WRECKER', p.x, p.y + 4);
      ctx.textAlign = 'left';
    }
  }

  drawWheel(ctx, part) {
    const p = part.particles[0];
    const r = part.radius;
    ctx.fillStyle = '#2b2b30';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#151517';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    // Spokes rotate with the spin the world tracks.
    ctx.strokeStyle = '#5d6b7a';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const a = part.spin + (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(a) * r * 0.9, p.y + Math.sin(a) * r * 0.9);
      ctx.stroke();
    }
    ctx.fillStyle = '#2b2b30';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  drawCrate(ctx, part) {
    const ps = part.particles;
    ctx.fillStyle = '#c98f3d';
    ctx.strokeStyle = '#8a5f22';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ps[0].x, ps[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(ps[i].x, ps[i].y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(138, 95, 34, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ps[0].x, ps[0].y);
    ctx.lineTo(ps[2].x, ps[2].y);
    ctx.moveTo(ps[1].x, ps[1].y);
    ctx.lineTo(ps[3].x, ps[3].y);
    ctx.stroke();
  }

  drawRope(ctx, part) {
    const ps = part.particles;
    ctx.strokeStyle = '#a8845a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ps[0].x, ps[0].y);
    for (let i = 1; i < ps.length; i++) ctx.lineTo(ps[i].x, ps[i].y);
    ctx.stroke();
    for (const p of ps) {
      ctx.fillStyle = '#8a6a3e';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSpring(ctx, part) {
    const link = part.constraints[0];
    if (!link) return;
    const { a, b } = link;
    const coils = 7;
    ctx.strokeStyle = '#c3d2e0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    ctx.moveTo(a.x, a.y);
    for (let i = 1; i < coils; i++) {
      const t = i / coils;
      const off = (i % 2 === 0 ? 1 : -1) * 9;
      ctx.lineTo(a.x + dx * t + nx * off, a.y + dy * t + ny * off);
    }
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    this.drawJoint(ctx, a);
    this.drawJoint(ctx, b);
  }

  drawBomb(ctx, part) {
    const p = part.particles[0];
    const blink = Math.sin(Date.now() / 90) > 0;
    ctx.fillStyle = '#22222a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#55555f';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = blink ? '#ff5a2e' : '#ffd94a';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 16, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawEgg(ctx, part) {
    const p = part.particles[0];
    ctx.fillStyle = part.cracked ? '#d8cdb2' : '#fdf6e3';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b09a6a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (part.cracked) {
      ctx.strokeStyle = '#7a5b2e';
      ctx.beginPath();
      ctx.moveTo(p.x - 8, p.y - 4);
      ctx.lineTo(p.x, p.y + 2);
      ctx.lineTo(p.x + 7, p.y - 5);
      ctx.stroke();
    }
  }

  drawEffects(ctx, world) {
    for (const e of world.effects) {
      const alpha = Math.max(0, e.life / e.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = e.color;
      if (e.kind === 'splinter') {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.life * 0.3);
        ctx.fillRect(-e.size, -1, e.size * 2, 2);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * (e.kind === 'dust' ? (1 + (1 - alpha)) : 1), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  drawDragLine(ctx, line) {
    ctx.strokeStyle = 'rgba(255, 217, 74, 0.9)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(line.x1, line.y1);
    ctx.lineTo(line.x2, line.y2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.arc(line.x1, line.y1, 5, 0, Math.PI * 2);
    ctx.arc(line.x2, line.y2, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawGrabLine(ctx, line) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(line.x1, line.y1);
    ctx.lineTo(line.x2, line.y2);
    ctx.stroke();
  }
}
