// Scrapworks — canvas renderer: sunset junkyard, parts, effects.
import { MATERIALS } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.clouds = [
      { x: 120, y: 90, w: 180, s: 1 },
      { x: 520, y: 60, w: 240, s: 0.7 },
      { x: 900, y: 110, w: 200, s: 0.9 },
      { x: 1150, y: 70, w: 150, s: 0.6 },
    ];
  }

  draw(view) {
    const { world } = view;
    const ctx = this.ctx;
    ctx.save();
    if (world.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    this.drawSky(ctx);
    this.drawSilhouettes(ctx);
    this.drawGround(ctx);
    const meta = world.challengeMeta || {};
    if (meta.flag) this.drawFlag(ctx, meta.flag);
    if (meta.nest) this.drawNest(ctx, meta.nest);
    this.drawParts(ctx, world);
    this.drawEffects(ctx, world);
    if (view.dragLine) this.drawDragLine(ctx, view.dragLine);
    if (view.grabLine) this.drawGrabLine(ctx, view.grabLine);
    ctx.restore();
    if (world.flash > 0.02) {
      ctx.fillStyle = `rgba(255, 240, 200, ${world.flash * 0.55})`;
      ctx.fillRect(0, 0, 1280, 800);
    }
  }

  drawSky(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 712);
    g.addColorStop(0, '#2b2a55');
    g.addColorStop(0.45, '#7a4a6e');
    g.addColorStop(0.75, '#e08a4c');
    g.addColorStop(1, '#f7b267');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 712);
    // Low sun.
    const sg = ctx.createRadialGradient(1020, 560, 10, 1020, 560, 150);
    sg.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
    sg.addColorStop(0.4, 'rgba(255, 190, 90, 0.55)');
    sg.addColorStop(1, 'rgba(255, 170, 80, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(850, 390, 340, 340);
    ctx.fillStyle = '#ffdf8a';
    ctx.beginPath();
    ctx.arc(1020, 560, 46, 0, Math.PI * 2);
    ctx.fill();
    // Clouds.
    ctx.fillStyle = 'rgba(255, 205, 170, 0.28)';
    for (const c of this.clouds) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.w / 2, 16 * c.s + 8, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 40, c.y + 8, c.w / 3, 12 * c.s + 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSilhouettes(ctx) {
    ctx.fillStyle = 'rgba(43, 32, 54, 0.85)';
    // Crane tower + jib with a hanging cable and hook block at x ~328.
    ctx.fillRect(96, 300, 26, 412);
    ctx.fillRect(96, 300, 260, 18);
    ctx.fillRect(300, 318, 10, 60);
    ctx.strokeStyle = 'rgba(43, 32, 54, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(328, 318);
    ctx.lineTo(328, 430);
    ctx.stroke();
    ctx.fillRect(312, 430, 32, 26);
    // Stacked containers.
    ctx.fillStyle = 'rgba(52, 38, 60, 0.9)';
    ctx.fillRect(60, 620, 150, 92);
    ctx.fillRect(80, 540, 130, 80);
    ctx.fillRect(1080, 600, 140, 112);
    ctx.fillRect(1120, 520, 100, 80);
    // Fence posts along the back.
    ctx.fillStyle = 'rgba(43, 32, 54, 0.7)';
    for (let x = 240; x < 1280; x += 72) ctx.fillRect(x, 660, 6, 52);
    ctx.fillRect(230, 668, 1050, 4);
  }

  drawGround(ctx) {
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(0, 712, 1280, 88);
    ctx.fillStyle = '#5d4028';
    ctx.fillRect(0, 712, 1280, 10);
    ctx.fillStyle = '#6b4c2f';
    for (let i = 0; i < 90; i++) {
      const x = (i * 137) % 1280;
      const y = 724 + ((i * 53) % 66);
      ctx.fillRect(x, y, 3, 2);
    }
    // Grass tufts on the top edge.
    ctx.strokeStyle = '#7d9b4a';
    ctx.lineWidth = 2;
    for (let x = 30; x < 1280; x += 97) {
      ctx.beginPath();
      ctx.moveTo(x, 712);
      ctx.lineTo(x - 4, 700);
      ctx.moveTo(x + 4, 712);
      ctx.lineTo(x + 8, 701);
      ctx.stroke();
    }
  }

  drawFlag(ctx, flag) {
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(flag.x, flag.y);
    ctx.lineTo(flag.x, flag.y - 92);
    ctx.stroke();
    ctx.fillStyle = '#37c978';
    ctx.beginPath();
    ctx.moveTo(flag.x, flag.y - 92);
    ctx.lineTo(flag.x + 52, flag.y - 78);
    ctx.lineTo(flag.x, flag.y - 62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('GOAL', flag.x + 4, flag.y - 100);
  }

  drawNest(ctx, nest) {
    ctx.strokeStyle = '#8a5f2c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(nest.x, nest.y + 6, nest.r, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(138, 95, 44, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(nest.x, nest.y + 6, nest.r - 10, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  }

  drawParts(ctx, world) {
    for (const part of world.parts.values()) {
      if (part.kind === 'platform') this.drawPlatform(ctx, part);
    }
    for (const part of world.parts.values()) {
      switch (part.kind) {
        case 'beam': this.drawBeam(ctx, part); break;
        case 'ball': this.drawBall(ctx, part); break;
        case 'wheel': this.drawWheel(ctx, part); break;
        case 'crate': this.drawCrate(ctx, part); break;
        case 'rope': this.drawRope(ctx, part); break;
        case 'spring': this.drawSpring(ctx, part); break;
        case 'bomb': this.drawBomb(ctx, part, world.time); break;
        case 'egg': this.drawEgg(ctx, part); break;
        default: break;
      }
    }
    // Red strain glow at stressed beam joints.
    for (const c of world.physics.constraints) {
      if (c.broken || c.type !== 'beam') continue;
      if (Math.abs(c.strain) > 0.025 || c.stress > 0.4) {
        const mx = (c.a.x + c.b.x) / 2;
        const my = (c.a.y + c.b.y) / 2;
        const g = ctx.createRadialGradient(mx, my, 1, mx, my, 18);
        g.addColorStop(0, 'rgba(255, 60, 40, 0.85)');
        g.addColorStop(1, 'rgba(255, 60, 40, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(mx, my, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      c.stress *= 0.95;
    }
  }

  drawPlatform(ctx, part) {
    const [a, b] = part.particles;
    const t = part.constraints[0].thickness;
    ctx.strokeStyle = '#3d2b18';
    ctx.lineCap = 'round';
    ctx.lineWidth = t * 2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.strokeStyle = '#6b4c2f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - t);
    ctx.lineTo(b.x, b.y - t);
    ctx.stroke();
  }

  drawBeam(ctx, part) {
    const [a, b] = part.particles;
    const c = part.constraints[0];
    const m = MATERIALS[part.material];
    const t = c.thickness;
    // Body.
    ctx.strokeStyle = m.color;
    ctx.lineCap = 'round';
    ctx.lineWidth = t * 2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    // Grain line + rivets.
    ctx.strokeStyle = m.dark;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.fillStyle = m.light;
    for (const p of [a, b]) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (c.broken) {
      ctx.strokeStyle = 'rgba(255,80,60,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo((a.x + b.x) / 2 - 6, (a.y + b.y) / 2 - 6);
      ctx.lineTo((a.x + b.x) / 2 + 6, (a.y + b.y) / 2 + 6);
      ctx.moveTo((a.x + b.x) / 2 + 6, (a.y + b.y) / 2 - 6);
      ctx.lineTo((a.x + b.x) / 2 - 6, (a.y + b.y) / 2 + 6);
      ctx.stroke();
    }
  }

  drawBall(ctx, part) {
    const p = part.particles[0];
    const g = ctx.createRadialGradient(p.x - 7, p.y - 8, 2, p.x, p.y, p.r);
    g.addColorStop(0, '#e8eef7');
    g.addColorStop(0.5, '#8d9bb5');
    g.addColorStop(1, '#4a5568');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2f3644';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(p.x - 7, p.y - 9, 4, 0, Math.PI * 2);
    ctx.fill();
    if (part.wrecking) {
      ctx.fillStyle = '#1c2430';
      ctx.font = `bold ${Math.max(10, p.r * 0.42)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('WRECKER', p.x, p.y + 4);
      ctx.textAlign = 'left';
    }
  }

  drawWheel(ctx, part) {
    const p = part.particles[0];
    ctx.fillStyle = '#22242c';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#565b6b';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Rotating spokes from part.spin.
    ctx.strokeStyle = '#c8ccd8';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const a = part.spin + (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(p.x - Math.cos(a) * (p.r - 4), p.y - Math.sin(a) * (p.r - 4));
      ctx.lineTo(p.x + Math.cos(a) * (p.r - 4), p.y + Math.sin(a) * (p.r - 4));
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawCrate(ctx, part) {
    const [tl, tr, br, bl] = part.particles;
    const m = MATERIALS.crate;
    ctx.fillStyle = m.color;
    ctx.strokeStyle = m.dark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y);
    ctx.lineTo(tr.x, tr.y);
    ctx.lineTo(br.x, br.y);
    ctx.lineTo(bl.x, bl.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // X cross.
    ctx.strokeStyle = m.dark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y);
    ctx.lineTo(br.x, br.y);
    ctx.moveTo(tr.x, tr.y);
    ctx.lineTo(bl.x, bl.y);
    ctx.stroke();
  }

  drawRope(ctx, part) {
    ctx.strokeStyle = '#d8c49a';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    part.particles.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  }

  drawSpring(ctx, part) {
    const [a, b] = part.particles;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    ctx.strokeStyle = '#d96a4e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const coils = 6;
    for (let i = 0; i <= coils * 2; i++) {
      const t = i / (coils * 2);
      const off = (i % 2 === 0 ? 0 : (i % 4 === 1 ? 8 : -8));
      const x = a.x + dx * t + nx * off;
      const y = a.y + dy * t + ny * off;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  drawBomb(ctx, part, time) {
    const p = part.particles[0];
    ctx.fillStyle = '#1e1e26';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Blinking fuse.
    const blink = Math.floor(time / 12) % 2 === 0;
    ctx.strokeStyle = '#c98f4e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - p.r);
    ctx.quadraticCurveTo(p.x + 8, p.y - p.r - 10, p.x + 12, p.y - p.r - 6);
    ctx.stroke();
    if (blink) {
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(p.x + 12, p.y - p.r - 6, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawEgg(ctx, part) {
    const p = part.particles[0];
    ctx.fillStyle = '#f7ead2';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.r * 0.8, p.r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a06a';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (part.cracked) {
      ctx.strokeStyle = '#7a5a3a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x - 6, p.y - 12);
      ctx.lineTo(p.x - 2, p.y - 4);
      ctx.lineTo(p.x - 7, p.y + 3);
      ctx.lineTo(p.x, p.y + 10);
      ctx.stroke();
    }
  }

  drawEffects(ctx, world) {
    for (const e of world.effects) {
      const a = 1 - e.life / e.maxLife;
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = e.color;
      if (e.kind === 'splinter') {
        ctx.fillRect(e.x - e.size / 2, e.y - e.size / 2, e.size, e.size * 0.5);
      } else {
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * a + 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  drawDragLine(ctx, line) {
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(line.x1, line.y1);
    ctx.lineTo(line.x2, line.y2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.arc(line.x2, line.y2, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  drawGrabLine(ctx, line) {
    ctx.strokeStyle = 'rgba(255, 217, 74, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(line.x1, line.y1);
    ctx.lineTo(line.x2, line.y2);
    ctx.stroke();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.arc(line.x1, line.y1, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}
