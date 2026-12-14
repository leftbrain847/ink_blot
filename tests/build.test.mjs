import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build, EXTERNAL } from '../scripts/build.mjs';

test('the page builds as one self-contained file with nothing from other origins', async () => {
  const out = await build(resolve(import.meta.dirname, '..'));
  const html = readFileSync(out, 'utf8');
  assert.ok(html.startsWith('<!doctype html>'));
  assert.ok(!EXTERNAL.test(html));
  assert.ok(!/fonts\.googleapis|fonts\.gstatic|@font-face/i.test(html), 'system fonts only');
  assert.ok(!/sprint-public/i.test(html), 'the source page never carries the public tag');
  assert.ok(!/<script[^>]+src=/i.test(html));
});
