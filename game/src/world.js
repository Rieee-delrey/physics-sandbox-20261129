// world.js — Wreckyard's world: terrain, bodies, particles, build helpers.
// One job: hold everything the engine simulates and give the tools clean verbs
// (spawnBall, buildBeam, buildBox, blowUp) so no other file touches raw points.

import { Engine, Point, Link } from './physics.js';
import { WORLD, MATERIALS, PART_COST, BOMB, WHEEL, BALL, BOX, makeRng } from './config.js';

export class Particle {
  constructor(x, y, vx, vy, life, size, colour, kind = 'dust') {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.life = life; this.maxLife = life; this.size = size; this.colour = colour; this.kind = kind;
  }
  step(dt) {
    if (this.kind === 'ring') {
      // A blast ring only grows and fades; gravity would drag it down.
      this.size += 450 * dt;
      this.life -= dt;
      return;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 500 * dt;
    this.life -= dt;
  }
}

export class World {
  constructor(seed = 1) {
    this.engine = new Engine();
    this.rng = makeRng(seed);
    this.particles = [];
    this.shake = 0;
    this.lastEvents = []; // engine events from the latest step, for sounds
    this.partsUsed = 0;
    this.bombsUsed = 0;
    this.flags = []; // {x, y, label}
    this.stars = []; // {x, y, taken}
    this.targets = []; // {x, y, r, label}
    this.finishX = null;
    this.ground = []; // terrain segments, kept for drawing
    this.flatGround();
  }

  flatGround() {
    this.engine.segments.length = 0;
    this.ground.length = 0;
    this.addGround(-400, WORLD.groundY, WORLD.width + 400, WORLD.groundY);
  }

  addGround(x1, y1, x2, y2) {
    this.engine.addSegment(x1, y1, x2, y2);
    this.ground.push({ x1, y1, x2, y2 });
  }

  // Rolling hills for looks and for the vehicle level's rough terrain.
  rollingGround(points) {
    this.engine.segments.length = 0;
    this.ground.length = 0;
    for (let i = 0; i < points.length - 1; i++) {
      this.addGround(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]);
    }
  }

  groundHeightAt(x) {
    let best = WORLD.groundY;
    for (const s of this.ground) {
      if (x >= Math.min(s.x1, s.x2) && x <= Math.max(s.x1, s.x2) && Math.abs(s.y2 - s.y1) < 2) {
        best = Math.min(best, s.y1);
      }
    }
    return best;
  }

  nearestPoint(x, y, radius) {
    let best = null, bestD = radius;
    for (const p of this.engine.points) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { best = p; bestD = d; }
    }
    return best;
  }

  nearestLink(x, y, radius) {
    let best = null, bestD = radius;
    for (const l of this.engine.links) {
      const mx = (l.a.x + l.b.x) / 2, my = (l.a.y + l.b.y) / 2;
      const d = Math.hypot(mx - x, my - y);
      if (d < bestD) { best = l; bestD = d; }
    }
    return best;
  }

  spawnPoint(x, y, radius = 0, density = 1) {
    const p = new Point(x, y, radius, 1 / density);
    this.engine.addPoint(p);
    return p;
  }

  buildBeam(x1, y1, x2, y2, material = 'wood') {
    let a = this.nearestPoint(x1, y1, 28);
    let b = this.nearestPoint(x2, y2, 28);
    if (!a) a = this.spawnPoint(x1, y1, 4, MATERIALS[material].density);
    if (!b) b = this.spawnPoint(x2, y2, 4, MATERIALS[material].density);
    if (a === b) return null;
    for (const l of this.engine.links) {
      if ((l.a === a && l.b === b) || (l.a === b && l.b === a)) return null;
    }
    const link = new Link(a, b, 'beam', material);
    this.engine.addLink(link);
    this.partsUsed += PART_COST.beam;
    return link;
  }

  buildRope(x1, y1, x2, y2) {
    let a = this.nearestPoint(x1, y1, 28);
    let b = this.nearestPoint(x2, y2, 28);
    if (!a) a = this.spawnPoint(x1, y1, 3, 0.4);
    if (!b) b = this.spawnPoint(x2, y2, 3, 0.4);
    if (a === b) return null;
    const link = new Link(a, b, 'rope', 'rope');
    this.engine.addLink(link);
    this.partsUsed += PART_COST.rope;
    return link;
  }

  spawnBall(x, y) {
    const p = this.spawnPoint(x, y, BALL.radius, 1.2);
    p.isBall = true;
    this.partsUsed += PART_COST.ball;
    return p;
  }

  spawnBox(x, y, angle = 0) {
    const s = BOX.size / 2;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const corners = [[-s, -s], [s, -s], [s, s], [-s, s]].map(([cx, cy]) => {
      const px = x + cx * cos - cy * sin, py = y + cx * sin + cy * cos;
      const p = this.spawnPoint(px, py, 5, 1.4);
      p.isBoxCorner = true;
      return p;
    });
    const box = { corners, angle };
    const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
    for (const [i, j] of edges) {
      this.engine.addLink(new Link(corners[i], corners[j], 'edge', 'wood'));
    }
    this.partsUsed += PART_COST.box;
    return box;
  }

  spawnWheel(x, y, motor = true) {
    const p = this.spawnPoint(x, y, WHEEL.radius, 1.6);
    p.isWheel = true;
    const wheel = { point: p, radius: WHEEL.radius, motor, throttle: motor ? 1 : 0, angle: 0 };
    this.engine.wheels.push(wheel);
    this.partsUsed += PART_COST.wheel;
    return wheel;
  }

  spawnBomb(x, y) {
    const p = this.spawnPoint(x, y, 14, 1);
    p.isBomb = true;
    const bomb = { point: p, fuse: BOMB.fuse, live: true };
    this.engine.bombs.push(bomb);
    this.bombsUsed += 1;
    this.partsUsed += PART_COST.bomb;
    return bomb;
  }

  eraseAt(x, y) {
    const p = this.nearestPoint(x, y, 30);
    if (p) { this.engine.removePoint(p); this.burst(x, y, 6, '#8a8074', 'dust'); return true; }
    const l = this.nearestLink(x, y, 22);
    if (l) { this.engine.removeLink(l); this.burst(x, y, 6, '#8a8074', 'dust'); return true; }
    return false;
  }

  burst(x, y, n, colour, kind = 'dust') {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * Math.PI * 2;
      const sp = 40 + this.rng() * 160;
      this.particles.push(new Particle(
        x, y, Math.cos(a) * sp, Math.sin(a) * sp - 60,
        0.4 + this.rng() * 0.6, 2 + this.rng() * 4, colour, kind,
      ));
    }
  }

  explodeVisual(x, y) {
    this.burst(x, y, 40, '#e8a34a', 'fire');
    this.burst(x, y, 26, '#5a5148', 'smoke');
    this.burst(x, y, 16, '#c9b896', 'dust');
    // An expanding blast ring, so the explosion reads as force, not just smoke.
    this.particles.push(new Particle(x, y, 0, 0, 0.9, 14, '#e8a34a', 'ring'));
    this.shake = Math.max(this.shake, 14);
  }

  step(dt) {
    this.engine.step(dt);
    const evs = this.engine.drainEvents();
    this.lastEvents = evs;
    for (const e of evs) {
      if (e.type === 'snap') this.burst(e.x, e.y, 8, '#a97e4f', 'splinter');
      if (e.type === 'boom') this.explodeVisual(e.x, e.y);
      if (e.type === 'thud' && e.power > 0.4) this.burst(e.x, e.y, 3, '#9a8f7c', 'dust');
    }
    for (const pt of this.particles) pt.step(dt);
    this.particles = this.particles.filter((pt) => pt.life > 0);
    if (this.shake > 0.2) this.shake *= 0.88; else this.shake = 0;
  }

  clearDynamic() {
    this.engine.points.length = 0;
    this.engine.links.length = 0;
    this.engine.wheels.length = 0;
    this.engine.bombs.length = 0;
    this.particles.length = 0;
    this.flags.length = 0;
    this.stars.length = 0;
    this.targets.length = 0;
    this.finishX = null;
    this.partsUsed = 0;
    this.bombsUsed = 0;
  }

  bodyCount() {
    return this.engine.points.length;
  }
}
