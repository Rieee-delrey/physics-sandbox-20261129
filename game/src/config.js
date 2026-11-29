// config.js — Wreckyard constants: palette, materials, tuning, seeded RNG.
// One job: every number and colour the rest of the game shares lives here.

export const WORLD = {
  width: 3600,
  height: 1400,
  groundY: 1080,
  gravity: 980,
  airDrag: 0.999,
  substeps: 2,
  iterations: 5,
  grid: 20,
  snapRadius: 28,
};

export const PALETTE = {
  skyTop: '#8fa3a8',
  skyMid: '#b7c2b4',
  skyLow: '#d8cdb4',
  hillFar: '#7d8a72',
  hillNear: '#5f7057',
  ground: '#6b5a44',
  groundTop: '#7d8a5a',
  cloud: '#e8e4d8',
  wood: '#a97e4f',
  woodDark: '#7d5a33',
  woodLight: '#c49a68',
  steel: '#7e8b94',
  steelDark: '#57616a',
  steelLight: '#a7b4bc',
  rope: '#9a7f52',
  ball: '#a85548',
  ballDark: '#7e3d33',
  crate: '#b08d55',
  crateDark: '#8a6c3c',
  wheel: '#3a3a3c',
  wheelHub: '#9aa0a3',
  bomb: '#2e2e30',
  fuse: '#d8b25a',
  star: '#e8c85a',
  flag: '#b0492f',
  uiPanel: '#2f3330',
  uiPanelSoft: '#3d423d',
  uiText: '#e8e2d2',
  uiMuted: '#a8a894',
  uiAccent: '#d8a24a',
};

// How each build material behaves: strength is the strain that snaps a link,
// density scales a point's mass, cost is the parts budget it eats.
export const MATERIALS = {
  wood: { name: 'Wood beam', strength: 0.22, density: 1.0, colour: PALETTE.wood },
  steel: { name: 'Steel beam', strength: 0.10, density: 1.8, colour: PALETTE.steel },
  rope: { name: 'Rope', strength: 0.45, density: 0.4, colour: PALETTE.rope },
};

export const PART_COST = { beam: 1, rope: 1, wheel: 3, ball: 2, box: 2, bomb: 4 };
export const BOMB = { radius: 190, power: 26000, fuse: 1.6, breakRadius: 150 };
export const WHEEL = { radius: 26, drive: 620, grip: 0.92 };
export const BALL = { radius: 18 };
export const BOX = { size: 44 };

// Deterministic RNG (mulberry32) so ?shot= scenes replay identically.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function dist(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}
