#!/usr/bin/env node
// Build Ink Blot as one self-contained page: dist/page.html (CSS and JS inlined, nothing fetched at runtime).
//   node scripts/build.mjs
import { build as esbuild } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const EXTERNAL = /<(script|link|img|iframe)\b[^>]*\b(src|href)\s*=\s*["']?(https?:)?\/\//i;
export async function build(root) {
  const res = await esbuild({ entryPoints: [join(root, 'src/main.mjs')], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none' });
  const script = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const css = readFileSync(join(root, 'src/style.css'), 'utf8').trim();
  const html = readFileSync(join(root, 'src/page.html'), 'utf8').replace('/*STYLE*/', () => css).replace('/*SCRIPT*/', () => script);
  if (EXTERNAL.test(html) || /@import|url\(\s*["']?https?:/i.test(html)) throw new Error('page loads something from another origin');
  const out = join(root, 'dist/page.html'); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, html);
  return out;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  console.log('built:', await build(root));
}
