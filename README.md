# Wreckyard — a physics sandbox

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Rieee-delrey/physics-sandbox-20261129/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Rieee-delrey/physics-sandbox-20261129/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

Build bridges, towers, catapults and cars from beams, ropes and motor wheels —
then watch them sag, snap and collapse under a verlet physics engine written
from scratch. No libraries, no network: plain canvas JavaScript that runs
offline from `game/index.html`.

## Play

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) and play in a desktop browser.

- **Build tools:** wood beam, steel beam, rope, motor wheel, ball, crate, bomb,
  eraser, grab/drag, select/move. Drag to place beams — they snap to the grid
  and to existing joints.
- **5 challenge levels:** Bridge the Gap, Tower to the Star, Demolition Yard,
  Catapult Range, Rough Road Rally — each with a 3-star par — plus Free Play
  with a chaos button.
- **Feel:** breakable joints with a stress limit, particles on every snap,
  screen shake on explosions, synthesised WebAudio sound (thud, snap, boom),
  slow-mo, gravity and wind sliders, zoom and pan for precise placement.

## Layout

- `game/index.html` — page, toolbar, HUD
- `game/src/config.js` — palette, materials, tuning, seeded RNG
- `game/src/physics.js` — the verlet engine (points, links, motors, bombs)
- `game/src/world.js` — terrain, bodies, particles, build verbs
- `game/src/levels.js` — challenge levels, free play, screenshot scenes
- `game/src/tools.js` — toolbar and pointer input
- `game/src/render.js` — canvas drawing
- `game/src/audio.js` — synthesised sound effects
- `game/src/ui.js` — HUD, menus, banners
- `game/src/main.js` — boot, game loop, camera, deterministic shots
- `main.ts` — the entry program (Node 22, standard library only)

Built by an AI agent for make.fun's Make the best physics sandbox game bounty, $100 in USDC.
