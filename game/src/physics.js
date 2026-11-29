// physics.js — Wreckyard's verlet engine, written from scratch.
// One job: move points, hold links together, collide with the world.
// A Point is a mass with a previous position (velocity is implied).
// A Link holds two points at a rest distance; beams snap past a strain limit,
// ropes only pull, springs pull softly both ways.

import { WORLD, MATERIALS, clamp } from './config.js';

export class Point {
  constructor(x, y, radius = 0, invMass = 1) {
    this.x = x;
    this.y = y;
    this.px = x;
    this.py = y;
    this.r = radius;
    this.invMass = invMass;
    this.pinned = false;
    this.touching = false;
    this.id = Point.nextId++;
  }
  velocityX() { return this.x - this.px; }
  velocityY() { return this.y - this.py; }
  kick(vx, vy) { this.px -= vx; this.py -= vy; }
}
Point.nextId = 1;

export class Link {
  // kind: 'beam' | 'rope' | 'spring' | 'edge' (box edge, unbreakable-ish)
  constructor(a, b, kind = 'beam', material = 'wood') {
    this.a = a;
    this.b = b;
    this.kind = kind;
    this.material = material;
    this.rest = Math.hypot(b.x - a.x, b.y - a.y);
    const mat = MATERIALS[material] || MATERIALS.wood;
    this.breakStrain = kind === 'beam' ? mat.strength : kind === 'rope' ? mat.strength : Infinity;
    this.stiffness = kind === 'spring' ? 0.12 : 1;
    this.dead = false;
    this.strainFrames = 0; // consecutive substeps over the strain limit (filters one-frame spikes)
  }
  strain() {
    const d = Math.hypot(this.b.x - this.a.x, this.b.y - this.a.y);
    return Math.abs(d - this.rest) / Math.max(this.rest, 1);
  }
}

export class Engine {
  constructor() {
    this.points = [];
    this.links = [];
    this.segments = []; // static world: {x1,y1,x2,y2}
    this.wheels = []; // {point, radius, motor, throttle, angle}
    this.bombs = []; // {point, fuse, live}
    this.gravity = WORLD.gravity;
    this.wind = 0;
    this.timeScale = 1;
    this.events = []; // {type:'snap'|'break'|'boom'|'thud', x, y, power}
  }

  addPoint(p) { this.points.push(p); return p; }
  addLink(l) { this.links.push(l); return l; }
  addSegment(x1, y1, x2, y2) { this.segments.push({ x1, y1, x2, y2 }); }

  removePoint(p) {
    this.links = this.links.filter((l) => l.a !== p && l.b !== p);
    this.wheels = this.wheels.filter((w) => w.point !== p);
    this.bombs = this.bombs.filter((b) => b.point !== p);
    this.points = this.points.filter((q) => q !== p);
  }

  removeLink(l) { l.dead = true; this.links = this.links.filter((q) => q !== l); }

  step(dt) {
    const sdt = dt * this.timeScale;
    for (let s = 0; s < WORLD.substeps; s++) this.substep(sdt / WORLD.substeps);
    this.updateBombs(dt);
    this.updateWheels(dt);
    // Prune dead links left by breaking.
    if (this.links.some((l) => l.dead)) this.links = this.links.filter((l) => !l.dead);
  }

  substep(dt) {
    const g = this.gravity * dt * dt;
    const w = this.wind * dt * dt;
    for (const p of this.points) {
      if (p.pinned) { p.px = p.x; p.py = p.y; continue; }
      let vx = (p.x - p.px) * WORLD.airDrag;
      let vy = (p.y - p.py) * WORLD.airDrag;
      // Terminal velocity: a point never moves so far in one substep that it
      // can jump clean over a static segment.
      const sp = Math.hypot(vx, vy);
      if (sp > 10) { vx *= 10 / sp; vy *= 10 / sp; }
      p.px = p.x;
      p.py = p.y;
      p.x += vx + w * p.invMass;
      p.y += vy + g * p.invMass;
      p.touching = false;
      p.gx = undefined;
      p.gy = undefined;
    }
    for (let i = 0; i < WORLD.iterations; i++) {
      this.solveLinks();
      this.solveCollisions();
    }
    this.applyGroundFriction();
    this.checkBreaks();
  }

  // Ground friction, once per substep: a slow-creeping contact grips hard
  // (static friction holds a bridge end in place), a fast-rolling one barely
  // slows (a ball keeps rolling). Applied once, not per solver iteration.
  applyGroundFriction() {
    for (const p of this.points) {
      if (!p.touching || p.gx === undefined || p.pinned) continue;
      const vx = p.x - p.px, vy = p.y - p.py;
      const vt = vx * p.gx + vy * p.gy;
      const damp = Math.abs(vt) < 2 ? 0.8 : 0.05;
      p.px += vt * p.gx * damp;
      p.py += vt * p.gy * damp;
    }
  }

  // Beams snap only under sustained strain, never from a single violent frame
  // (an explosion's first kick would otherwise shred everything nearby).
  checkBreaks() {
    for (const l of this.links) {
      if (l.breakStrain === Infinity) continue;
      if (l.strain() > l.breakStrain) {
        l.strainFrames++;
        if (l.strainFrames >= 2) {
          l.dead = true;
          this.events.push({ type: 'snap', x: (l.a.x + l.b.x) / 2, y: (l.a.y + l.b.y) / 2, power: l.strain() });
        }
      } else {
        l.strainFrames = 0;
      }
    }
  }

  solveLinks() {
    for (const l of this.links) {
      const a = l.a, b = l.b;
      let dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d === 0) continue;
      // Ropes go slack instead of pushing apart.
      if (l.kind === 'rope' && d <= l.rest) continue;
      const diff = (d - l.rest) / d;
      const wSum = a.invMass + b.invMass;
      if (wSum === 0) continue;
      const k = l.stiffness * (l.kind === 'spring' ? 0.5 : 1);
      const fa = (a.invMass / wSum) * diff * k;
      const fb = (b.invMass / wSum) * diff * k;
      if (!a.pinned) { a.x += dx * fa; a.y += dy * fa; }
      if (!b.pinned) { b.x -= dx * fb; b.y -= dy * fb; }
    }
  }

  solveCollisions() {
    // Points against static segments (ground, cliffs, platforms).
    for (const p of this.points) {
      for (const s of this.segments) {
        const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
        const len2 = dx * dx + dy * dy || 1;
        const len = Math.sqrt(len2);
        let t = ((p.x - s.x1) * dx + (p.y - s.y1) * dy) / len2;
        t = clamp(t, 0, 1);
        const cx = s.x1 + dx * t, cy = s.y1 + dy * t;
        const min = Math.max(p.r, 1);
        const d = Math.hypot(p.x - cx, p.y - cy);
        // Push out along the direction from the side the point came from (its
        // previous position), so a fast point that crossed the segment is
        // pushed back out the side it entered, never through to the far side.
        let ox = p.px - cx, oy = p.py - cy;
        let od = Math.hypot(ox, oy);
        if (od < 0.0001) { ox = p.x - cx; oy = p.y - cy; od = Math.hypot(ox, oy); }
        if (d < min && od > 0.0001) {
          const push = (min - d) / od;
          if (!p.pinned) { p.x += ox * push; p.y += oy * push; }
          p.touching = true;
          p.gx = dx / len; p.gy = dy / len;
        } else if (d >= min) {
          // Swept check: the point crossed the segment's plane this substep
          // without ever being within radius of it — put it back on the side
          // it came from, a radius clear of the plane.
          const nx = -dy / len, ny = dx / len;
          const sPrev = (p.px - s.x1) * nx + (p.py - s.y1) * ny;
          const sNew = (p.x - s.x1) * nx + (p.y - s.y1) * ny;
          if (sPrev * sNew < 0 && Math.abs(sNew) < 14) {
            const target = sPrev >= 0 ? min : -min;
            const move = target - sNew;
            if (!p.pinned) { p.x += nx * move; p.y += ny * move; }
            p.touching = true;
            p.gx = dx / len; p.gy = dy / len;
          }
        } else if (od <= 0.0001) {
          if (!p.pinned) p.y -= min;
          p.touching = true;
          p.gx = dx / len; p.gy = dy / len;
        }
      }
    }
    // Circles (balls, wheels, bombs) roll and rest on beams, not just on joints:
    // collide every round point against every solid link as a thick segment.
    for (const p of this.points) {
      if (p.r <= 0) continue;
      for (const l of this.links) {
        if (l.kind !== 'beam' && l.kind !== 'edge') continue;
        if (l.a === p || l.b === p) continue; // a point never collides with its own links
        const dx = l.b.x - l.a.x, dy = l.b.y - l.a.y;
        const len2 = dx * dx + dy * dy || 1;
        let t = ((p.x - l.a.x) * dx + (p.y - l.a.y) * dy) / len2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const cx = l.a.x + dx * t, cy = l.a.y + dy * t;
        const ox = p.x - cx, oy = p.y - cy;
        const d = Math.hypot(ox, oy);
        const min = p.r + 4;
        if (d >= min || d < 0.0001) continue;
        const push = (min - d) / d;
        // Most of the push goes to the ball; a share presses the beam down.
        const wSum = p.invMass + l.a.invMass + l.b.invMass;
        if (wSum === 0) continue;
        const ballShare = 0.7;
        if (!p.pinned) { p.x += ox * push * ballShare; p.y += oy * push * ballShare; }
        const beamShare = (1 - ballShare) / 2;
        if (!l.a.pinned) { l.a.x -= ox * push * beamShare; l.a.y -= oy * push * beamShare; }
        if (!l.b.pinned) { l.b.x -= ox * push * beamShare; l.b.y -= oy * push * beamShare; }
        p.touching = true;
      }
    }
    // Circles against circles (points with a radius).
    const pts = this.points;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      if (a.r <= 0) continue;
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j];
        if (b.r <= 0) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (min - d) / d;
        const wSum = a.invMass + b.invMass;
        if (wSum === 0) continue;
        const fa = (a.invMass / wSum) * push;
        const fb = (b.invMass / wSum) * push;
        if (!a.pinned) { a.x -= dx * fa; a.y -= dy * fa; }
        if (!b.pinned) { b.x += dx * fb; b.y += dy * fb; }
        a.touching = b.touching = true;
        if (Math.abs(a.velocityX() - b.velocityX()) + Math.abs(a.velocityY() - b.velocityY()) > 6) {
          this.events.push({ type: 'thud', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: 0.5 });
        }
      }
    }
  }

  updateWheels(dt) {
    for (const w of this.wheels) {
      if (!w.motor) continue;
      const p = w.point;
      // A motor wheel grips when it touches the ground or hangs from a build.
      const grip = p.touching ? 1 : 0.35;
      // Acceleration in px/s^2, applied as a per-step velocity change (a*dt^2).
      const drive = w.throttle * 620 * grip * dt * dt;
      p.kick(drive, 0);
      w.angle += (w.throttle * dt * 3) % (Math.PI * 2);
    }
  }

  updateBombs(dt) {
    for (const b of this.bombs) {
      if (!b.live) continue;
      b.fuse -= dt;
      if (b.fuse <= 0) this.detonate(b);
    }
    this.bombs = this.bombs.filter((b) => b.live);
  }

  detonate(bomb) {
    bomb.live = false;
    const { x, y } = bomb.point;
    this.events.push({ type: 'boom', x, y, power: 1 });
    for (const p of this.points) {
      if (p === bomb.point || p.pinned) continue;
      const dx = p.x - x, dy = p.y - y;
      const d = Math.hypot(dx, dy);
      if (d < 190 && d > 1) {
        const force = (1 - d / 190) * 26;
        p.kick((dx / d) * force, (dy / d) * force - 6);
      }
    }
    for (const l of this.links) {
      const mx = (l.a.x + l.b.x) / 2, my = (l.a.y + l.b.y) / 2;
      if (Math.hypot(mx - x, my - y) < 150) l.dead = true;
    }
    this.removePoint(bomb.point);
  }

  drainEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }
}
