// S27 / T28 — Audits a build made for a sub-path deploy (GitHub Pages project site).
// Named *.mjs (not *.test.mjs) so Playwright does not collect it; run it with `npm run test:base`.
// Run after: MSYS_NO_PATHCONV=1 BASE=/digesty/ npm run build
// Usage:     npm run test:base
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const BASE = '/digesty/';
const dist = resolve('dist');

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return htmlFiles(full);
    return name.endsWith('.html') ? [full] : [];
  });
}

/** Internal URLs: href/src/srcset entries and meta-refresh targets that are not external or fragments. */
function internalRefs(html) {
  const refs = [];
  for (const [, attr, value] of html.matchAll(/\s(href|src)="([^"]*)"/g)) refs.push({ attr, value });
  for (const [, value] of html.matchAll(/\ssrcset="([^"]*)"/g)) {
    for (const part of value.split(',')) refs.push({ attr: 'srcset', value: part.trim().split(/\s+/)[0] });
  }
  for (const [, value] of html.matchAll(/http-equiv="refresh"[^>]*content="[^"]*url=([^"]+)"/gi)) refs.push({ attr: 'refresh', value });
  return refs.filter(({ value }) => value && !/^(https?:|mailto:|tel:|data:|#|javascript:)/i.test(value));
}

function resolvesInDist(pathname) {
  const clean = decodeURIComponent(pathname.slice(BASE.length - 1)).replace(/[?#].*$/, '');
  const candidates = [clean, join(clean, 'index.html'), `${clean.replace(/\/$/, '')}.html`];
  return candidates.some((candidate) => existsSync(join(dist, candidate)) && statSync(join(dist, candidate)).isFile() || existsSync(join(dist, candidate, 'index.html')));
}

test('dist exists (build with BASE=/digesty/ first)', () => {
  assert.ok(existsSync(join(dist, 'index.html')), 'dist/index.html missing — run the BASE build first');
});

test('every internal link, asset and redirect stays under the deploy base and exists', () => {
  const problems = [];
  for (const file of htmlFiles(dist)) {
    const html = readFileSync(file, 'utf8');
    for (const { attr, value } of internalRefs(html)) {
      const pathname = value.split(/[?#]/)[0];
      if (!pathname.startsWith(BASE)) problems.push(`${file.slice(dist.length)}: ${attr}="${value}" is outside ${BASE}`);
      else if (!resolvesInDist(pathname)) problems.push(`${file.slice(dist.length)}: ${attr}="${value}" does not exist in dist`);
    }
  }
  assert.deepEqual(problems, []);
});
