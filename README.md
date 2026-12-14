# Ink Blot

Huge, glossy ink splashes land on a sheet of aged parchment. Tap to drop a stone blotter: it circles where you put it and fades the ink under it from black through grey and damp paper back to clean paper, then lifts off after 7 seconds. Keep as much of the sheet clean as you can over 10 waves. One self-contained page, works offline, built for phones (iPhone Safari first) and desktop browsers.

## Run
```
npm ci
npm run build        # writes dist/page.html (open it in a browser; add ?debug=1 for tier, fps and errors, ?soak=0 to turn soaking off)
```

## Test
```
npm test             # node --test: a fixed-seed headless wave, splash, fading, soak, blotter, build and snapshot tests
```

## Deployed
- Day snapshot: `snapshots/2026-12-13 - Ink Blot.html` (frozen; never edited)
- Living version: `live/Ink Blot.html` (updated by every later change: `node scripts/snapshot.mjs dist/page.html --live --public`)

## Layout
- `src/config/`: every tunable (drops, blotters, waves, rules, quality tiers)
- `src/game/`: the rules, pure and deterministic (no DOM, no renderer): splash generator, ink field, world
- `src/ink/`: the renderer (three.js 0.160.0, bundled), shaped to move into 3D_engine later; `vendor_engine/budget.js` is copied from 3D_engine
- `src/view/`, `src/main.mjs`, `src/page.html`, `src/style.css`: overlay, loop, page
- `docs/plan.md`: the build plan; `docs/look/`: the approved splash look

## Ship a sprint day
Set `project` in `sprint.config.json`, then freeze the day's page:
```
node scripts/snapshot.mjs dist/page.html --public
```
Commit `snapshots/` and merge the PR to `main` the same day, before midnight ET. Prove it landed from an index_engine checkout: `python tools/check_day.py leftbrain847/ink_blot --project "Ink Blot" --public` must say `OK`.
