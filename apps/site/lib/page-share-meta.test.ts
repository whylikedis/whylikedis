// A page that sets plain metadata (no pageMeta) shares with the site-wide tagline and no picture of
// its own, and its tab title gets the brand twice. The account page did; it must go through
// pageMeta like the rest. The practice page's loading state must also carry the page's h1, so the
// page has a heading before the round loads.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (p: string) =>
  readFileSync(new URL(`../app/${p}`, import.meta.url), 'utf8');

test('the account page builds its metadata with pageMeta', () => {
  assert.match(read('account/page.tsx'), /pageMeta\(/);
});

test('the practice round shows its h1 while the round loads', () => {
  const src = read('daily/practice/practice-round.tsx');
  const loading = src.slice(
    src.indexOf('if (!session)'),
    src.indexOf('session.items.length === 0'),
  );
  assert.match(loading, /variant="h1"/);
});
