// main.js — Wreckyard's entry point: boot, game loop, camera, levels, shots.
// One job: own the Game object and the frame. Everything else lives in a module.

import { World } from './world.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { ToolController } from './tools.js';
import { Ui } from './ui.js';
import { LEVELS, FREE_PLAY, SHOT_SCENES, starsFor } from './levels.js';
import { WORLD } from './config.js';

const ALL_LEVELS = [...LEVELS, FREE_PLAY];

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.world = new World(1);
    this.renderer = new Renderer(canvas);
    this.sounds = new SoundBank();
    this.camera = { x: 900, y: 780, zoom: 0.72 };
    this.tools = new ToolController(this);
    this.ui = new Ui(this);
    this.paused = false;
    this.slowMo = false;
    this.spaceHeld = false;
    this.levelId = 'free';
    this.level = FREE_PLAY;
    this.won = false;
    this.shot = null;
    this.lastTime = 0;
    this.accumulator = 0;
  }

  start() {
    const params = new URLSearchParams(window.location.search);
    const shotName = params.get('shot');
    const seed = Number(params.get('seed') || 1);
    this.shotSteps = params.has('steps') ? Number(params.get('steps')) : 0; // debug: freeze a shot early
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.tools.attach(this.canvas);
    this.ui.build();
    this.populateLevelMenu();

    if (shotName && SHOT_SCENES[shotName]) {
      this.runShot(shotName, seed);
      return;
    }
    this.loadLevel('free');
    this.ui.setHint('Free Play — drag with the wood beam tool to build. Press 1-0 to switch tools.');
    requestAnimationFrame((t) => this.frame(t));
  }

  populateLevelMenu() {
    const sel = document.getElementById('level-select');
    for (const l of ALL_LEVELS) {
      const opt = document.createElement('option');
      opt.value = l.id;
      opt.textContent = l.name;
      sel.appendChild(opt);
    }
    sel.value = 'free';
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.resize(w, h);
  }

  loadLevel(id) {
    const level = ALL_LEVELS.find((l) => l.id === id) || FREE_PLAY;
    this.levelId = level.id;
    this.level = level;
    this.won = false;
    this.world = new World(1);
    level.setup(this.world);
    this.ui.refreshHud();
    this.ui.setHint(level.hint);
    this.ui.setPlayLabel(false);
    this.paused = false;
    const sel = document.getElementById('level-select');
    if (sel) sel.value = level.id;
    // Frame the level's action.
    this.camera = { x: 1050, y: 780, zoom: 0.66 };
    if (level.id === 'vehicle') this.camera = { x: 1200, y: 800, zoom: 0.55 };
    if (level.id === 'tower' || level.id === 'catapult') this.camera = { x: 1250, y: 780, zoom: 0.6 };
  }

  clearBuild() {
    this.loadLevel(this.levelId);
    this.sounds.click();
  }

  chaos() {
    const w = this.world;
    const rng = w.rng;
    for (let i = 0; i < 8; i++) {
      const x = 500 + rng() * 1800;
      w.spawnBall(x, 300 + rng() * 200);
    }
    for (let i = 0; i < 3; i++) {
      w.spawnBox(600 + rng() * 1600, 300 + rng() * 200);
    }
    w.spawnBomb(900 + rng() * 1200, WORLD.groundY - 60);
    this.sounds.boom();
    this.ui.setHint('Chaos! Eight balls, three crates, one live bomb.');
    this.ui.refreshHud();
  }

  togglePause() {
    this.paused = !this.paused;
    this.ui.setPlayLabel(this.paused);
    this.sounds.click();
  }

  toggleSlowMo() {
    this.slowMo = !this.slowMo;
    this.world.engine.timeScale = this.slowMo ? 0.35 : 1;
    this.ui.setSlowMoLabel(this.slowMo);
    this.sounds.click();
  }

  // Deterministic screenshot mode: build the staged scene, run a fixed number
  // of physics steps with the level's own hooks, then freeze on one frame.
  runShot(name, seed) {
    const scene = SHOT_SCENES[name];
    this.shot = name;
    this.world = new World(seed);
    this.level = FREE_PLAY;
    this.levelId = 'free';
    scene.setup(this.world);
    const dt = 1 / 60;
    const totalSteps = this.shotSteps > 0 ? this.shotSteps : scene.steps;
    for (let i = 0; i < totalSteps; i++) {
      if (scene.midStep) scene.midStep(this.world, i);
      this.world.step(dt);
    }
    this.camera = { ...scene.camera };
    this.paused = true;
    this.ui.refreshHud();
    if (scene.banner) this.ui.showBanner(scene.banner, 'Wreckyard — a physics sandbox', 60000);
    document.getElementById('hud-level').textContent = `Wreckyard · ${name} scene`;
    document.getElementById('hud-goal').textContent = 'Build · Break · Rebuild';
    document.getElementById('hud-par').textContent = 'Par: —';
    this.renderer.draw(this.world, this.camera, this.ui);
    document.title = `Wreckyard — ${name}`;
  }

  frame(t) {
    requestAnimationFrame((nt) => this.frame(nt));
    const dt = Math.min(0.05, (t - this.lastTime) / 1000 || 0.016);
    this.lastTime = t;
    if (!this.paused) {
      this.accumulator += dt;
      const step = 1 / 60;
      let n = 0;
      while (this.accumulator >= step && n < 4) {
        this.world.step(step);
        this.accumulator -= step;
        n++;
      }
      this.checkWin();
      this.playEventSounds();
    }
    this.ui.tickBanner();
    this.renderer.draw(this.world, this.camera, this.ui);
    this.renderer.drawGhost(this.renderer.ctx, this.camera, this.tools.ghost);
  }

  playEventSounds() {
    const evs = this.world.lastEvents;
    this.world.lastEvents = [];
    for (const e of evs) {
      if (e.type === 'snap') this.sounds.snap();
      if (e.type === 'boom') this.sounds.boom();
      if (e.type === 'thud') this.sounds.thud(e.power);
    }
  }

  checkWin() {
    if (this.won || this.levelId === 'free') return;
    const result = this.level.check(this.world);
    if (result.won) {
      this.won = true;
      const stars = starsFor(this.level, this.world);
      this.sounds.win();
      this.ui.showWin(stars, result.message);
    }
  }
}

const canvas = document.getElementById('game-canvas');
const game = new Game(canvas);
window.__wreckyard = game;
game.start();
