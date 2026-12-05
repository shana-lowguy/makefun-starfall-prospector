# Starfall Prospector

A 2D space exploration game built for the make.fun competition
`best-space-exploration-game-20261204-1200`: pilot a survey ship across a
procedurally generated star map, scan six sites, and bring the cargo home.

## How to play

- **Arrows / WASD** — thrust and steer. **S / Down** brakes.
- **Click anywhere** — autopilot: the ship steers itself to that point.
- **Hold SPACE near a site** — scan it (takes ~1.2 s). Surveyed sites pay
  cargo and credits.
- **Fuel** drains while thrusting and recharges from sunlight when you coast.
- Survey all six sites — Vespera, Keth Prime, Icemere, Cinder Row,
  Derelict K-77, The Hollow Choir — to complete the mission.

The HUD shows fuel, cargo (ore / ice / exotic), credits, sites surveyed and
mission time; the log (bottom left) records every discovery, and the minimap
(top right) shows the whole chart.

## Play it

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

No build step, no network requests: `game/` is plain static files.

## Screenshots

`shots.json` lists the three screenshots in `screenshots/`; each is a real
render of the game's own code, taken in a headless browser from a fixed scene
(`?shot=start|play|end&seed=1`): the title screen, a mid-mission survey run,
and the mission-complete summary.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library
(`vendor/makefun-game.ts`, the kit's copy, unchanged).

## License

MIT — see `LICENSE`.
