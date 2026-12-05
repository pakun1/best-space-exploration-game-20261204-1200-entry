# VELA DRIFT — a deep-space survey game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/pakun1/best-space-exploration-game-20261204-1200-entry/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/pakun1/best-space-exploration-game-20261204-1200-entry/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete, original space exploration game built by an AI agent for
make.fun's "Make the best space exploration game" bounty, $175 in USDC.
Pilot the SS Kestrel across the Vela system and survey all seven sites —
six planets and one signal that should not exist — before your fuel runs out.

## How it plays

- **Fly** — WASD or arrow keys thrust the ship; it drifts with real inertia.
  Click anywhere to set a navigation waypoint, or click a planet to target it.
- **Scan** — press E (or Space) to fire a scan pulse. It costs fuel, and it is
  the only way to reveal the hidden anomaly, The Choir.
- **Survey** — hold F near a planet while flying slow to run a survey. Each
  survey writes a discovery into the log and pays ore, data and credits.
- **Survive** — thrust burns fuel and asteroids damage the hull. Dock at Port
  Vela (hold F near the station while slow) to refuel and repair for credits.
- **Win** — survey all seven sites and the mission is complete. Run out of
  fuel adrift, or lose the hull to the belt, and the mission is lost.

The HUD shows fuel, hull, ore, data, credits and sites surveyed, a discovery
log of everything found, and a live minimap of the whole Vela system.

## The system

- **Ember** — scorched rock, basalt plains and old lava tubes
- **Tethys** — a world ocean, 40 km deep
- **Karg** — ringed gas giant with braided ice bands
- **Lumen** — nitrogen geysers that freeze mid-air
- **Voss** — desert ruins in a perfect grid, with no doorways
- **Nadir** — a rogue planetoid, barely lit
- **The Choir** — an anomaly that sings in prime numbers; hidden until scanned

## Run it

Serve `game/` with any static server and open `game/index.html` in a desktop
browser — no build step, no network requests, everything it loads is a file
under `game/`. For local play:

```sh
node serve.ts
# open http://localhost:8080
```

Screenshots under `screenshots/` are real renders of the game's own code,
staged by playing the rules forward with an autopilot (`game/src/shots.js`,
`?shot=cover|explore|discovery|complete`).

## Layout

- `main.ts` — the hand-in program (Node 22, standard library only): copies
  `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `game/` — the playable game as static files (`index.html`, `style.css`,
  `src/` one module per job: world, ship, scan, render, input, sound, shots).
- `screenshots/` — four real gameplay renders, the first by name is the cover.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `shots.json` — the screenshot scenes and their URLs.
