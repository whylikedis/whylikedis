// The host page is prerendered before it opens a room, so the HTML a screen reader or crawler gets
// first is the loading state. It must carry the page's h1 like the practice page's does (the
// built /play/host/ page had no heading at all).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const src = readFileSync(
  new URL('../app/play/host/host-room.tsx', import.meta.url),
  'utf8',
);

test('the host room shows an h1 while it opens a room', () => {
  const at = src.indexOf('if (!start)');
  assert.ok(at > 0, 'the loading branch moved; update this test');
  const loading = src.slice(at, src.indexOf('start.deck.length', at));
  assert.match(loading, /as="h1"/);
});
