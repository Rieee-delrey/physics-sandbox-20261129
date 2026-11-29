// levels.js — Wreckyard's challenges: 5 levels, free play, and the shot scenes.
// One job: define what "winning" means and build each level's starting world.
// Every setup only calls World verbs, so a level is data plus a win check.

import { WORLD } from './config.js';

function chasmGround(world, x1, x2) {
  // Flat ground with a gap cut out between x1 and x2.
  world.rollingGround([
    [-400, WORLD.groundY], [x1, WORLD.groundY],
    [x1, WORLD.groundY + 220], [x2, WORLD.groundY + 220],
    [x2, WORLD.groundY], [WORLD.width + 400, WORLD.groundY],
  ]);
}

function hillsGround(world) {
  world.rollingGround([
    [-400, WORLD.groundY], [500, WORLD.groundY],
    [800, WORLD.groundY - 70], [1100, WORLD.groundY - 20],
    [1400, WORLD.groundY - 110], [1750, WORLD.groundY - 30],
    [2050, WORLD.groundY - 130], [2400, WORLD.groundY - 40],
    [2700, WORLD.groundY - 90], [3050, WORLD.groundY],
    [WORLD.width + 400, WORLD.groundY],
  ]);
}

export const LEVELS = [
  {
    id: 'bridge',
    name: '1 · Bridge the Gap',
    goal: 'Build a bridge over the chasm and roll the ball to the flag.',
    par: 14,
    hint: 'Wood beams snap under strain — triangulate, and keep spans short.',
    setup(world) {
      chasmGround(world, 900, 1350);
      world.spawnBall(700, WORLD.groundY - 40);
      world.flags.push({ x: 1520, y: WORLD.groundY, label: 'FLAG' });
      world.spawnBox(560, WORLD.groundY - 30);
      world.spawnBox(620, WORLD.groundY - 30);
    },
    check(world) {
      const ball = world.engine.points.find((p) => p.isBall);
      if (ball && ball.x > 1420 && ball.y < WORLD.groundY + 40) {
        return { won: true, message: 'The ball crossed the chasm!' };
      }
      return { won: false };
    },
  },
  {
    id: 'tower',
    name: '2 · Tower to the Star',
    goal: 'Build a tower tall enough to touch the star.',
    par: 22,
    hint: 'Wide base, narrow top. Steel holds the bottom, wood the top.',
    setup(world) {
      world.flatGround();
      world.spawnBall(700, WORLD.groundY - 40);
      world.stars.push({ x: 1250, y: 470, taken: false });
      world.spawnBox(900, WORLD.groundY - 30);
      world.spawnBox(960, WORLD.groundY - 30);
      world.spawnBox(930, WORLD.groundY - 80);
    },
    check(world) {
      const star = world.stars[0];
      if (!star) return { won: false };
      for (const p of world.engine.points) {
        if (Math.hypot(p.x - star.x, p.y - star.y) < 70) {
          star.taken = true;
          return { won: true, message: 'Star touched!' };
        }
      }
      return { won: false };
    },
  },
  {
    id: 'demolition',
    name: '3 · Demolition Yard',
    goal: 'Knock the tower flat. You have 3 bombs — place them well.',
    par: 3,
    hint: 'Bombs break beams nearby. Aim at the base, not the top.',
    setup(world) {
      world.flatGround();
      // A rickety crate tower with beam braces.
      for (let row = 0; row < 4; row++) {
        const y = WORLD.groundY - 26 - row * 48;
        world.spawnBox(1500, y);
        world.spawnBox(1550, y);
      }
      world.buildBeam(1480, WORLD.groundY - 60, 1620, WORLD.groundY - 200, 'wood');
      world.buildBeam(1620, WORLD.groundY - 60, 1480, WORLD.groundY - 200, 'wood');
      world.spawnBox(1525, WORLD.groundY - 220);
      world.spawnBomb(1200, WORLD.groundY - 20);
      world.flags.push({ x: 1525, y: WORLD.groundY - 260, label: 'KNOCK IT DOWN' });
    },
    check(world) {
      let top = Infinity;
      for (const p of world.engine.points) {
        if (p.x > 1400 && p.x < 1700) top = Math.min(top, p.y);
      }
      if (top > WORLD.groundY - 130) {
        return { won: true, message: 'The tower is rubble!' };
      }
      return { won: false };
    },
  },
  {
    id: 'catapult',
    name: '4 · Catapult Range',
    goal: 'Launch the ball into the target ring.',
    par: 12,
    hint: 'A long beam, a pivot, and a bomb behind it beats a tall tower.',
    setup(world) {
      world.flatGround();
      world.spawnBall(620, WORLD.groundY - 40);
      world.targets.push({ x: 2050, y: WORLD.groundY - 160, r: 78, label: 'TARGET' });
      world.spawnBox(520, WORLD.groundY - 30);
      world.spawnBox(580, WORLD.groundY - 30);
      world.spawnBox(550, WORLD.groundY - 80);
      world.flags.push({ x: 2050, y: WORLD.groundY - 280, label: 'HIT THE RING' });
    },
    check(world) {
      const t = world.targets[0];
      const ball = world.engine.points.find((p) => p.isBall);
      if (ball && t && Math.hypot(ball.x - t.x, ball.y - t.y) < t.r) {
        return { won: true, message: 'Bullseye!' };
      }
      return { won: false };
    },
  },
  {
    id: 'vehicle',
    name: '5 · Rough Road Rally',
    goal: 'Build a car with motor wheels and drive it past the flag.',
    par: 16,
    hint: 'Two motor wheels, a stiff chassis, low centre of mass.',
    setup(world) {
      hillsGround(world);
      world.spawnBox(420, WORLD.groundY - 30);
      world.spawnBox(480, WORLD.groundY - 30);
      world.flags.push({ x: 3100, y: WORLD.groundY, label: 'FINISH' });
      world.finishX = 3050;
    },
    check(world) {
      for (const p of world.engine.points) {
        if (p.x > 3050) return { won: true, message: 'Finished the rally!' };
      }
      return { won: false };
    },
  },
];

export const FREE_PLAY = {
  id: 'free',
  name: 'Free Play',
  goal: 'No goal. Build anything, then break it. Chaos button included.',
  par: 999,
  hint: 'Drag to build beams. Scroll to zoom, Space+drag to pan.',
  setup(world) {
    world.flatGround();
    world.spawnBall(700, WORLD.groundY - 40);
    world.spawnBox(900, WORLD.groundY - 30);
    world.spawnBox(960, WORLD.groundY - 30);
    world.spawnWheel(1150, WORLD.groundY - 30, false);
  },
  check() { return { won: false }; },
};

export function starsFor(level, world) {
  if (world.partsUsed <= level.par) return 3;
  if (world.partsUsed <= Math.ceil(level.par * 1.5)) return 2;
  return 1;
}

// ---- deterministic screenshot scenes ---------------------------------------
// Each scene builds a staged world, runs a fixed number of physics steps, and
// freezes at a dramatic moment. Same seed, same steps, same picture.

export const SHOT_SCENES = {
  bridge: {
    steps: 165,
    // Tight on the bridge: it spans the play area between the two panels.
    camera: { x: 1211, y: 860, zoom: 0.9 },
    setup(world) {
      chasmGround(world, 700, 1600);
      world.flags.push({ x: 1680, y: WORLD.groundY, label: 'FLAG' });
      // A long deep-truss bridge (9 spans, apex 200 above the deck), already
      // carrying a wheel car, two balls and a crate when the middle gives way.
      const deckY = WORLD.groundY + 4;
      const joints = [700, 800, 900, 1000, 1100, 1200, 1300, 1400, 1500, 1600];
      for (let i = 0; i < joints.length - 1; i++) {
        // The middle span is built broken: no deck beam, one diagonal short,
        // so the bridge reads as breaking with the car tilted into the gap.
        // (A mid-run cut unzipped the whole truss in testing; a staged gap
        // freezes at the dramatic moment instead of falling to rubble.)
        if (joints[i] !== 1100) world.buildBeam(joints[i], deckY, joints[i + 1], deckY, 'wood');
        const ax = (joints[i] + joints[i + 1]) / 2;
        world.buildBeam(joints[i], deckY, ax, deckY - 200, 'wood');
        if (joints[i] !== 1100) world.buildBeam(joints[i + 1], deckY, ax, deckY - 200, 'wood');
        world.buildBeam(ax, deckY - 200, ax, deckY, 'wood');
      }
      // A wrecking-ball crane on the left cliff: mast, jib truss, ball on a rope.
      const mastX = [700, 745];
      for (let y = WORLD.groundY; y > 720; y -= 90) {
        world.buildBeam(mastX[0], y, mastX[0], y - 90, 'steel');
        world.buildBeam(mastX[1], y, mastX[1], y - 90, 'steel');
        world.buildBeam(mastX[0], y, mastX[1], y, 'steel');
        world.buildBeam(mastX[0], y, mastX[1], y - 90, 'steel');
      }
      world.buildBeam(mastX[0], 720, mastX[1], 720, 'steel');
      for (let x = 700; x < 1000; x += 100) {
        world.buildBeam(x, 720, x + 100, 720, 'steel');
        world.buildBeam(x, 790, x + 100, 790, 'steel');
        world.buildBeam(x, 720, x, 790, 'steel');
        world.buildBeam(x, 720, x + 100, 790, 'steel');
      }
      for (const p of world.engine.points) {
        const atFoot = Math.abs(p.y - WORLD.groundY) < 5 && (Math.abs(p.x - 700) < 3 || Math.abs(p.x - 745) < 3);
        const atMastTop = Math.abs(p.y - 720) < 3 && (Math.abs(p.x - 700) < 3 || Math.abs(p.x - 745) < 3);
        const atJibRoot = Math.abs(p.y - 720) < 3 && Math.abs(p.x - 700) < 3;
        if (atFoot || atMastTop || atJibRoot) p.pinned = true;
      }
      const wreckBall = world.spawnBall(900, 960);
      world.buildRope(900, 790, 900, 960);
      wreckBall.kick(2, 0);
      // A single wheel staged on the solid right half of the deck; a whole
      // car on the broken span fell into the gap in testing.
      world.spawnWheel(1330, deckY - 26, false);
      world.spawnBox(1400, WORLD.groundY - 40);
      // Pin the two end joints to the cliffs: a staged bridge is a pinned
      // truss, so the sag and the cut read instead of the whole span sliding.
      for (const p of world.engine.points) {
        if (Math.abs(p.y - deckY) < 3 && (Math.abs(p.x - 700) < 3 || Math.abs(p.x - 1600) < 3)) {
          p.pinned = true;
        }
      }
      // Two balls flung across the span as it breaks.
      const ball1 = world.spawnBall(1000, WORLD.groundY - 80);
      ball1.kick(4, -3.5);
      const ball2 = world.spawnBall(1450, WORLD.groundY - 90);
      ball2.kick(-3.5, -3);
    },
    midStep() {
      // No mid-run cut: the break is staged in the setup (see above).
    },
  },
  flight: {
    steps: 32,
    // Tight on the car: it fills a quarter of the frame, rope ball swinging.
    camera: { x: 1119, y: 880, zoom: 1.4 },
    setup(world) {
      // A ramp, a gap, and a big motor car caught mid-flight over the gap.
      world.rollingGround([
        [-400, WORLD.groundY], [900, WORLD.groundY],
        [900, WORLD.groundY + 260], [1400, WORLD.groundY + 260],
        [1400, WORLD.groundY], [WORLD.width + 400, WORLD.groundY],
      ]);
      // Launch ramp on the left cliff edge, for looks and for the story.
      world.buildBeam(800, WORLD.groundY, 900, WORLD.groundY - 130, 'steel');
      world.buildBeam(760, WORLD.groundY, 900, WORLD.groundY - 130, 'wood');
      // The car, staged mid-air over the gap with forward and upward speed:
      // two motor wheels, a tall chassis, a crate on top, a ball on a rope.
      const w1 = world.spawnWheel(1000, 900, true);
      const w2 = world.spawnWheel(1180, 900, true);
      world.spawnPoint(1000, 740, 4, 1);
      world.spawnPoint(1180, 740, 4, 1);
      world.buildBeam(1000, 900, 1000, 740, 'wood');
      world.buildBeam(1180, 900, 1180, 740, 'wood');
      world.buildBeam(1000, 740, 1180, 740, 'wood');
      world.buildBeam(1000, 900, 1180, 740, 'wood');
      world.buildBeam(1180, 900, 1000, 740, 'wood');
      world.spawnBox(1090, 700);
      const hangBall = world.spawnBall(1000, 950);
      world.buildRope(1000, 740, 1000, 950);
      void hangBall;
      for (const p of world.engine.points) {
        if (p.x >= 990 && p.x <= 1190 && p.y >= 730 && p.y <= 960) p.kick(5, -2.5);
      }
      w1.throttle = 1; w2.throttle = 1;
      world.flags.push({ x: 1420, y: WORLD.groundY, label: 'LAND HERE' });
      world.spawnBall(1380, WORLD.groundY - 40);
    },
    midStep(world, i) {
      // Dust kicked off the wheels, so the flight reads as motion.
      if (i > 8 && i % 3 === 0) {
        for (const w of world.engine.wheels) {
          world.burst(w.point.x, w.point.y, 2, '#c9b896', 'dust');
        }
      }
    },
  },
  blast: {
    steps: 115,
    // Tight on the tower: crates, ring and fire fill the frame.
    camera: { x: 1540, y: 900, zoom: 1.4 },
    setup(world) {
      world.flatGround();
      // A wide crate tower, three across and five high, with beam braces.
      for (let row = 0; row < 5; row++) {
        const y = WORLD.groundY - 26 - row * 48;
        world.spawnBox(1470, y);
        world.spawnBox(1520, y);
        world.spawnBox(1570, y);
      }
      world.buildBeam(1450, WORLD.groundY - 60, 1590, WORLD.groundY - 200, 'wood');
      world.buildBeam(1590, WORLD.groundY - 60, 1450, WORLD.groundY - 200, 'wood');
      world.spawnBox(1520, WORLD.groundY - 266);
      // Two bombs at the base, blown a few steps apart for a double blast.
      world.spawnBomb(1500, WORLD.groundY - 30);
      world.spawnBomb(1560, WORLD.groundY - 30);
      world.spawnBox(1300, WORLD.groundY - 30);
      world.spawnBox(1750, WORLD.groundY - 30);
      world.spawnBall(1250, WORLD.groundY - 40);
      world.spawnWheel(1780, WORLD.groundY - 30, false);
    },
    midStep(world, i) {
      // Blow it late: 20 steps later the crates are still flying, the ring is
      // wide open and the fire has not faded yet.
      if (i === 95 || i === 100) {
        const bomb = world.engine.bombs.find((b) => b.live);
        if (bomb) world.engine.detonate(bomb);
      }
    },
  },
  win: {
    steps: 150,
    // Tight on a wide tower: it fills the middle third of the frame.
    camera: { x: 1300, y: 800, zoom: 1.15 },
    banner: 'LEVEL COMPLETE ★★★',
    setup(world) {
      world.flatGround();
      world.stars.push({ x: 1300, y: 700, taken: false });
      // A wide triangulated tower, ball resting on the top beam by the star.
      const baseX = 1150;
      for (let level = 0; level < 5; level++) {
        const y0 = WORLD.groundY - level * 85;
        const y1 = y0 - 85;
        const w = 300 - level * 16;
        world.buildBeam(baseX, y0, baseX + w, y0, level < 2 ? 'steel' : 'wood');
        world.buildBeam(baseX, y1, baseX + w, y1, 'wood');
        world.buildBeam(baseX, y0, baseX + w, y1, 'wood');
        world.buildBeam(baseX + w, y0, baseX, y1, 'wood');
        world.buildBeam(baseX, y0, baseX, y1, 'wood');
        world.buildBeam(baseX + w, y0, baseX + w, y1, 'wood');
      }
      world.spawnBall(1300, WORLD.groundY - 5 * 85 - 55);
      world.spawnBox(900, WORLD.groundY - 30);
      world.spawnBox(1600, WORLD.groundY - 30);
      world.spawnWheel(1000, WORLD.groundY - 30, false);
    },
    midStep(world) {
      const star = world.stars[0];
      if (star) {
        for (const p of world.engine.points) {
          if (Math.hypot(p.x - star.x, p.y - star.y) < 80) star.taken = true;
        }
      }
    },
  },
};
