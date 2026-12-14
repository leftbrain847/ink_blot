# ink_blot: build plan (Phase 1)

Written in Phase 0 from J's brief and his answers on 2026-12-13 ET; J's later answers replace the original brief wherever they differ. Phase 1 builds this plan. Items marked **(J to OK)** are proposals: build them as written unless J changes them.

## 0. Deadline and shipping
- **Sprint day: 2026-12-14 ET.** The day lands only when `snapshots/2026-12-14 - Ink Blot.html` is merged to `main` before **midnight ET on Dec 14** and index_engine's `python tools/check_day.py leftbrain847/ink_blot --project "Ink Blot" --public` says `OK`. Don't snapshot before 00:00 ET Dec 14. If anything blocks the merge, ask J at once with a one-tap question that names the deadline.
- **Public day:** yes (`--public`). **Scope:** the daily-builds page only, with no friends link and no Play build.
- **Pipeline:** sprint_template, like block_drop (J OK'd it). `scripts/build.mjs` inlines `src/` and a vendored three.js into one self-contained page; ship it with `node scripts/snapshot.mjs dist/page.html --public`.
- **The first publish must work in iPhone Safari.** UAT happens in-session: publish the page as a private Claude artifact and J opens it on his iPhone 14 Plus. `?debug=1` shows caps, quality tier, fps, GPU MB and any errors, so J's screenshot is a full report. Locally, also test headless Chromium at 390×844, once with WebGL2 disabled. This container has no WebKit, and Playwright must not be installed.
- **Shipping steps:** use the ship-pr skill and tell J in one line. In the same PR set `project.yml` (theme `games`; tags `[3d, mobile]`, defaulted because J skipped tags twice, so say so; `active: true`; `public: true`; `what`/`next`), `sprint.config.json` (`project: "Ink Blot"`, `public: true`), and README Run/Test/Deployed.
- **Repo settings:** ink_blot is public but has no ruleset yet. The checklist was posted to J on 2026-12-13. Set `settings_done: true` only after J confirms.

## Changes since Phase 0 (J, 2026-12-13, in UAT)
- **No abilities:** still and lift are removed (J: "No still or remove buttons"). Ignore them below.
- **Blotting fades ink in place:** each cell keeps its ink shape and has a pigment density. A stone fades the density from black through grey and damp paper back to bare paper. Thick, fresh pools resist (push = thickness × density, against the stone's hold). A cell counts as clean once its pigment is below 20%.
- **Soak toggle** (settings, or `?soak=0`; on by default): ink sinks into the paper over 9 s. Soaked ink fades more slowly and only down to a faint grey ghost, which counts as clean.
- **No rings around the discs:** each disc fades and lifts away in its last 0.7 s instead.
- **Creases:** 0 to 2 per game, placed at random.
- **Not built in v1:** ink creeping along the creases; ink drying into stains (soak replaces it).

## 1. The game (J, 2026-12-13: "only paper and ink")
- **The whole screen is one sheet of aged parchment, and nothing else.** No lotus, no pond, no lily pads, no paths to a goal. Portrait view, seen from above with a slight fixed tilt; the camera never moves.
- **Ink falls in huge, sprawling splashes** in the look J approved. Use **splatter v2** (`splash2()` in `docs/look/splash_proof.html`, stills `docs/look/splash_v2_ref.jpg` and `splash_v2_play2.jpg`), redone after J's reference photo:
  - a lumpy, off-centre pool;
  - spray thrown mostly in one direction;
  - 13–20 fingers of very mixed length, thick at the base, tapering and necking, then breaking into bead chains that shrink and spread out;
  - droplets of very mixed sizes, the large ones stretched into teardrops pointing outward, and few tiny specks.

  The direction of each drop's throw comes from the drop's seeded angle. The earlier radial burst (`splash_burst.jpg`) is superseded. Each splash has a glossy black pool, long tapered rays with bulb tips, a few branches, and a spray of droplets and teardrops. In play each splash is **scaled down but keeps the same pattern**, so **5–10 can be on the sheet at once without fully blotting it**. One splash covers about 2–6% of the sheet; `drops.scale` and `drops.max_on_sheet` are in config.
- **Everything is photoreal, minimalist 3D (J, 2026-12-13).** The paper, the ink, the blotters and the flower all share one look: real materials, one raking key light, soft contact shadows on the parchment. No flat icons or cartoon sprites anywhere on the sheet. The Phase 0 mocks drew the blotters, flower and buttons flat; that was wrong, so don't copy them.
  - **Blotters (J, 2026-12-13: "muted stone flat disks"):** real three.js objects. Each is a flat, smooth, muted stone disc (matte grey-beige river stone), low and slightly bevelled, with fine speckle and a soft procedural stone texture. Roughness is high, so there's only a faint sheen on the bevel, and each disc casts a soft contact shadow on the paper.
    - `wide_blotter`: a larger, thinner disc.
    - `quick_blotter`: a smaller, slightly thicker disc.
    - Size and thickness are the only differences between them; shape alone tells them apart.
    - As a disc passes over ink, the ink is lifted, leaving clean paper. A thin dark wet line where the disc meets the paper shows it working.
    - **Life (7 s):** a thin graphite pencil circle on the paper under the pad shortens as time runs out. At 0 the pad lifts off and fades, leaving a faint damp ring.
    - The path is not drawn by default; tapping a pad shows its orbit as a faint pencil circle.
  - **The flower (clean % gauge, bottom left):** a small, real white paper flower (folded petals, thin wire stem) lying on the sheet. Its petals droop and curl as clean % falls and lift as it rises. Next to it, clean % in pencil-grey text.
  - **Pickers:** the two stone discs sit as 3D objects in a slim tray along the bottom edge. Tap one, then tap the sheet. While it cools down the disc is dimmed, then it slowly brightens back; the next upgrade's XP cost is small text under it.
  - **The only flat UI:** small system-font text (wave, XP, clean %) and the x2 / pause / gear controls, in block_drop's restrained chrome. Nothing else is flat.
  - **Budget:** the stone discs are low-poly lathes (≤ 2k triangles each), instanced, sharing one procedural stone texture (256² phone, 512² desktop) and baked into `ink/memory.mjs`'s MB log. Shadows are a blurred contact-shadow quad per object, not a shadow map, to stay inside the phone budget.
- **Goal: keep as much of the sheet clean as you can.** The score is **clean %**, the share of the sheet with no ink on it. There is no protected spot: ink anywhere counts the same.
- **The flower, bottom left, is only a gauge.** It's a small ink-line flower that wilts as clean % falls and lifts again as it rises; it has no gameplay of its own. The exact clean % is shown next to it.
- **Cleaners go anywhere you tap** (J: "wherever you see fit"). There are no build plots. Placement is limited only by the cooldown and the cap on active blotters (see Cleaners below). Blotters *can* be dropped onto wet ink; that's the point.
- **Ink moves on its own and gets cleaned.** Wet ink creeps slowly, outward and along the sheet's fold creases, until it dries. Cleaners blot it back to clean paper. **(J to OK)** Ink left alone past `ink.dry_s` dries into a stain; blotters soak a stain at `stain_absorb_mult` (default 0.25), and `lift` clears it at once. This gives "clean it before it sets" urgency.
- **Momentum (J: "unless their inertia overwhelms the cleaners"):**
  - Every drop and pool has a `volume` (its hp) and a speed, and `momentum = volume × speed`. Each blotter has an `absorb_rate` and a `hold`.
  - A drop that lands inside a cleaner's reach with momentum ≤ `hold` is **caught**: a small splash, blotted quickly.
  - A drop with momentum above `hold` **splashes through** at full size. The cleaner then absorbs at `absorb_rate × (hold / momentum)^falloff`, and the creeping pool keeps moving.
  - Holds of overlapping cleaners add up.
- **Rounds:** waves of drops, each with a shadow ring that marks where it lands about 1 s ahead.
  - **Lose** when clean % drops below `rules.lose_below` (default 40%): the flower is fully wilted.
  - **Win** by finishing all waves. **Stars** come from the final clean % (`rules.stars`, default 60 / 75 / 90).
- **Cleaners: 2 blotters only (J, 2026-12-13, final).**
  - Tap anywhere on the sheet to drop one. Each is a round blotting pad that **travels in a small circle** and soaks up the ink under its path.
  - **Each lives 7 seconds** (`cleaners.lifetime_s: 7`), then lifts off and disappears; a thin ring timer shows the time left.
  - Placing is free, limited by a cooldown per type and a cap on how many can be active at once (`cleaners.place_cooldown_s`, `cleaners.max_active`, in config; start at 1.5 s and 3).
  - `wide_blotter`: its upgrades make the circle it travels **larger**, so it covers more of the sheet.
  - `quick_blotter`: its circle **stays small**, but upgrades make it **travel faster**, so it cleans its patch quicker.
  - Each has 3 upgrade tiers (radius, or speed, plus a little soak rate), all from config. Upgrades last for the whole round and apply to every blotter of that type placed afterwards.
- **XP:** earned per unit of ink volume blotted up (`economy.xp_per_volume`) and spent on upgrades. There's no other currency.
- **Drop types** (told apart by splash shape and how they fall, never by colour):
  - `blot`: one big heavy drop, a round pool with short rays, high momentum.
  - `drip`: small, fast and many, falling in a short stream; little splash.
  - `splatter`: a wide spray of droplets with lots of rays; thin but covers a lot.
  - `wash`: a flat, thin, wide sheet that creeps fast.
  - `stain`: a ringed drop that sets as a stain almost at once. Two toggles (J), both on by default: `stain.blocks_placement` (you can't drop a blotter on it) and `stain.slows_cleaners` (blotters passing over it move 30% slower).
- **Abilities (2, on cooldowns; J to OK):**
  - `still`: all creep and drying stop for N seconds.
  - `lift`: tap a spot to clear a circle, dried stains included.
- **UI:** x1/x2, pause and settings: quality override, stain toggles, reduce motion, debug overlay. No sound in v1 (J); keep a muted `audio` config slot. Use block_drop's chrome: system font stack, its colour tokens, 14 px radius, 11 px uppercase labels, tabular numbers, blurred overlay cards. The HUD is minimal so the paper and ink fill the screen:
  - **Top:** wave, XP, x2, pause, gear.
  - **Bottom left:** the flower with clean %.
  - **Bottom right:** the two ability buttons.
  - **Bottom centre:** two blotter buttons (wide, quick). Tap one to choose it, then tap the sheet to drop it. Each button shows its cooldown, and the XP cost of its next upgrade as a small up-arrow.
  - **Top:** XP.

## 2. v1 scope (J)
- 1 sheet, 10 waves, 2 blotters (wide, quick), all 5 drop types (introduced over waves 1–8, mixed in 9–10).
- Ships anyway: sheets unlock in order (one for now), stars saved in localStorage `ink_blot.progress.v1`, and win / loss / retry screens.

## 3. Architecture
```
src/
  config/   every tunable, as plain data: drops.mjs (types, splash pattern params, scale) blotters.mjs waves.mjs sheet.mjs (creases, size)
            abilities.mjs economy.mjs rules.mjs (lose_below, stars) ink.mjs (creep, dry, coverage grid) quality.mjs ui.mjs
  game/     pure and deterministic: no DOM, no three.js, runs headless in node
    rng.mjs
    splash.mjs   seeded splash generator → a list of balls {x,y,r}; ported from docs/look/splash_proof.html
    coverage.mjs the CPU ink grid: stamps balls, creep, dry, clean, clean %
    world.mjs    fixed 1/60 ticks: drops, impacts, momentum vs hold, blotters (circle paths, 7 s life), abilities, waves, xp
    progress.mjs
    events.mjs   impact(balls), clean(x,y,r,amount), creep, dry, wave_clear, end: what the renderer listens to
  ink/      the renderer: self-contained, shaped to move into 3D_engine later (see section 5)
  view/     three.js scene: stone-disc blotters (pencil life circles), paper flower gauge, drop telegraph rings
  ui/       DOM HUD, pickers, settings, overlays
  page.html  style.css
vendor/three/  three 0.160.0 (module build + LICENSE); build.mjs inlines it; never fetched at runtime
scripts/build.mjs  inlines everything into dist/page.html; fails on any http(s) script, link, font or @import
tests/
```
- **One generator, two resolutions.** `splash.mjs` turns a seed and a drop type into a list of balls. The CPU coverage grid and the GPU ink field both stamp that **same list** with the same metaball maths, so what you see and what's scored agree. Ink that creeps or gets cleaned is driven on both sides by the same events.
- **The CPU coverage grid is authoritative:** `ink.grid`, default 96×208 cells for portrait, ink volume per cell. Clean % = cells under `ink.clean_eps` ÷ all cells. The GPU never gets read back.
- **Deterministic:** seeded mulberry32, fixed timestep, no `Math.random`, no wall clock in `game/`. x2 runs 2 ticks per frame.

## 4. Rendering (proven by the 2026-12-13 stills; port their maths to a shader)
`docs/look/splash_proof.html` is the reference. It shades every pixel on the CPU for a still image. The game runs the same steps in fragment shaders:
- **Ink field (GPU):** one R16F texture holding ink thickness (RGBA8-packed if half float can't be rendered to).
  - **Stamp:** add each ball's metaball term `(1-(d/1.6r)²)²`.
  - **Creep:** a cheap, thresholded diffusion step plus a small advection along a baked fold-crease field. **No pressure solve**: currents aren't needed now, so drop stable fluids and keep the phone budget.
  - **Clean:** a negative stamp, faded over about 0.6 s, so cleaned ink visibly goes within about 1 s. Dry: a second channel marks set stains.
- **Shading (one full-screen pass):**
  - The mask is `smoothstep` across threshold 0.37 with a narrow edge, so edges stay crisp.
  - Height is `13·sqrt((F−thr)/0.9)`; its normal comes from the blurred height gradient.
  - The ink body is near-black and gets a sharp Blinn-Phong highlight (exponent about 220), a soft studio-strip reflection and Fresnel.
  - The paper under the ink gets a contact shadow (blurred mask, offset away from the light) and a thin bleed halo soaked into the fibres.
- **Parchment:** procedural with no image files, baked once into a small texture (512² desktop, 256² phone):
  - fBm grain, age blotches and a darker, warmer vignette at the edges;
  - two fold creases plus hairline cracks;
  - lit by the same raking key light from the top left.
- **Falling drops:** glossy spheres that stretch as they fall, plus a shadow ring that tightens to the landing point. On impact the splash grows from the pool outward over about 150 ms; rays shoot out and droplets land last. A tiny screen shake plays unless reduce motion is on.
- **Caps and fallbacks** (`ink/caps.mjs`; the probe renders to one test texel at startup, which is a renderer self-check, not gameplay):
  1. WebGL2 with a renderable half float: full path.
  2. WebGL2 without one: RGBA8-packed thickness, same look.
  3. No WebGL2: a 2D canvas path. Ink is drawn from the CPU coverage grid upscaled, plus each splash's balls as glossy sprites; same gameplay.
- **Quality tiers (`config/quality.mjs`, in engine-style BUDGETS form):**

  | tier | ink field | paper tex | dpr cap | fx (strip reflection, halo blur) |
  | --- | --- | --- | --- | --- |
  | `low` | 270×585 | 256² | 1.0 | off |
  | `medium` | 390×845 | 256² | 1.5 | on |
  | `high` | 585×1266 | 512² | 2.0 | on |

  - The start tier comes from 3D_engine `budget.js` `isPhone()`: phone → medium, desktop → high.
  - Auto-drop when frame time stays above 1000/45 ms for 2 s; auto-raise once after 10 s below 1000/58 ms. Settings can override with auto / low / medium / high.
- **GPU memory:** `ink/memory.mjs` sums each render target (w × h × bytes × ping-pong) plus the paper texture. It logs `{tier, mb}` at startup and on every tier change, and shows it in `?debug=1`. Estimate for high: about 4 targets × 585×1266 × 8 B ≈ 24 MB. The canvas back buffer at dpr 2 matters more, so it's capped per tier.
- **From 3D_engine:** copy only `src/budget.js` into `src/ink/vendor_engine/`, with a header naming source commit `bebef2b`. three stays pinned at 0.160.0.

## 5. Port shape (move into 3D_engine later; never without asking J)
- Follow look_deeper's pattern: its own folder, and a header saying "kept separate so it can move into 3D_engine as-is".
- `src/ink/` imports only `three` and its own files.
- Interface: `createInkLayer(renderer, { width, height, creaseField, tier, config }) → { stamp(balls), clean(x,y,r,amount), setTier(t), step(dt), mesh, memoryMB(), dispose() }`.
- Plain ESM `.mjs` with JSDoc. Settings live in an `INK` object; budgets in `INK_BUDGETS { phone, desktop }`.

## 6. Config is data
Every number lives in `src/config/*.mjs`:
- drop types and their splash-pattern params (ray count and length, droplet count, pool size, scale);
- per-wave multipliers and the wave lists (time, type, count, spacing, landing area);
- blotter stats per tier (circle radius, travel speed, pad size, absorb_rate, hold, XP cost), `lifetime_s` (7), cooldowns, `max_active`;
- `xp_per_volume`, ability numbers, `lose_below`, star thresholds;
- creep, dry and coverage grid settings, stain toggles, quality tiers.

Names are lowercase_with_underscores.

## 7. Tests (node --test; CI runs `npm test`)
- `headless_wave.test.mjs`: seed 1234, sheet 1, a fixed script of blotter drops (time, type, x, y) and upgrades, wave 1 played to the end. Assert the exact clean %, XP, catches, splash-throughs and final tick: twice in one run, and against a stored expectation.
- Splash generator: same seed → identical balls; scaled splashes keep the same pattern (positions scale exactly); one splash's coverage at the default scale stays within 2–6%; 10 splashes with no cleaners leave the sheet below 100% inked (it never fully blots).
- Momentum: momentum ≤ hold → caught; above hold → splashes through at the reduced rate; overlapping holds add; `still` stops creep and dry; `lift` clears stains.
- Blotters: each disappears at exactly 7 s; it follows its circle (its position at time t matches the formula); a wide upgrade grows the radius but not the speed, and a quick upgrade grows the speed but not the radius; XP earned equals the volume blotted times `xp_per_volume`; an upgrade fails without enough XP; the cooldown and `max_active` hold.
- Rules: clean % below `lose_below` → `lost`; all waves done → `won` with the right stars; each stain toggle does its job only when on.
- Telegraph: every impact lands at its ring's centre, `drops.telegraph_s` ahead (±1 tick).
- `memory.mjs`: the MB per tier matches the formula.
- Build: `dist/page.html` has no external URLs (the sprint site check also runs in CI).
- Browser smoke (local, before the PR; Chromium at 390×844): loads to a playable sheet with zero console errors; one placement and one wave work. Repeat with WebGL2 disabled. Take a grayscale screenshot of all 5 drop types and attach it to the PR.

## 8. Done
1. A fresh load at 390×844 reaches a playable sheet with zero console errors, here and on J's iPhone (artifact UAT).
2. Drops land where their ring showed, as big sprawling splashes in the approved look, and 5–10 can be on the sheet without blotting it out.
3. Cleaned ink visibly clears within about 1 s; ink with momentum over a cleaner's hold visibly pushes through.
4. Clean % and the flower track the CPU grid. Below `lose_below` → loss screen; all waves → win with stars.
5. All 5 drop types can be told apart in grayscale.
6. Frame time and GPU MB per tier are logged, and the tier drops automatically under load.
7. The headless fixed-seed wave test passes and gives the same result every run.
8. Shipped via ship-pr on the sprint_template path, and the day landed (`check_day.py` OK) before midnight ET Dec 14.

## 9. Depth (scored with app_builder's rubric, warn-only; none of the "later" column is in v1 without J's OK)
| pillar | v1 | later |
| --- | --- | --- |
| mastery | 2 | reading splash patterns, cleaner placement, ability timing; later: per-sheet par clean % |
| open_loop | 1 | stars to beat; later: the next sheet's teaser |
| progression | 1 | 1 sheet; later: 8–12 sheets on different papers (rice, cold-press, card) that change creep and dry |
| ownership | 1 | **the end-of-round sheet is a unique ink painting**; v1 shows it on the win screen; later: a gallery that saves each one |
| consequence | 2 | where you place, and stains setting while you were busy elsewhere |
| runway | 1 | 10 hand-made waves; later: an endless seeded mode and a wave generator |
| habit | 0 | later: a daily seeded sheet, the same for everyone |
| stories | 1 | near-loss saves; later: replay a round from its seed |
| social | 0 | later: share your painting or the daily seed |
| **total** | **9** | below the ship bar of 14; the gallery is the cheapest real gain |

## 10. Open items for J
- J's last Opus input (2026-12-13) settled the cleaners: 2 blotters, 7 s life, upgrades bought with XP. Not answered, so build as written: abilities `still` and `lift`, ink drying into stains, lose below 40%, stars at 60 / 75 / 90. All of them are in config.
- J: no time or tokens for a long test cycle. Keep testing to the automated tests, one Chromium smoke run, and J's iPhone artifact check.
- Tags defaulted to `[3d, mobile]`.
- Repo settings checklist (links posted in chat).
