// render.js — Wreckyard's drawing: sky, hills, terrain, bodies, particles.
// One job: turn a World into a picture. No simulation, no input, no state.

import { PALETTE, WORLD } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.clouds = [];
    for (let i = 0; i < 9; i++) {
      this.clouds.push({ x: (i * 397) % 3600, y: 90 + (i * 67) % 180, s: 0.7 + ((i * 31) % 10) / 14 });
    }
  }

  resize(w, h) {
    this.canvas.width = w;
    this.canvas.height = h;
  }

  draw(world, camera, ui) {
    const ctx = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (world.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    this.drawSky(ctx, W, H, camera);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);
    this.drawTerrain(ctx, world, camera);
    this.drawMarkers(ctx, world);
    this.drawLinks(ctx, world);
    this.drawPoints(ctx, world);
    this.drawParticles(ctx, world);
    ctx.restore();
    ctx.restore();
    if (ui) this.drawOverlayText(ctx, ui);
  }

  drawSky(ctx, W, H, camera) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Parallax hills: two soft ridges that drift slower than the world.
    for (const [colour, factor, base, amp] of [
      [PALETTE.hillFar, 0.25, H * 0.62, 46],
      [PALETTE.hillNear, 0.5, H * 0.74, 60],
    ]) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(0, H);
      const off = camera.x * factor;
      for (let x = -40; x <= W + 40; x += 40) {
        const wx = x + off;
        const y = base + Math.sin(wx * 0.004) * amp + Math.sin(wx * 0.011) * amp * 0.4;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
    }
    // Clouds drift with the camera, slowly.
    ctx.fillStyle = PALETTE.cloud;
    for (const c of this.clouds) {
      const sx = ((c.x - camera.x * 0.15) % 3800 + 3800) % 3800 / 3600 * (W + 200) - 100;
      const sy = c.y * c.s;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 46 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(sx + 30 * c.s, sy + 4, 34 * c.s, 13 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(sx - 32 * c.s, sy + 5, 30 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawTerrain(ctx, world) {
    for (const s of world.ground) {
      const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
      const angle = Math.atan2(s.y2 - s.y1, s.x2 - s.x1);
      ctx.save();
      ctx.translate(s.x1, s.y1);
      ctx.rotate(angle);
      // Dirt body.
      ctx.fillStyle = PALETTE.ground;
      ctx.fillRect(0, 0, len, 320);
      // Grassy top strip with a ragged edge.
      ctx.fillStyle = PALETTE.groundTop;
      ctx.fillRect(0, -2, len, 12);
      ctx.fillStyle = '#6d7a4c';
      for (let x = 6; x < len; x += 26) {
        ctx.fillRect(x, -6, 4, 8);
      }
      // Speckles for texture.
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      for (let x = 14; x < len; x += 54) {
        ctx.fillRect(x, 26 + (x % 3) * 18, 8, 5);
      }
      ctx.restore();
    }
  }

  drawMarkers(ctx, world) {
    for (const f of world.flags) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.strokeStyle = '#4a4238';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -120); ctx.stroke();
      ctx.fillStyle = PALETTE.flag;
      ctx.beginPath();
      ctx.moveTo(0, -120); ctx.lineTo(64, -102); ctx.lineTo(0, -84);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8e2d2';
      ctx.font = 'bold 17px sans-serif';
      ctx.fillText(f.label, 8, -132);
      ctx.restore();
    }
    for (const s of world.stars) {
      ctx.save();
      ctx.translate(s.x, s.y);
      const pulse = s.taken ? 1 : 1 + Math.sin(Date.now() / 300) * 0.08;
      ctx.scale(pulse, pulse);
      ctx.fillStyle = PALETTE.star;
      ctx.strokeStyle = '#8a6d1f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 30 : 13;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    for (const t of world.targets) {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.strokeStyle = '#b0492f';
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(0, 0, t.r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#e8e2d2';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, t.r - 12, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#b0492f';
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8e2d2';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t.label, 0, -t.r - 10);
      ctx.restore();
    }
  }

  drawLinks(ctx, world) {
    for (const l of world.engine.links) {
      const a = l.a, b = l.b;
      if (l.kind === 'rope') {
        ctx.strokeStyle = PALETTE.rope;
        ctx.lineWidth = 3;
        ctx.beginPath();
        // Slight sag for a rope that is not taut.
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        const sag = Math.max(0, l.rest - Math.hypot(b.x - a.x, b.y - a.y)) * 0.3;
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my + sag, b.x, b.y);
        ctx.stroke();
        continue;
      }
      const mat = l.material === 'steel'
        ? { c: PALETTE.steel, dark: PALETTE.steelDark, light: PALETTE.steelLight, w: 9 }
        : { c: PALETTE.wood, dark: PALETTE.woodDark, light: PALETTE.woodLight, w: 11 };
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      // Beam body.
      ctx.strokeStyle = mat.c;
      ctx.lineWidth = mat.w;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      // Grain or hatching along the beam.
      ctx.strokeStyle = mat.dark;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(a.x + nx * 2, a.y + ny * 2);
      ctx.lineTo(b.x + nx * 2, b.y + ny * 2);
      ctx.moveTo(a.x - nx * 2, a.y - ny * 2);
      ctx.lineTo(b.x - nx * 2, b.y - ny * 2);
      ctx.stroke();
      if (l.material === 'steel') {
        ctx.strokeStyle = mat.light;
        ctx.lineWidth = 1;
        for (let t = 0.2; t < 0.9; t += 0.2) {
          const px = a.x + dx * t, py = a.y + dy * t;
          ctx.beginPath();
          ctx.moveTo(px - nx * 4, py - ny * 4);
          ctx.lineTo(px + nx * 4, py + ny * 4);
          ctx.stroke();
        }
      }
      // Joint bolts.
      ctx.fillStyle = mat.dark;
      ctx.beginPath(); ctx.arc(a.x, a.y, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawPoints(ctx, world) {
    const drawn = new Set();
    // Boxes first (quads of four corner points).
    for (const p of world.engine.points) {
      if (!p.isBoxCorner || drawn.has(p)) continue;
      // Find the box this corner belongs to via its edge links.
      const corners = [p];
      for (const l of world.engine.links) {
        if (l.kind !== 'edge') continue;
        if (l.a === p && !corners.includes(l.b)) corners.push(l.b);
        if (l.b === p && !corners.includes(l.a)) corners.push(l.a);
      }
      if (corners.length < 4) continue;
      for (const c of corners) drawn.add(c);
      // Order corners around their centre.
      const cx = corners.reduce((s, c) => s + c.x, 0) / 4;
      const cy = corners.reduce((s, c) => s + c.y, 0) / 4;
      const ordered = [...corners].sort((a, b) =>
        Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
      ctx.fillStyle = PALETTE.crate;
      ctx.strokeStyle = PALETTE.crateDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ordered.forEach((c, i) => (i === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = PALETTE.crateDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ordered[0].x, ordered[0].y); ctx.lineTo(ordered[2].x, ordered[2].y);
      ctx.moveTo(ordered[1].x, ordered[1].y); ctx.lineTo(ordered[3].x, ordered[3].y);
      ctx.stroke();
    }
    for (const p of world.engine.points) {
      if (p.isBoxCorner) continue;
      if (p.isWheel) {
        const wheel = world.engine.wheels.find((w) => w.point === p);
        const angle = wheel ? wheel.angle : 0;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        ctx.fillStyle = PALETTE.wheel;
        ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, p.r - 3, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = PALETTE.wheelHub;
        ctx.lineWidth = 4;
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * (p.r - 4), Math.sin(a) * (p.r - 4));
          ctx.stroke();
        }
        ctx.fillStyle = PALETTE.wheelHub;
        ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        continue;
      }
      if (p.isBomb) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = PALETTE.bomb;
        ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = PALETTE.fuse;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -p.r); ctx.quadraticCurveTo(8, -p.r - 10, 4, -p.r - 16); ctx.stroke();
        const spark = 2 + Math.sin(Date.now() / 60) * 1.5;
        ctx.fillStyle = '#f2c14e';
        ctx.beginPath(); ctx.arc(4, -p.r - 17, spark, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        continue;
      }
      if (p.isBall) {
        ctx.fillStyle = PALETTE.ball;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = PALETTE.ballDark;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r - 1.5, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.beginPath(); ctx.arc(p.x - 5, p.y - 6, 4, 0, Math.PI * 2); ctx.fill();
        continue;
      }
      // Plain joint point.
      ctx.fillStyle = '#6b5a44';
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(p.r, 4), 0, Math.PI * 2); ctx.fill();
    }
  }

  drawParticles(ctx, world) {
    for (const pt of world.particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.colour;
      if (pt.kind === 'ring') {
        ctx.strokeStyle = pt.colour;
        ctx.lineWidth = Math.max(2, 14 * a);
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.stroke();
      } else if (pt.kind === 'smoke') {
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size * (2 - a), 0, Math.PI * 2); ctx.fill();
      } else if (pt.kind === 'fire') {
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size * a, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  drawOverlayText(ctx, ui) {
    if (!ui.banner) return;
    const W = this.canvas.width;
    ctx.save();
    // A solid band behind the banner so clouds never wash the text out.
    ctx.fillStyle = 'rgba(38,40,37,0.95)';
    ctx.fillRect(0, 84, W, 112);
    ctx.fillStyle = '#d8a24a';
    ctx.fillRect(0, 196, W, 4);
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#f2e9d0';
    ctx.fillText(ui.banner, W / 2, 150);
    if (ui.subbanner) {
      ctx.font = 'bold 20px sans-serif';
      ctx.fillStyle = '#d8cdb4';
      ctx.fillText(ui.subbanner, W / 2, 186);
    }
    ctx.restore();
  }

  // Ghost preview while the player drags a beam: a dashed line + snap dot.
  drawGhost(ctx, camera, ghost) {
    if (!ghost) return;
    const ctx2 = this.ctx;
    ctx2.save();
    ctx2.translate(this.canvas.width / 2, this.canvas.height / 2);
    ctx2.scale(camera.zoom, camera.zoom);
    ctx2.translate(-camera.x, -camera.y);
    ctx2.strokeStyle = 'rgba(232,226,210,0.9)';
    ctx2.setLineDash([8, 6]);
    ctx2.lineWidth = 3;
    ctx2.beginPath();
    ctx2.moveTo(ghost.x1, ghost.y1);
    ctx2.lineTo(ghost.x2, ghost.y2);
    ctx2.stroke();
    ctx2.setLineDash([]);
    ctx2.fillStyle = '#e8a34a';
    ctx2.beginPath(); ctx2.arc(ghost.x2, ghost.y2, 6, 0, Math.PI * 2); ctx2.fill();
    ctx2.restore();
  }
}
