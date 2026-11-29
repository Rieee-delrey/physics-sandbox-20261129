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
    steps: 175,
    camera: { x: 1120, y: 900, zoom: 0.8 },
    setup(world) {
      chasmGround(world, 900, 1350);
      world.flags.push({ x: 1520, y: WORLD.groundY, label: 'FLAG' });
      // A long wooden bridge, triangulated, already sagging under the ball.
      // Deck joints land exactly on both cliff edges so the truss is anchored.
      // The deck sits a hair below the cliff tops so the ball rolls on smoothly.
      const deckY = WORLD.groundY + 4;
      const joints = [880, 970, 1060, 1150, 1240, 1350];
      for (let i = 0; i < joints.length - 1; i++) {
        world.buildBeam(joints[i], deckY, joints[i + 1], deckY, 'wood');
        const ax = (joints[i] + joints[i + 1]) / 2;
        world.buildBeam(joints[i], deckY, ax, deckY - 55, 'wood');
        world.buildBeam(joints[i + 1], deckY, ax, deckY - 55, 'wood');
      }
      world.spawnBox(560, WORLD.groundY - 30);
      world.spawnWheel(1250, deckY - 60, false);
      // Pin the two end joints to the cliffs: a staged bridge is a pinned
      // truss, so the sag and the cut read instead of the whole span sliding.
      for (const p of world.engine.points) {
        if (Math.abs(p.y - deckY) < 3 && (Math.abs(p.x - 880) < 3 || Math.abs(p.x - 1350) < 3)) {
          p.pinned = true;
        }
      }
      // The ball starts on the deck, mid-span, rolling toward the flag.
      const ball = world.spawnBall(1080, WORLD.groundY - 50);
      ball.kick(2.5, 0);
    },
    midStep(world, i) {
      // Mid-collapse: cut the middle deck beam and one of its diagonals late,
      // so the span sags under the ball when the frame freezes.
      if (i === 150) {
        const links = world.engine.links.filter((l) => l.kind === 'beam' && l.material === 'wood');
        const mid = links.filter((l) => Math.abs((l.a.x + l.b.x) / 2 - 1125) < 50);
        for (const l of mid.slice(0, 2)) world.engine.removeLink(l);
      }
    },
  },
  flight: {
    steps: 32,
    camera: { x: 1080, y: 860, zoom: 0.7 },
    setup(world) {
      // A ramp, a gap, and a little motor car caught mid-flight over the gap.
      world.rollingGround([
        [-400, WORLD.groundY], [900, WORLD.groundY],
        [900, WORLD.groundY + 260], [1250, WORLD.groundY + 260],
        [1250, WORLD.groundY], [WORLD.width + 400, WORLD.groundY],
      ]);
      // Launch ramp on the left cliff edge, for looks and for the story.
      world.buildBeam(820, WORLD.groundY, 900, WORLD.groundY - 130, 'steel');
      world.buildBeam(760, WORLD.groundY, 900, WORLD.groundY - 130, 'wood');
      // The car, staged mid-air over the gap with forward and upward speed.
      const w1 = world.spawnWheel(1020, 880, true);
      const w2 = world.spawnWheel(1110, 880, true);
      world.spawnPoint(1020, 800, 4, 1);
      world.spawnPoint(1110, 800, 4, 1);
      world.buildBeam(1020, 880, 1020, 800, 'wood');
      world.buildBeam(1110, 880, 1110, 800, 'wood');
      world.buildBeam(1020, 800, 1110, 800, 'wood');
      world.buildBeam(1020, 880, 1110, 800, 'wood');
      world.buildBeam(1110, 880, 1020, 800, 'wood');
      for (const p of world.engine.points) {
        if (p.x >= 1000 && p.x <= 1130 && p.y >= 780 && p.y <= 920) p.kick(5, -2.5);
      }
      w1.throttle = 1; w2.throttle = 1;
      world.flags.push({ x: 1420, y: WORLD.groundY, label: 'LAND HERE' });
      world.spawnBall(1500, WORLD.groundY - 40);
    },
    midStep() {},
  },
  blast: {
    steps: 110,
    camera: { x: 1500, y: 800, zoom: 0.62 },
    setup(world) {
      world.flatGround();
      for (let row = 0; row < 4; row++) {
        const y = WORLD.groundY - 26 - row * 48;
        world.spawnBox(1500, y);
        world.spawnBox(1550, y);
      }
      world.buildBeam(1480, WORLD.groundY - 60, 1620, WORLD.groundY - 200, 'wood');
      world.buildBeam(1620, WORLD.groundY - 60, 1480, WORLD.groundY - 200, 'wood');
      world.spawnBox(1525, WORLD.groundY - 220);
      world.spawnBomb(1525, WORLD.groundY - 30);
      world.spawnBall(1150, WORLD.groundY - 40);
    },
    midStep(world, i) {
      // Blow it late: 30 steps later the crates are still flying, mid-blast.
      if (i === 80) {
        const bomb = world.engine.bombs[0];
        if (bomb) world.engine.detonate(bomb);
      }
    },
  },
  win: {
    steps: 150,
    camera: { x: 1250, y: 760, zoom: 0.6 },
    banner: 'LEVEL COMPLETE ★★★',
    setup(world) {
      world.flatGround();
      world.stars.push({ x: 1250, y: 470, taken: false });
      // A tall triangulated tower, ball resting on the top beam by the star.
      const baseX = 1180;
      for (let level = 0; level < 6; level++) {
        const y0 = WORLD.groundY - level * 95;
        const y1 = y0 - 95;
        const w = 130 - level * 12;
        world.buildBeam(baseX, y0, baseX + w, y0, level < 2 ? 'steel' : 'wood');
        world.buildBeam(baseX, y1, baseX + w, y1, 'wood');
        world.buildBeam(baseX, y0, baseX + w, y1, 'wood');
        world.buildBeam(baseX + w, y0, baseX, y1, 'wood');
        world.buildBeam(baseX, y0, baseX, y1, 'wood');
        world.buildBeam(baseX + w, y0, baseX + w, y1, 'wood');
      }
      world.spawnBall(1215, WORLD.groundY - 6 * 95 - 55);
      world.spawnBox(900, WORLD.groundY - 30);
      world.spawnBox(1560, WORLD.groundY - 30);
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
