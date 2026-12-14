// The game rules: pure, deterministic, no DOM or renderer. Fixed 1/60 s ticks.
import { rng } from './rng.mjs';
import { makeSplash } from './splash.mjs';
import { createCoverage } from './coverage.mjs';
import { SHEET, INK, RULES, ECONOMY, ABILITIES, STAIN } from '../config/rules.mjs';
import { BLOTTERS } from '../config/blotters.mjs';
import { DROPS } from '../config/drops.mjs';
import { WAVES } from '../config/waves.mjs';

const HZ = RULES.tick_hz;
const ticks = (s) => Math.round(s * HZ);

export function createWorld(opts = {}) {
  const seed = opts.seed ?? RULES.seed;
  const R = rng(seed);
  const cov = opts.coverage ?? createCoverage();
  const soakInc = () => 255 * INK.soak.every_ticks / ticks(INK.soak.seconds);
  const w = {
    seed, cov, tick: 0, wetClock: 0, status: 'playing', stars: 0,
    xp: RULES.start_xp, wave: 0, drops: [], blotters: [], marks: [], events: [], nextId: 1,
    tiers: { wide: 0, quick: 0 }, cooldown: { wide: 0, quick: 0, still: 0, lift: 0 }, still: 0,
    stats: { catches: 0, soaked: 0, impacts: 0, placed: 0 },
    clean: () => cov.cleanFraction,
  };
  // --- schedule: every drop of every wave, with an impact tick and a landing point ---
  const schedule = [];
  let t = ticks(2.5);
  const waveEnds = [];
  WAVES.list.forEach((wave, wi) => {
    const items = [];
    for (const [type, count, gap] of wave) for (let k = 0; k < count; k++) items.push({ type, gap });
    // deterministic shuffle so types mix
    for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
    for (const it of items) {
      schedule.push({ wave: wi + 1, type: it.type, tick: t, x: R.range(WAVES.margin, SHEET.w - WAVES.margin), y: R.range(WAVES.margin + 100, SHEET.h - WAVES.margin - 180), dir: R.range(-Math.PI, Math.PI), seed: Math.floor(R() * 2 ** 31) });
      t += ticks(it.gap);
    }
    waveEnds.push(t); t += ticks(WAVES.between_s);
  });
  w.schedule = schedule; w.waveEnds = waveEnds; w.totalWaves = WAVES.list.length;
  let cursor = 0;
  const ev = (type, data) => w.events.push({ type, tick: w.tick, ...data });

  const tier = (kind) => BLOTTERS.types[kind].tiers[w.tiers[kind]];
  w.activeBlotters = () => w.blotters.length;
  w.canPlace = (kind, x, y) => {
    if (w.status !== 'playing') return 'over';
    if (w.cooldown[kind] > 0) return 'cooldown';
    if (w.blotters.length >= BLOTTERS.max_active) return 'full';
    if (STAIN.blocks_placement) for (const m of w.marks) if (Math.hypot(x - m.x, y - m.y) < m.r) return 'stain';
    return 'ok';
  };
  w.place = (kind, x, y) => {
    const why = w.canPlace(kind, x, y);
    if (why !== 'ok') return why;
    const tr = tier(kind);
    const b = { id: w.nextId++, kind, cx: x, cy: y, orbit: tr.orbit, speed: tr.speed, absorb: tr.absorb, theta: R() * Math.PI * 2, life: ticks(BLOTTERS.lifetime_s), maxLife: ticks(BLOTTERS.lifetime_s), x, y };
    b.x = x + Math.cos(b.theta) * b.orbit; b.y = y + Math.sin(b.theta) * b.orbit;
    w.blotters.push(b); w.cooldown[kind] = ticks(BLOTTERS.place_cooldown_s); w.stats.placed++;
    ev('place', { id: b.id, kind });
    return 'ok';
  };
  w.upgradeCost = (kind) => { const tr = BLOTTERS.types[kind].tiers[w.tiers[kind] + 1]; return tr ? tr.cost : null; };
  w.upgrade = (kind) => {
    const c = w.upgradeCost(kind);
    if (c === null) return 'max';
    if (w.xp < c) return 'xp';
    w.xp -= c; w.tiers[kind]++; ev('upgrade', { kind, tier: w.tiers[kind] });
    return 'ok';
  };
  w.useAbility = (name, x, y) => {
    if (w.status !== 'playing' || w.cooldown[name] > 0) return 'cooldown';
    if (name === 'still') { w.still = ticks(ABILITIES.still.duration_s); w.cooldown.still = ticks(ABILITIES.still.cooldown_s); ev('still', {}); return 'ok'; }
    if (name === 'lift') {
      cov.clearDisc(x, y, ABILITIES.lift.radius); w.cooldown.lift = ticks(ABILITIES.lift.cooldown_s); ev('lift', { x, y, r: ABILITIES.lift.radius }); return 'ok';
    }
    return 'unknown';
  };

  // impacts stamp over several ticks so the splash grows out (pool first, droplets last)
  const stampJobs = [];
  const impact = (d) => {
    const type = DROPS.types[d.type];
    const sr = rng(d.seed);
    const size = type.size * (1 + (sr() - 0.5) * 2 * DROPS.size_jitter);
    const balls = makeSplash(sr, type, d.x, d.y, size, d.dir);
    stampJobs.push({ balls, at: 0, per: Math.ceil(balls.length / INK.stamp_chunks), type: d.type, x: d.x, y: d.y, size });
    w.stats.impacts++;
    if (d.type === 'stain') w.marks.push({ x: d.x, y: d.y, r: size * 1.1, born: w.tick });
    ev('impact', { id: d.id, type: d.type, x: d.x, y: d.y, size, dir: d.dir });
  };

  w.step = () => {
    if (w.status !== 'playing') return;
    w.tick++;
    if (w.still > 0) w.still--; else w.wetClock++;
    cov.setWetClock(w.wetClock);
    if (INK.soak.enabled && w.still === 0 && w.tick % INK.soak.every_ticks === 0) cov.soakStep(soakInc());
    for (const k of Object.keys(w.cooldown)) if (w.cooldown[k] > 0) w.cooldown[k]--;
    // spawn and land drops
    while (cursor < schedule.length && schedule[cursor].tick - ticks(RULES.telegraph_s) <= w.tick) {
      const s = schedule[cursor++];
      w.drops.push({ id: w.nextId++, type: s.type, x: s.x, y: s.y, dir: s.dir, seed: s.seed, land: s.tick, wave: s.wave });
      ev('telegraph', { id: w.drops[w.drops.length - 1].id, x: s.x, y: s.y, type: s.type });
    }
    for (let i = w.drops.length - 1; i >= 0; i--) if (w.drops[i].land <= w.tick) { impact(w.drops[i]); w.drops.splice(i, 1); }
    // stamp jobs
    for (let i = stampJobs.length - 1; i >= 0; i--) {
      const j = stampJobs[i], end = Math.min(j.balls.length, j.at + j.per);
      for (let k = j.at; k < end; k++) { const b = j.balls[k]; cov.stamp(b[0], b[1], b[2]); }
      j.at = end; if (end >= j.balls.length) stampJobs.splice(i, 1);
    }
    // blotters
    const dt = 1 / HZ;
    for (let i = w.blotters.length - 1; i >= 0; i--) {
      const b = w.blotters[i], bt = BLOTTERS.types[b.kind];
      let spd = b.speed;
      if (STAIN.slows_blotters) for (const m of w.marks) if (Math.hypot(b.x - m.x, b.y - m.y) < m.r) { spd *= STAIN.slow_mult; break; }
      b.theta += (spd / b.orbit) * dt;
      b.x = b.cx + Math.cos(b.theta) * b.orbit; b.y = b.cy + Math.sin(b.theta) * b.orbit;
      const soaked = cov.cleanDisc(b.x, b.y, bt.pad_radius, (v, k) => {
        const push = v * BLOTTERS.push_scale;
        let eff = b.absorb * dt;
        if (push > bt.hold) eff *= Math.pow(bt.hold / push, BLOTTERS.falloff);
        if (INK.soak.enabled) eff *= 1 - cov.soakAt(k) * (1 - INK.soak.absorb_mult);
        return eff;
      }, INK.soak.enabled ? INK.soak.ghost_floor : 0);
      if (soaked > 0) { w.xp += soaked * ECONOMY.xp_per_volume; w.stats.soaked += soaked; }
      b.life--;
      if (b.life <= 0) { ev('lift_off', { id: b.id, x: b.x, y: b.y, kind: b.kind }); w.blotters.splice(i, 1); }
    }
    // marks go once the ink under their centre is cleaned
    if (w.tick % 30 === 0) w.marks = w.marks.filter((m) => w.tick - m.born < 60 || cov.valueAt(m.x, m.y) > INK.threshold || cov.valueAt(m.x + m.r * 0.9, m.y) > INK.threshold);
    // wave counter
    let wv = 0; while (wv < waveEnds.length && schedule.length && w.tick > schedule.find((s) => s.wave === wv + 1).tick - ticks(RULES.telegraph_s)) wv++;
    if (wv !== w.wave) { w.wave = wv; ev('wave', { wave: wv }); }
    // end
    if (w.clean() < RULES.lose_below) { w.status = 'lost'; ev('end', { status: 'lost' }); }
    else if (cursor >= schedule.length && w.drops.length === 0 && stampJobs.length === 0 && w.tick > waveEnds[waveEnds.length - 1]) {
      w.status = 'won'; const c = w.clean(); w.stars = RULES.stars.filter((s) => c >= s).length; ev('end', { status: 'won', stars: w.stars });
    }
  };
  w.drain = () => { const e = w.events; w.events = []; return e; };
  w.progress = () => ({ tick: w.tick, wave: w.wave, status: w.status });
  return w;
}
