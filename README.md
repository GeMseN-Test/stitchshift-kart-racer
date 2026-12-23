# STITCHSHIFT: 12 STITCHED RACERS · 3 LAPS · DRIFT-SEAM BOOSTS · 6 SEWING-BOX ITEMS

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![entry](https://make.fun/badge/best-kart-racer-game-20261222-1600/GeMseN-Test/stitchshift-kart-racer.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/GeMseN-Test/stitchshift-kart-racer/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/GeMseN-Test/stitchshift-kart-racer/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

A high-speed grand prix across a world made of fabric. Twelve hand-stitched
animal racers tear around **Buttonback Ridge** on a giant brass zipper: denim
road, gold zipper-teeth edges, a zipper-pull starting gantry, quilted
grandstands of cheering button-head crowds, dressmaker scissors, a needle-eye
bridge, pincushion balloons and a quilt-checker finish.
You are Pip the red panda, starting 12th of 12 over 3 laps.

## The signature move: Stitch Boost

Hold **SPACE** through a corner to drift and charge — **GOLD** (0.55 s),
**CYAN** (1.2 s), then **PINK** (2.0 s) — and release for a boost up to
171 km/h. Your boost **stitches a glowing seam into the road** for 3.5 s:
any follower who rides your seam gains speed too — cyan sparks and a
SEAM RIDE tag show the theft happening — so the best racing line is also
a gift to whoever is hunting you. Boost late, boost clever.

## Race contents

- **12 racers** with personalities (pickup-hunting rabbit, middle-blocking
  bear, drifting cat, racing-line owl, barging hedgehog, darting mouse…) on
  the same physics, items and drift rules as you
- **6 sewing-box items** from glowing thread-spool pickups, odds weighted by
  position: Spring Bobbin boost, rolling Loose Button, Safety Pin shield,
  Tangleball yarn trap, the Ripcord that stitch-pulls you to the leader, and
  the Patchwork Star — six seconds of rainbow invincibility that spins any
  rival you touch
- **1 complete circuit**: Golden Zip straight, Scissor Switchbacks, Needle's
  Eye bridge, Cotton Drop downhill, Final Hem — lap counter, live position,
  12-racer standings tower with gaps, stitched minimap, rear-view mirror,
  results board with lap times
- Pseudo-3D canvas renderer, procedural kart/prop art, synthesized WebAudio
  engine and effects — no assets, no network, runs offline from static files

## Controls

| Input | Action |
| --- | --- |
| W / ↑ | Drive |
| S / ↓ | Brake |
| A/D or ←/→ | Steer |
| SPACE (hold/release) | Drift-charge, then Stitch Boost |
| E or Click | Use item |
| Hold mouse | Steer toward the cursor |
| Q / Right-click | Rear-view mirror |
| Esc / R / M | Pause / Restart / Mute |

## Run it

Open `game/index.html` in desktop Chrome (or serve the folder with any static
server). `?seed=N` fixes the race; `?shot=grid|drift|needle|finish` stages
the four dossier screenshots with the real renderer.

## Source layout (one job per file)

- `game/src/config.js` — tuning, palette, roster, item odds, drift tiers
- `game/src/track.js` — Buttonback Ridge segments, landmarks, minimap
- `game/src/state.js` — race state, grid, standings, particles
- `game/src/physics.js` — player kart, drift/seam boosts, laps, finish
- `game/src/ai.js` — rival drivers, personalities, item appetite
- `game/src/items.js` — spool pickups, six items, projectiles, traps
- `game/src/render.js` — pseudo-3D projection, road, sky, gantry, needle arch
- `game/src/sprites.js` — procedural stitched karts and sewing props
- `game/src/hud.js` — badges, lap counter, minimap, title, results
- `game/src/audio.js` — synthesized engine and effects
- `game/src/shots.js` — the four screenshot scenes
- `game/src/main.js` — boot, keyboard/mouse input, fixed-step loop
- `main.ts` — hand-in program (copies game + screenshots, writes dossier)
- `test/sim.mjs` — headless autopilot proof: laps, items, drift, finish

## Test

```sh
node test/sim.mjs   # ALL PASS: autopilot finishes 3 laps, items + drift fire
```

MIT licensed. Original theme, art, names and sounds; no commercial-game assets.
