import { test } from 'node:test';
import assert from 'node:assert';
import { createWorld } from '../src/game/world.mjs';
import { createCoverage } from '../src/game/coverage.mjs';
import { makeSplash } from '../src/game/splash.mjs';
import { rng } from '../src/game/rng.mjs';
import { DROPS } from '../src/config/drops.mjs';
import { BLOTTERS } from '../src/config/blotters.mjs';
import { INK, RULES, SHEET } from '../src/config/rules.mjs';
import { memoryMB } from '../src/ink/memory.mjs';

// Play wave 1 headless from a fixed seed with a scripted player: drop a blotter on the inkiest spot every 2 s.
function playWave1(seed = 1234) {
  const w = createWorld({ seed });
  const end = w.waveEnds[0] + 60 * 3;
  while (w.tick < end && w.status === 'playing') {
    w.step();
    if (w.tick % 120 === 0) {
      const c = w.cov; let best = null, bs = 0;
      for (let y = 100; y < SHEET.h - 100; y += 40) for (let x = 60; x < SHEET.w - 60; x += 40) {
        let s = 0; for (let dy = -30; dy <= 30; dy += 10) for (let dx = -30; dx <= 30; dx += 10) { const k = (y + dy) * c.w + x + dx; if (c.F[k] > INK.threshold && c.D[k] > 51) s++; }
        if (s > bs) { bs = s; best = { x, y }; }
      }
      if (best) w.place(w.tick % 240 === 0 ? 'wide' : 'quick', best.x, best.y);
    }
  }
  return { tick: w.tick, clean: w.clean(), xp: w.xp, impacts: w.stats.impacts, placed: w.stats.placed, status: w.status, wave: w.wave };
}

test('a full wave from a fixed seed gives the same outcome every time', () => {
  const a = playWave1(), b = playWave1();
  assert.deepStrictEqual(a, b);
  assert.equal(a.impacts, 4);
  assert.ok(a.placed > 0 && a.xp > 0, 'the player soaked some ink');
  assert.ok(a.clean > 0.9 && a.clean < 1, `clean ${a.clean}`);
  const c = playWave1(99);
  assert.notDeepStrictEqual(a, c, 'another seed plays differently');
});

test('splash generator: same seed, same balls; scaling keeps the pattern', () => {
  const t = DROPS.types.blot;
  const s1 = makeSplash(rng(7), t, 400, 800, 90, 0.3), s2 = makeSplash(rng(7), t, 400, 800, 90, 0.3);
  assert.deepStrictEqual(s1, s2);
  const big = makeSplash(rng(7), t, 0, 0, 100, 0.3), small = makeSplash(rng(7), t, 0, 0, 50, 0.3);
  assert.equal(big.length, small.length);
  for (let i = 0; i < 40; i++) { assert.ok(Math.abs(big[i][0] / 2 - small[i][0]) < 1e-9); assert.ok(Math.abs(big[i][1] / 2 - small[i][1]) < 1e-9); }
});

test('one splash covers a few percent; ten never blot out the sheet', () => {
  const cov = createCoverage(); const R = rng(3);
  const b = makeSplash(R, DROPS.types.blot, 390, 844, DROPS.types.blot.size, 0.5);
  for (const [x, y, r] of b) cov.stamp(x, y, r);
  const one = 1 - cov.cleanFraction;
  assert.ok(one > 0.01 && one < 0.08, `one splash ${one}`);
  for (let k = 0; k < 9; k++) { const bb = makeSplash(R, DROPS.types.blot, R.range(120, 660), R.range(200, 1500), DROPS.types.blot.size, R.range(-3, 3)); for (const [x, y, r] of bb) cov.stamp(x, y, r); }
  assert.ok(cov.cleanFraction > 0.5, `ten splashes leave ${cov.cleanFraction} clean`);
});

test('blotting fades pigment in place (black -> grey -> paper) without changing the ink shape', () => {
  const cov = createCoverage(200, 200);
  cov.stamp(100, 100, 10);
  const k = 100 * 200 + 100, F0 = cov.F[k];
  assert.equal(cov.D[k], 255);
  const before = cov.inkedCells; assert.ok(before > 0);
  cov.cleanDisc(100, 100, 30, () => 0.4); assert.ok(cov.D[k] < 255 && cov.D[k] > 0, 'grey');
  assert.equal(cov.F[k], F0, 'shape unchanged');
  for (let i = 0; i < 5; i++) cov.cleanDisc(100, 100, 30, () => 0.4);
  assert.equal(cov.D[k], 0); assert.equal(cov.inkedCells, 0); assert.equal(cov.cleanFraction, 1);
});

test('soaked ink leaves a ghost that counts as clean', () => {
  const cov = createCoverage(200, 200);
  cov.stamp(100, 100, 10); cov.soakStep(255);
  const k = 100 * 200 + 100;
  for (let i = 0; i < 10; i++) cov.cleanDisc(100, 100, 30, () => 1, INK.soak.ghost_floor);
  assert.equal(cov.D[k], Math.round(INK.soak.ghost_floor * 255));
  assert.equal(cov.inkedCells, 0);
});

test('blotters: circle path, 7 s life, upgrades change radius or speed only', () => {
  const w = createWorld({ seed: 5 });
  w.xp = 1000;
  assert.equal(w.place('wide', 300, 600), 'ok');
  const b = w.blotters[0];
  for (let i = 0; i < 30; i++) { w.step(); assert.ok(Math.abs(Math.hypot(b.x - 300, b.y - 600) - b.orbit) < 1e-6); }
  for (let i = 30; i < 60 * BLOTTERS.lifetime_s; i++) w.step();
  assert.equal(w.blotters.length, 0, 'gone after exactly 7 s');
  const t0 = BLOTTERS.types.wide.tiers[0], q0 = BLOTTERS.types.quick.tiers[0];
  assert.equal(w.upgrade('wide'), 'ok'); assert.equal(w.upgrade('quick'), 'ok');
  w.cooldown.wide = 0; w.cooldown.quick = 0;
  w.place('wide', 400, 800); w.place('quick', 200, 400);
  const [wb, qb] = w.blotters;
  assert.ok(wb.orbit > t0.orbit && wb.speed === t0.speed);
  assert.ok(qb.speed > q0.speed && qb.orbit === q0.orbit);
  const poor = createWorld({ seed: 5 }); assert.equal(poor.upgrade('wide'), 'xp');
});

test('placing obeys the cooldown and the cap', () => {
  const w = createWorld({ seed: 5 });
  assert.equal(w.place('wide', 300, 600), 'ok');
  assert.equal(w.place('wide', 300, 600), 'cooldown');
  w.place('quick', 300, 900); w.cooldown.wide = 0; w.place('wide', 500, 900);
  w.cooldown.quick = 0;
  assert.equal(w.place('quick', 300, 300), 'full');
});

test('losing below the line, and the drop telegraph leads impact', () => {
  const w = createWorld({ seed: 11 });
  const tele = new Map();
  while (w.status === 'playing' && w.tick < 60 * 600) { w.step(); for (const e of w.drain()) { if (e.type === 'telegraph') tele.set(e.id, e); if (e.type === 'impact') { const t = tele.get(e.id); assert.equal(e.tick - t.tick, RULES.telegraph_s * 60); assert.equal(e.x, t.x); assert.equal(e.y, t.y); } } }
  assert.equal(w.status, 'lost', 'with no blotters the ink wins');
  assert.ok(w.clean() < RULES.lose_below);
});

test('gpu memory per tier matches its formula', () => {
  const m = memoryMB({ sheetW: 780, sheetH: 1688, paperScale: 0.5, dpr: 2, cssW: 390, cssH: 844 });
  assert.equal(m.ink, Math.round(780 * 1688 * 4 / 1048576 * 100) / 100);
  assert.equal(m.back, Math.round(780 * 1688 * 8 / 1048576 * 100) / 100);
});

test('clean counter matches a full recount with fractional fade steps', () => {
  const c = createCoverage(780, 1688);
  for (const [x, y, r] of makeSplash(rng(7), DROPS.types.blot, 390, 800, 90, 0)) c.stamp(x, y, r);
  for (let i = 0; i < 2000; i++) c.cleanDisc(390, 800, 400, () => 0.9 / 60, 0);
  let n = 0;
  for (let y = 0; y < 1688; y++) for (let x = 0; x < 780; x++) if (c.inkedAt(x, y)) n++;
  assert.equal(c.inkedCells, n);
});
