# ink_blot: build plan (Phase 1)

Written in Phase 0 from J's brief and answers (2026-12-13 ET). Phase 1 builds this. Anything marked **(J to OK)** is a proposal: build it as written unless J changes it.

## 0. Deadline and shipping
- **Sprint day: 2026-12-14 ET.** It lands only when `snapshots/2026-12-14 - Ink Blot.html` is merged to `main` before **midnight ET Dec 14** and index_engine's `python tools/check_day.py leftbrain847/ink_blot --project "Ink Blot" --public` says `OK`. Don't snapshot before 00:00 ET Dec 14, or it gets the wrong date. If anything blocks the merge, ask J at once with a one-tap question that names the deadline.
- **Public day:** yes (`--public`). **Scope:** the daily-builds page is the whole target. No friends link, no Play.
- **Pipeline:** sprint_template, like block_drop (J's OK). `scripts/build.mjs` inlines `src/` and a vendored three.js into one self-contained page. `node scripts/snapshot.mjs dist/page.html --public`.
- **First publish must work in iPhone Safari.** UAT happens in this session. Publish the page as a private Claude artifact, and J opens it on his iPhone 14 Plus. `?debug=1` shows an overlay with caps, tier, fps, GPU MB and any errors, so a screenshot from J is a full report. Locally, also test in headless Chromium at 390×844, with WebGL2 disabled, to exercise the fallback. This container has no WebKit, and Playwright must not be installed.
- **Ship:** Using skill: ship-pr. Before the PR, set in the same PR: `project.yml` (theme `games`, tags `[3d, mobile]` since J skipped tags twice, so say so in the report; `active: true`, `public: true`, `what`/`next`), `sprint.config.json` (`project: "Ink Blot"`, `public: true`) and the README Run/Test/Deployed.
- **Repo settings:** ink_blot is public and has no ruleset. The checklist was posted to J on 2026-12-13. Set `settings_done: true` only once J confirms.

## 1. Theme (re-themed to paper; J chose "re-theme to paper")
- **Look 2 (J, 2026-12-13):** chosen from a stock photo J sent of ink spilled on vintage parchment. Use it as a style reference only: never copy, trace or ship that image or any part of it.
- **Surface:** a full-screen sheet of aged, off-white parchment. Fine grain, soft fold creases and a few hairline cracks, warmer and darker toward the deckled edges (vignette). Portrait, seen from above with a slight fixed tilt (camera fixed, no pinch or rotate). A low raking key light picks out the creases.
- **Ink:** thick, glossy, wet black ink that pools on top of the parchment. Drops fall, and a faint shadow ring on the paper shows where each lands about 1 s ahead. On impact it splashes: a pool with crisp, irregular edges, radiating finger-like rays, and satellite droplets, each with a bright specular highlight. The pools then run along the fold creases (the "currents") toward the centre and leave thin trails. Only a very thin bleed halo soaks into the paper; it never feathers like watercolour.
- **Protect:** a white **origami lotus** at the centre. Lives = its petals (default 20). It visibly unfolds and droops as petals are lost, and refolds crisply when a wave clears. This is visual only, with no gameplay penalty.
- **Currency:** `clarity`, earned by clearing ink.
- **Build plots:** **wax resist circles**, pale waxy discs pressed into the paper (wax repels ink). Each sheet has its own plot layout and channel field. **(J to OK)**
- **Defenders (3, each with 3 upgrade tiers), (J to OK)**:
  - `blotter`: a round blotting pad that roams a radius and soaks up ink (the koi role). Melee, area.
  - `pipette`: a glass dropper that draws up one ink target at range (the frog role). Single target.
  - `salt`: a scatter of coarse salt that pulls the pigment and makes the wet slow. A zone that slows and filters, with a small damage-over-time (the reeds role). Salt on wet ink is a real watercolour effect, a starburst, so it draws the eye.
- **Enemies** (told apart by shape, size and motion, never by colour; every one has a crisp outline):
  - `blot`: big, round, slow, tanky. Slow breathing pulse.
  - `drip`: small teardrop, fast, weak. Streaks along the channel.
  - `splatter`: spiky star. Splits into 3 `drip`s on death.
  - `wash`: a wide, thin, translucent sheet edged with a dashed outline. Low hp, wide body, hit by area attacks.
  - `stain`: a ringed, concentric blot that leaves a mark when it dies or settles. **Two independent toggles** in config and settings (J): `stain.blocks_empty_plot` (the mark blocks an empty wax plot until cleared) and `stain.slows_defenders` (the mark slows defenders within range by 30%). Defaults: both on. Bloom clears marks.
- **Abilities (two, on cooldowns):**
  - `dry_spell`: the channels stop flowing for N seconds, so ink stands still. Replaces "still water".
  - `bloom`: the origami lotus pulses open and clears ink within a radius.
- **Sheet clouding:** ink you don't clear slowly tints the whole sheet grey. It is capped in config (`clouding.max`) so contrast never drops below a readable level. Enemy outlines are always drawn.
- **Speed and UI:** x1/x2 toggle, pause, settings sheet (quality tier override, stain toggles, reduce motion, debug overlay). No sound in v1 (J); keep a muted `audio` config slot.

## 2. v1 scope (J)
- **1 sheet ("pond 1"), 10 waves, 3 defenders, all 5 enemy types** (introduced across waves 1–8, mixed in 9–10).
- Progression code ships anyway: sheets unlock in sequence (one for now), each rated 1–3 stars by petals left (thresholds in config), and progress is saved to localStorage `ink_blot.progress.v1`.
- Win screen with stars, loss screen at 0 petals, retry.

## 3. Architecture
```
src/
  config/            every tunable, as plain data (JSON-like ESM)
    enemies.mjs  defenders.mjs  waves.mjs  sheets.mjs  abilities.mjs  economy.mjs  sim.mjs  quality.mjs  ui.mjs
  game/              pure, deterministic, no DOM, no three.js (runs headless in node)
    rng.mjs  field.mjs (channel flow field sampling)  world.mjs (step(dt) on fixed 1/60 ticks)
    enemies.mjs  defenders.mjs  waves.mjs  abilities.mjs  economy.mjs  progress.mjs
    events.mjs (impact, kill, split, leak, wave_clear: what the renderer listens to)
  ink/               the renderer: self-contained, shaped to move into 3D_engine later (see 5)
    index.mjs  caps.mjs  budgets.mjs  sim_gpu.mjs  sim_cpu_fallback.mjs  paper.mjs  drops.mjs  shaders/*.glsl.mjs  memory.mjs
  view/              the three.js scene: camera, lotus, plots, defenders, enemy outlines, HUD hookup
  ui/                DOM: HUD, build/upgrade/sell sheet, settings, overlays (block_drop chrome)
  page.html  style.css
vendor/three/        three 0.160.0 (module build, its LICENSE), inlined by build.mjs, never fetched at runtime
scripts/build.mjs    inline everything into dist/page.html; fail on any http(s) URL in src/script/link/@import/font
tests/               node --test
```
- **Gameplay drives the visuals, never the reverse.** The world is CPU entities `{id, type, x, y, hp, ...}`. Each tick it emits events. The renderer injects dye where enemies are, clearing (dilution) where they die, splashes on impact and leaks at the lotus. Nothing ever reads a GPU texture back.
- **Determinism:** seeded RNG (mulberry32), fixed timestep, no `Math.random`, no wall clock in `game/`. x2 speed = 2 ticks per frame.
- **Paths = channels:** each sheet authors a flow field as a few bezier channels with width and speed, all flowing to the lotus, plus a weak global drift. `field.mjs` samples it (CPU) and bakes the same field into a texture for the sim. Enemies follow it on CPU, and the dye follows the same field on GPU, so they agree.
- **Defender targeting:** first / strongest / closest, toggled per defender in the upgrade sheet.
- **Ink has mass and momentum (J, 2026-12-13: "big dramatic drops and splashes that slowly get cleared up and blotted back to clear unless their inertia overwhelms the cleaners").** All of this lives on CPU and in config:
  - **Ink entity:** each one has a `volume` (its hp: more ink = more to soak up) and a velocity along the creases. `momentum = volume × speed`.
  - **Defenders:** each has an `absorb_rate` (volume per second) and a `hold` (the momentum it can stop).
    - Ink below `hold`: the defender pins it in place and blots it down steadily.
    - Ink above `hold`: it **pushes through**. Absorption drops to `absorb_rate × (hold / momentum)^falloff`, and the ink keeps moving.
    - Several defenders on one blob add their `hold`, so stacking cleaners stops a big one.
  - `salt` cuts speed and so momentum; `dry_spell` sets speed to 0, so everything can be pinned.
  - Big types (`blot`, `wash`) are mostly momentum. `drip` is light but fast.
  - **Splash residue:** every impact leaves residue (the rays and droplets) beyond the entity. Residue doesn't move or cost petals, but it feeds sheet clouding until a defender in range slowly blots it back to clear (`residue.blot_rate`, a small clarity trickle). The sheet visibly returns to clean parchment.
  - Upgrades raise `absorb_rate`, `hold` and range separately, so the build choice is "stop big ink" vs "clean fast".

## 4. Ink on paper: the rendering approach (look 2: glossy pooled ink)
The water heightfield ripple sim is dropped. In its place, a 2D fluid sim drives an ink-thickness field that is rendered as a glossy liquid surface on lit parchment.
- **Paper:** procedural, no image files. Baked once into a small height/normal/albedo texture (512² desktop, 256² phone):
  - seeded fBm grain;
  - authored fold creases (soft valleys) plus a few hairline cracks;
  - age blotches, and a warm vignette toward the deckled edges.
  - Each sheet's channels lie along its creases, so ink visibly runs in the folds.
- **Ink sim (GPU, 2D, on a grid over the sheet):** stable fluids (advect, diffuse, pressure-project, Jacobi iterations from config). Velocity = baked channel/crease field + local splats (impacts, splits, blotter/pipette pulls, bloom outward push).
  - Fields: `velocity` (RG), `pressure` (R), `divergence` (R), `ink` (R: liquid ink thickness), `trail` (R: the thin dried trace that stays in the paper).
  - Each step, a little `ink` leaves `trail` behind where it moves (`sim.trail_rate`), and thin ink slowly dries away (`sim.dry_rate`).
  - Surface tension: a cheap sharpen term keeps pool edges crisp rather than letting diffusion blur them.
  - Clearing = a negative splat on `ink` **and** `trail` in the kill radius, faded over about 0.6 s, so killed ink is visibly gone within about 1 s.
- **Big, dramatic drops and splashes:**
  - Drops fall from high in the tilted view, grow as they approach and stretch slightly on the way down, and cast a shadow ring that tightens to the landing point.
  - On impact: a fast crown splash (pool flash-expands over ~120 ms, then settles), 8–18 long tapered rays, 20–50 satellite droplets thrown up to ~4× the pool radius, a brief local velocity burst in the sim, and a small camera shake (off with reduce motion).
  - The pattern is seeded from the gameplay drop id, so it's deterministic. Scale, ray and droplet counts per enemy type are in config. `blot` and `wash` drops are the biggest.
  - Blotting back to clear: a pinned blob shrinks as its `volume` drops, with a soak-in darkening at its edge where the blotter pulls. Residue fades in patches toward the nearest cleaner, not as a uniform fade.
- **Look (the shader):**
  - Thickness passes through a smoothstep with a narrow edge, so edges stay crisp.
  - Normals come from the thickness gradient.
  - The ink body is near-black (#0b0b0d) with a sharp specular highlight from the key light, plus a soft studio-strip reflection (procedural, no env map file), so pools and droplets read as wet and glossy.
  - A thin darker bleed ring lies just outside the edge, from `trail`.
  - Parchment is lit by the same key light (creases visible), with a soft contact shadow under thick ink.
  - Falling drops are small glossy 3D spheres with a shadow ring.
  - Sheet clouding is a capped global tint (`clouding.max`) that dulls the parchment, never darkens it.
- **Enemy readability:** a crisp vector outline per enemy (an instanced line/sdf quad: shape and motion carry the type) sits over the soft dye, so the sim can stay soft and nothing depends on reading it.
- **Caps and fallbacks (`ink/caps.mjs`):**
  1. WebGL2 and a renderable half-float (`EXT_color_buffer_half_float` or `EXT_color_buffer_float`): the full GPU sim.
  2. WebGL2 without float render targets: the same sim on RGBA8, with velocity offset-encoded into 0..1 (lower precision, same look at a lower tier).
  3. No WebGL2: the CPU fallback. Dye as soft sprite puffs advected along the same field on CPU, stain accumulated into a small canvas texture. Same gameplay.
  - The probe actually renders to and reads one test texel at startup. That's a renderer self-check, not gameplay. If a tier fails the probe, it drops a tier, and the probe result is logged. (verify on J's phone)
- **Quality tiers (`config/quality.mjs`, engine-style BUDGETS):**

  | tier | sim grid (portrait) | jacobi | paper tex | dpr cap | fx |
  | --- | --- | --- | --- | --- | --- |
  | `low` | 96×192 | 12 | 256² | 1.0 | off |
  | `medium` | 144×288 | 18 | 256² | 1.5 | on |
  | `high` | 224×448 | 24 | 512² | 2.0 | on |

  The `fx` column switches the reflection strip and the salt sparkle; specular highlights stay on in every tier, because the gloss is the look.

  - The start tier comes from 3D_engine `budget.js` `isPhone()` (phone → medium, desktop → high).
  - Auto-drop if the rolling frame time stays over 1000/45 ms for 2 s (floor target 30 fps). Auto-raise only once after 10 s under 1000/58 ms.
  - Settings override: auto / low / medium / high.
- **GPU memory:** `ink/memory.mjs` sums every render target (w × h × bytes per texel × ping-pong count) plus the paper texture, logs `{tier, mb}` to the console at startup and on every tier change, and shows it in `?debug=1`. Rough estimate for `high` at half float: about 6 render targets × 224×448 × 8 B ≈ 5 MB. Tiny next to iOS limits; the canvas back buffer at dpr 2 is the larger cost, so it's capped per tier.
- **From 3D_engine:** copy only `src/budget.js` (`isPhone`, `BUDGETS` shape, `releaseScene`) into `src/ink/vendor_engine/` with a header naming the source commit (`bebef2b`). No faces, furniture or towns. three is pinned at **0.160.0** to match.

## 5. Port shape (move into 3D_engine later; don't move it without asking J)
- Follow the look_deeper pattern: the module lives in its own folder, its header comment says "Kept separate so it can move into 3D_engine as-is", and it has no game imports.
- `src/ink/` imports only `three` and its own files. The game talks to it through one surface: `createInkLayer(renderer, { width, height, field, tier, config }) → { splat(x,y,r,amount), clear(x,y,r), setField(tex), setTier(t), step(dt), mesh, memoryMB(), dispose() }`.
- Plain ESM `.mjs` with JSDoc, like 3D_engine. `INK` config object plus `INK_BUDGETS { phone, desktop }`, like `BUDGETS`.

## 6. Look and feel (block_drop)
- Reuse block_drop's tokens: system font stack (`ui-sans-serif, system-ui, -apple-system, …`), `--bg/--panel/--ink/--muted/--line`, 14 px radius, 17 px/600 title, 11 px uppercase muted labels, a tabular-number stats row, a gear for settings, a blurred overlay card for win/loss, and the settings sheet with segmented rows and sliders.
- Black-and-white restraint: the only colour is the paper's warm parchment tone. HUD: petals, clarity, wave n/10, then x1/x2, pause and gear. A bottom sheet appears on a plot tap to build, upgrade (shows the tier and its stats) or sell (refund % in config). Abilities are two round buttons with cooldown sweeps.
- No external fonts of any kind. No runtime network calls, no CDN.

## 7. Config is data
Every number lives in `src/config/*.mjs`: enemy stats per type plus per-wave multipliers, defender stats per tier, costs and refund %, wave lists (time, type, count, spacing, channel), sheet layout (plots, channels, lotus position), ability radius/duration/cooldown, star thresholds, stain toggles, clouding cap, sim params, quality tiers. Names are lowercase_with_underscores. Tests import the config, so retuning never breaks a test that doesn't assert balance.

## 8. Tests (node --test; CI already runs `npm test`)
- `headless_wave.test.mjs`: seed 1234, sheet 1, auto-place a fixed defender script, run wave 1 to the end, assert an exact outcome (petals, clarity, kills, leak count, final tick), twice in one run and against a stored expectation.
- Rules: damage and kills pay clarity; upgrade/sell costs; a leak costs a petal; 0 petals → `lost`; all waves → `won` with the right stars; splatter splits into 3; each stain toggle does its effect and does nothing when off; `dry_spell` stops movement; `bloom` clears in radius; the clouding cap holds.
- Momentum: ink below a defender's `hold` is pinned and loses volume at `absorb_rate`; ink above it keeps moving and loses less (the formula); stacked holds add; `dry_spell` pins everything; residue is blotted only in range and feeds clouding until cleared.
- Ripple ring: each drop's landing point equals its telegraphed point, and the telegraph leads impact by `drops.telegraph_s` (±1 tick).
- Field: every channel ends at the lotus; sampling is deterministic.
- `memory.mjs`: MB per tier matches the formula.
- Build: `dist/page.html` has no http(s) script/link/font/@import (the sprint site check also runs in CI).
- Browser smoke (local, before PR; Chromium at 390×844): it loads to a playable sheet 1 with zero console errors, at least one placement and one wave work, and a screenshot is taken. Then the same with WebGL2 disabled (fallback). A grayscale screenshot of all 5 enemies is checked by eye and attached to the PR.

## 9. Done (from the brief, adapted)
1. A fresh load at 390×844 reaches a playable sheet 1 with zero console errors, in Chromium here and **on J's iPhone** (artifact UAT).
2. Drops land where the shadow ring showed, splash as glossy pools with rays and droplets (look 2), and run along the creases to the lotus.
3. Killed ink visibly clears within about 1 s.
4. A leak costs a petal; 0 → loss screen; all 10 waves → win screen with stars.
5. All 5 enemy types are distinguishable in a grayscale screenshot.
6. Frame time and GPU MB per tier are logged, and the tier drops automatically under load.
7. The headless fixed-seed wave test passes and is identical across runs.
8. Shipped via ship-pr and the sprint_template path, the day landed (`check_day.py` OK) before midnight ET Dec 14.

## 10. Depth (rubric run warn-only; nothing below is built in v1 without J's OK)
Scored with app_builder's `depth.config.json` (9 pillars, 0–3; hypercasual if progression, ownership or runway is 0; ship bar 14).

| pillar | v1 | months-long plan (proposal) |
| --- | --- | --- |
| mastery | 2 | placement and channel reading, ability timing; later: per-sheet par scores |
| open_loop | 1 | stars to beat; later: the next sheet's teaser on the win screen |
| progression | 1 | 1 sheet, stars saved; later: 8–12 sheets in 3 paper types (rice, cold-press, card) that change the spread |
| ownership | 0 | later: a **finished-sheet gallery**. Each win saves the sheet's final stain pattern as the player's own ink painting |
| consequence | 2 | build order, stains blocking plots; later: permanent stains carry between waves |
| runway | 1 | 10 hand-made waves; later: a seeded endless mode plus a wave generator |
| habit | 0 | later: a daily seeded sheet, same for everyone (offline, from the date) |
| stories | 1 | near-misses at the lotus; later: a replay of the last wave from the seed |
| social | 0 | later: share the gallery painting or the daily seed |
| **total** | **8** | **v1 warns: hypercasual (ownership 0).** The gallery is the cheapest fix and the best fit: proposed for v1.1. |

## 11. Open items for J
- OK the paper re-theme names: origami lotus, wax plots, blotter / pipette / salt, `dry_spell`.
- Tags: defaulted to `[3d, mobile]`.
- Repo settings checklist (links posted in chat).
