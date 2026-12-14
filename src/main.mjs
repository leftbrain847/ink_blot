import { createWorld } from './game/world.mjs';
import { createCoverage } from './game/coverage.mjs';
import { SHEET, INK, RULES, ABILITIES, STAIN } from './config/rules.mjs';
import { BLOTTERS } from './config/blotters.mjs';
import { QUALITY } from './config/quality.mjs';
import { probeCaps } from './ink/caps.mjs';
import { memoryMB } from './ink/memory.mjs';
import { createInkLayer } from './ink/layer.mjs';
import { createFallbackLayer } from './ink/fallback.mjs';
import { isPhone } from './ink/vendor_engine/budget.js';
import { drawOverlay } from './view/overlay.mjs';

const $ = (id) => document.getElementById(id);
const qs = new URLSearchParams(location.search);
if (qs.get('soak') === '0') INK.soak.enabled = false;
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('ink_blot.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('ink_blot.' + k, JSON.stringify(v)); } catch {} } };
const settings = Object.assign({ quality: 'auto', soak: INK.soak.enabled, block: STAIN.blocks_placement, slow: STAIN.slows_blotters, motion: false, debug: qs.get('debug') === '1' }, store.get('settings', {}));
if (qs.get('soak') === '0') settings.soak = false;
INK.soak.enabled = settings.soak; STAIN.blocks_placement = settings.block; STAIN.slows_blotters = settings.slow;

const caps = probeCaps();
const errors = []; addEventListener('error', (e) => errors.push(String(e.message))); 
const phone = isPhone();
let tier = settings.quality === 'auto' ? QUALITY.start[phone ? 'phone' : 'desktop'] : settings.quality;
if (!caps.webgl2) tier = 'low';

let world = null, cov = null, layer = null, fx2d = null, creases = [];
const gl = $('gl'), fx = $('fx'), app = $('app'), fxctx = fx.getContext('2d');
let cssW = 0, cssH = 0, selected = 'wide', liftArmed = false, pointer = { x: 0, y: 0 }, speed = 1, paused = true, started = false, acc = 0;

function randomCreases() { // 0 to max_creases, random placement and angle
  const n = Math.floor(Math.random() * (SHEET.max_creases + 1)), out = [];
  for (let i = 0; i < n; i++) out.push({ x: 120 + Math.random() * (SHEET.w - 240), y: 160 + Math.random() * (SHEET.h - 320), a: Math.random() * Math.PI });
  return out;
}
function newGame() {
  cov = createCoverage();
  INK.soak.enabled = settings.soak;
  world = createWorld({ coverage: cov });
  creases = randomCreases();
  if (layer) { layer.dispose?.(); layer = null; }
  const old = $('gl'); const canvas = old.cloneNode(false); old.replaceWith(canvas); canvas.id = 'gl';
  layer = caps.webgl2 ? createInkLayer(canvas, { sheetW: SHEET.w, sheetH: SHEET.h, bytes: cov.bytes, budgets: QUALITY.budgets, tier }) : createFallbackLayer(canvas, { sheetW: SHEET.w, sheetH: SHEET.h, bytes: cov.bytes });
  measure(); layer.setSoak(settings.soak); layer.setTier(tier, cssW, cssH); layer.bakePaper(creases);
  logTiers();
}
function measure() { const r = app.getBoundingClientRect(); cssW = Math.max(1, Math.round(r.width)); cssH = Math.max(1, Math.round(r.height)); const d = Math.min(devicePixelRatio || 1, QUALITY.budgets[tier].dpr); fx.width = Math.round(cssW * d); fx.height = Math.round(cssH * d); }
addEventListener('resize', () => { if (!layer) return; measure(); layer.resize(cssW, cssH); });

function logTiers() { // GPU memory per quality tier, to the console
  const rows = QUALITY.tiers.map((t) => ({ tier: t, ...memoryMB({ sheetW: SHEET.w, sheetH: SHEET.h, paperScale: QUALITY.budgets[t].paper, dpr: Math.min(devicePixelRatio || 1, QUALITY.budgets[t].dpr), cssW, cssH }) }));
  console.info('[ink_blot] caps', JSON.stringify(caps), 'tier', tier, 'phone', phone); console.info('[ink_blot] gpu_mb_per_tier', JSON.stringify(rows));
}

// ---- HUD ----
const lbl = (k) => world.upgradeCost(k) === null ? 'max' : `↑ ${world.upgradeCost(k)} xp`;
function hud() {
  $('wave').textContent = `${Math.max(1, world.wave)}/${world.totalWaves}`; $('xp').textContent = Math.floor(world.xp);
  $('clean').textContent = Math.round(world.clean() * 100) + '%';
  for (const k of ['wide', 'quick']) { $('b_' + k).classList.toggle('sel', selected === k && !liftArmed); $('b_' + k).classList.toggle('cool', world.cooldown[k] > 0 || world.blotters.length >= BLOTTERS.max_active); $('u_' + k).textContent = lbl(k); $('u_' + k).disabled = world.upgradeCost(k) === null || world.xp < world.upgradeCost(k); }
  $('a_still').classList.toggle('cool', world.cooldown.still > 0); $('a_lift').classList.toggle('cool', world.cooldown.lift > 0); $('a_lift').classList.toggle('armed', liftArmed);
}
for (const k of ['wide', 'quick']) { $('b_' + k).onclick = () => { selected = k; liftArmed = false; }; $('u_' + k).onclick = () => world.upgrade(k); }
$('a_still').onclick = () => world.useAbility('still');
$('a_lift').onclick = () => { if (world.cooldown.lift <= 0) liftArmed = !liftArmed; };
$('speed').onclick = () => { speed = speed === 1 ? 2 : 1; $('speed').textContent = '×' + speed; };
$('pause').onclick = () => { paused = !paused; $('pause').textContent = paused ? '▶' : '❙❙'; };
function toSheet(e) { const r = app.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * SHEET.w, y: (e.clientY - r.top) / r.height * SHEET.h }; }
$('sheet').addEventListener('pointermove', (e) => { pointer = toSheet(e); });
$('sheet').addEventListener('pointerdown', (e) => {
  if (!started || paused || world.status !== 'playing') return;
  const p = toSheet(e); pointer = p;
  if (liftArmed) { if (world.useAbility('lift', p.x, p.y) === 'ok') liftArmed = false; return; }
  world.place(selected, p.x, p.y);
});

// ---- settings ----
const panel = $('panel');
const sync = () => { $('s_quality').value = settings.quality; $('s_soak').checked = settings.soak; $('s_block').checked = settings.block; $('s_slow').checked = settings.slow; $('s_motion').checked = settings.motion; $('s_debug').checked = settings.debug; $('debug').hidden = !settings.debug; };
$('gear').onclick = () => { panel.hidden = !panel.hidden; sync(); };
$('s_close').onclick = () => { panel.hidden = true; };
const bind = (id, key, apply) => { $(id).onchange = (e) => { settings[key] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; store.set('settings', settings); apply?.(); sync(); }; };
bind('s_quality', 'quality', () => { tier = settings.quality === 'auto' ? QUALITY.start[phone ? 'phone' : 'desktop'] : settings.quality; if (!caps.webgl2) tier = 'low'; measure(); layer.setTier(tier, cssW, cssH); });
bind('s_soak', 'soak', () => { INK.soak.enabled = settings.soak; layer.setSoak(settings.soak); });
bind('s_block', 'block', () => { STAIN.blocks_placement = settings.block; });
bind('s_slow', 'slow', () => { STAIN.slows_blotters = settings.slow; });
bind('s_motion', 'motion'); bind('s_debug', 'debug');

// ---- cards ----
function card(title, sub, go) { $('c_title').textContent = title; $('c_sub').textContent = sub; $('c_go').textContent = go; $('card').hidden = false; }
$('c_go').onclick = () => { $('card').hidden = true; if (!started || world.status !== 'playing') { newGame(); } started = true; paused = false; $('pause').textContent = '❙❙'; };
function showEnd() {
  const best = store.get('best', 0);
  if (world.status === 'won') { store.set('best', Math.max(best, world.stars)); card('Sheet kept clean', `${Math.round(world.clean() * 100)}% clean · ${'★'.repeat(world.stars)}${'☆'.repeat(3 - world.stars)}`, 'Play again'); }
  else card('Too much ink', `The sheet is only ${Math.round(world.clean() * 100)}% clean.`, 'Try again');
}

// ---- loop ----
let last = performance.now(), slow = 0, fast = 0, raised = false, fps = 60, stepsDt = 1000 / RULES.tick_hz;
function frame(now) {
  const dt = Math.min(100, now - last); last = now;
  fps = fps * 0.9 + (1000 / Math.max(1, dt)) * 0.1;
  if (started && !paused && world.status === 'playing') {
    acc += dt * speed; let n = 0;
    while (acc >= stepsDt && n < 6) { world.step(); acc -= stepsDt; n++; }
    if (n === 6) acc = 0;
    if (world.status !== 'playing') showEnd();
  }
  if (world) {
    const discs = world.blotters.map((b) => { const bt = BLOTTERS.types[b.kind]; const fade = RULES.tick_hz * 0.7; return { x: b.x, y: b.y, r: bt.pad_radius, alpha: Math.min(1, b.life / fade), tone: b.kind === 'wide' ? 1 : 0.92 }; });
    layer.draw(discs, { clouding: Math.min(0.12, (1 - world.clean()) * 0.18), inkDirty: cov.dirty }); cov.markClean();
    drawOverlay(fxctx, fx.width / SHEET.w, world, { liftArmed, pointer, liftR: ABILITIES.lift.radius });
    hud();
  }
  // frame-time governor: drop a tier when slow, raise once when fast
  if (started && !paused && settings.quality === 'auto' && caps.webgl2) {
    const ms = dt; if (ms > QUALITY.drop_ms) { slow += ms; fast = 0; } else if (ms < QUALITY.raise_ms) { fast += ms; slow = 0; } else { slow = 0; fast = 0; }
    const i = QUALITY.tiers.indexOf(tier);
    if (slow > QUALITY.drop_after_s * 1000 && i > 0) { tier = QUALITY.tiers[i - 1]; slow = 0; measure(); layer.setTier(tier, cssW, cssH); console.info('[ink_blot] tier down', tier, 'frame_ms', ms.toFixed(1)); }
    else if (fast > QUALITY.raise_after_s * 1000 && !raised && i < QUALITY.tiers.length - 1) { tier = QUALITY.tiers[i + 1]; raised = true; fast = 0; measure(); layer.setTier(tier, cssW, cssH); console.info('[ink_blot] tier up', tier); }
  }
  if (settings.debug && world) $('debug').textContent = `tier ${tier} dpr ${layer.state.dpr?.toFixed?.(2)}\nwebgl2 ${caps.webgl2} ${caps.renderer}\nfps ${fps.toFixed(0)}  tick ${world.tick}\nclean ${(world.clean() * 100).toFixed(1)}%  xp ${world.xp.toFixed(0)}\nsoak ${settings.soak}  creases ${creases.length}\nerrors ${errors.length} ${errors.slice(-2).join(' | ')}`;
  requestAnimationFrame(frame);
}
newGame(); sync();
card('Ink Blot', 'Ink splashes land on the sheet. Tap to drop a stone blotter; it circles and soaks up ink for 7 seconds. Keep the sheet clean.', 'Start');
window.__ink = { get world() { return world; }, get layer() { return layer; }, caps, settings };
requestAnimationFrame(frame);
