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

## Open issues (pick up here)

Known, not fixed. The day's file (`snapshots/2026-12-13 - Ink Blot.html`) is frozen and stays as shipped. Fixes go to the living version only (`live/Ink Blot.html`), through a PR, with `node scripts/snapshot.mjs dist/page.html --live --public`.

- **Lost WebGL context:** no `webglcontextlost` / `webglcontextrestored` handler in `src/ink/layer.mjs`. After iOS backgrounds Safari the sheet may go black until reload. Each restart also builds a new renderer without `forceContextLoss()`. Not tested on a device.
- **Overlay misalignment:** `src/main.mjs` and `src/view/overlay.mjs` scale both axes by `fx.width / SHEET.w`, but the sheet stretches each axis on its own (`.app` in `src/style.css`). Rings and the flower drift up to about 20 px on screens narrower than 780:1688 (e.g. 360×800). Phones at the sheet's aspect are unaffected.
- **Performance:** the ink texture (about 5.3 MB) uploads in full on most frames. The quality governor cannot reduce this. Frame rate on iPhone is untested.
- **Nits:** every game uses the same drop seed (`main.mjs` does not pass a seed); "Reduce motion" does nothing; a stored invalid `settings.quality` throws on load; a refused tap (`place()` returning stain/full/cooldown) gives no feedback.
- **Untested:** the 2D canvas fallback for browsers without WebGL2, and any iPhone run beyond headless Chromium at 390×844.
