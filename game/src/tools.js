// tools.js — Wreckyard's build tools and pointer input.
// One job: turn mouse, keys and the toolbar into world edits.
// Beam tools drag a line between two snapped points; spawn tools click to place;
// Grab drags a live point; Eraser removes whatever it touches.

import { WORLD } from './config.js';

export const TOOLS = [
  { id: 'select', label: 'Select / Move', key: '1', icon: '↖' },
  { id: 'beam-wood', label: 'Wood beam', key: '2', icon: '╱' },
  { id: 'beam-steel', label: 'Steel beam', key: '3', icon: '━' },
  { id: 'rope', label: 'Rope', key: '4', icon: '∿' },
  { id: 'wheel', label: 'Motor wheel', key: '5', icon: '◉' },
  { id: 'ball', label: 'Ball', key: '6', icon: '●' },
  { id: 'box', label: 'Crate', key: '7', icon: '▣' },
  { id: 'bomb', label: 'Bomb', key: '8', icon: '✹' },
  { id: 'eraser', label: 'Eraser', key: '9', icon: '⌫' },
  { id: 'grab', label: 'Grab / Drag', key: '0', icon: '✋' },
];

export class ToolController {
  constructor(game) {
    this.game = game;
    this.tool = 'beam-wood';
    this.dragStart = null;
    this.ghost = null;
    this.grabbed = null;
    this.panning = null;
    this.selected = null;
    this.boxAngle = 0;
    this.lastCursor = { x: 0, y: 0 };
  }

  setTool(id) {
    this.tool = id;
    this.ghost = null;
    this.grabbed = null;
    this.selected = null;
    this.game.ui.setActiveTool(id);
    this.game.sounds.click();
  }

  snap(wx, wy) {
    const near = this.game.world.nearestPoint(wx, wy, WORLD.snapRadius);
    if (near) return { x: near.x, y: near.y, point: near };
    const g = WORLD.grid;
    return { x: Math.round(wx / g) * g, y: Math.round(wy / g) * g, point: null };
  }

  attach(canvas) {
    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    window.addEventListener('pointerup', (e) => this.onUp(e));
    canvas.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => this.onKey(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
  }

  toWorld(e) {
    const rect = this.game.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
    const cam = this.game.camera;
    return {
      x: (sx - this.game.canvas.width / 2) / cam.zoom + cam.x,
      y: (sy - this.game.canvas.height / 2) / cam.zoom + cam.y,
    };
  }

  onDown(e) {
    this.game.sounds.unlock();
    if (e.button === 1 || (e.button === 0 && this.game.spaceHeld)) {
      this.panning = { x: e.clientX, y: e.clientY, camX: this.game.camera.x, camY: this.game.camera.y };
      return;
    }
    if (e.button !== 0) return;
    const w = this.toWorld(e);
    this.lastCursor = w;
    const world = this.game.world;
    switch (this.tool) {
      case 'beam-wood':
      case 'beam-steel':
      case 'rope': {
        const s = this.snap(w.x, w.y);
        this.dragStart = { x: s.x, y: s.y };
        this.ghost = { x1: s.x, y1: s.y, x2: s.x, y2: s.y };
        break;
      }
      case 'wheel':
        world.spawnWheel(w.x, w.y, true);
        this.game.sounds.place();
        this.game.ui.refreshHud();
        break;
      case 'ball':
        world.spawnBall(w.x, w.y);
        this.game.sounds.place();
        this.game.ui.refreshHud();
        break;
      case 'box':
        world.spawnBox(w.x, w.y, this.boxAngle);
        this.game.sounds.place();
        this.game.ui.refreshHud();
        break;
      case 'bomb':
        world.spawnBomb(w.x, w.y);
        this.game.sounds.place();
        this.game.ui.refreshHud();
        break;
      case 'eraser':
        this.erasing = true;
        world.eraseAt(w.x, w.y);
        break;
      case 'grab':
      case 'select': {
        const p = world.nearestPoint(w.x, w.y, 48);
        if (p) {
          this.grabbed = p;
          this.grabPrev = { x: w.x, y: w.y };
          this.selected = p;
          p.pinned = true;
        }
        break;
      }
      default:
        break;
    }
  }

  onMove(e) {
    const w = this.toWorld(e);
    this.lastCursor = w;
    if (this.panning) {
      const cam = this.game.camera;
      cam.x = this.panning.camX - (e.clientX - this.panning.x) / cam.zoom;
      cam.y = this.panning.camY - (e.clientY - this.panning.y) / cam.zoom;
      return;
    }
    if (this.dragStart && this.ghost) {
      const s = this.snap(w.x, w.y);
      this.ghost.x2 = s.x;
      this.ghost.y2 = s.y;
      return;
    }
    if (this.erasing) {
      this.game.world.eraseAt(w.x, w.y);
      return;
    }
    if (this.grabbed) {
      // Drag the point with the cursor, carrying the cursor's velocity so a
      // flick on release throws the part.
      const p = this.grabbed;
      const vx = w.x - this.grabPrev.x;
      const vy = w.y - this.grabPrev.y;
      this.grabPrev = { x: w.x, y: w.y };
      p.px = p.x - vx;
      p.py = p.y - vy;
      p.x = w.x;
      p.y = w.y;
    }
  }

  onUp(e) {
    if (this.panning) { this.panning = null; return; }
    if (this.dragStart && this.ghost) {
      const w = this.toWorld(e);
      const s = this.snap(w.x, w.y);
      const len = Math.hypot(s.x - this.dragStart.x, s.y - this.dragStart.y);
      if (len > 14) {
        const world = this.game.world;
        if (this.tool === 'rope') world.buildRope(this.dragStart.x, this.dragStart.y, s.x, s.y);
        else world.buildBeam(this.dragStart.x, this.dragStart.y, s.x, s.y, this.tool === 'beam-steel' ? 'steel' : 'wood');
        this.game.sounds.place();
        this.game.ui.refreshHud();
      }
      this.dragStart = null;
      this.ghost = null;
      return;
    }
    if (this.erasing) { this.erasing = false; this.game.ui.refreshHud(); return; }
    if (this.grabbed) {
      const p = this.grabbed;
      p.pinned = false;
      this.grabbed = null;
    }
  }

  onWheel(e) {
    e.preventDefault();
    const cam = this.game.camera;
    const before = this.toWorld(e);
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    cam.zoom = Math.min(2.2, Math.max(0.3, cam.zoom * factor));
    const after = this.toWorld(e);
    cam.x += before.x - after.x;
    cam.y += before.y - after.y;
  }

  onKey(e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    if (e.code === 'Space') { this.game.spaceHeld = true; e.preventDefault(); return; }
    const tool = TOOLS.find((t) => t.key === e.key);
    if (tool) { this.setTool(tool.id); return; }
    if (e.key === 'r' || e.key === 'R') {
      this.boxAngle = this.boxAngle === 0 ? Math.PI / 4 : 0;
      this.game.ui.setHint(`Crate angle: ${this.boxAngle === 0 ? 'flat' : 'diamond'} (R to switch)`);
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (this.selected) {
        this.game.world.engine.removePoint(this.selected);
        this.selected = null;
        this.game.ui.refreshHud();
      }
    }
    if (e.key === 'p' || e.key === 'P') this.game.togglePause();
    if (e.key === 'Escape') this.setTool('select');
  }

  onKeyUp(e) {
    if (e.code === 'Space') this.game.spaceHeld = false;
  }
}
