// ui.js — Wreckyard's HUD: toolbar buttons, level menu, banners, sliders.
// One job: keep the DOM in sync with the game state. No physics, no drawing.

import { TOOLS } from './tools.js';

export class Ui {
  constructor(game) {
    this.game = game;
    this.banner = null;
    this.subbanner = null;
    this.bannerUntil = 0;
  }

  build() {
    const bar = document.getElementById('toolbar');
    for (const t of TOOLS) {
      const b = document.createElement('button');
      b.className = 'tool';
      b.id = `tool-${t.id}`;
      b.title = `${t.label}  [${t.key}]`;
      b.innerHTML = `<span class="tool-icon">${t.icon}</span><span class="tool-label">${t.label}</span><span class="tool-key">${t.key}</span>`;
      b.addEventListener('click', () => this.game.tools.setTool(t.id));
      bar.appendChild(b);
    }
    this.setActiveTool(this.game.tools.tool);

    document.getElementById('btn-play').addEventListener('click', () => this.game.togglePause());
    document.getElementById('btn-slowmo').addEventListener('click', () => this.game.toggleSlowMo());
    document.getElementById('btn-reset').addEventListener('click', () => this.game.loadLevel(this.game.levelId));
    document.getElementById('btn-clear').addEventListener('click', () => this.game.clearBuild());
    document.getElementById('btn-chaos').addEventListener('click', () => this.game.chaos());
    document.getElementById('btn-sound').addEventListener('click', () => this.toggleSound());
    document.getElementById('level-select').addEventListener('change', (e) => this.game.loadLevel(e.target.value));
    document.getElementById('gravity').addEventListener('input', (e) => {
      this.game.world.engine.gravity = Number(e.target.value);
      document.getElementById('gravity-val').textContent = `${e.target.value} px/s²`;
    });
    document.getElementById('wind').addEventListener('input', (e) => {
      this.game.world.engine.wind = Number(e.target.value);
      document.getElementById('wind-val').textContent = `${e.target.value} px/s²`;
    });
    this.refreshHud();
  }

  setActiveTool(id) {
    for (const t of TOOLS) {
      const el = document.getElementById(`tool-${t.id}`);
      if (el) el.classList.toggle('active', t.id === id);
    }
  }

  refreshHud() {
    const w = this.game.world;
    document.getElementById('hud-parts').textContent = `Parts: ${w.partsUsed}`;
    document.getElementById('hud-bombs').textContent = `Bombs: ${w.bombsUsed}`;
    const level = this.game.level;
    if (level) {
      document.getElementById('hud-level').textContent = level.name;
      document.getElementById('hud-goal').textContent = level.goal;
      document.getElementById('hud-par').textContent = `Par: ${level.par} parts`;
    }
  }

  setHint(text) {
    document.getElementById('hud-hint').textContent = text;
  }

  showBanner(text, sub, ms = 3600) {
    this.banner = text;
    this.subbanner = sub || '';
    this.bannerUntil = performance.now() + ms;
  }

  tickBanner() {
    if (this.banner && performance.now() > this.bannerUntil) {
      this.banner = null;
      this.subbanner = '';
    }
  }

  setPlayLabel(paused) {
    document.getElementById('btn-play').textContent = paused ? '▶ Play' : '⏸ Pause';
  }

  setSlowMoLabel(on) {
    const b = document.getElementById('btn-slowmo');
    b.classList.toggle('active', on);
    b.textContent = on ? '🐢 Slow-mo: ON' : '🐢 Slow-mo';
  }

  toggleSound() {
    const s = this.game.sounds;
    s.enabled = !s.enabled;
    const b = document.getElementById('btn-sound');
    b.textContent = s.enabled ? '🔊 Sound' : '🔇 Muted';
    b.classList.toggle('active', !s.enabled);
  }

  showWin(stars, message) {
    const starText = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    this.showBanner('LEVEL COMPLETE', `${message}  ${starText}`, 5200);
    document.getElementById('hud-goal').textContent = `✓ ${message} — ${starText}`;
  }
}
