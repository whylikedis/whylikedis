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

// Every other state of the host room needs the page's h1 too: the empty deck, the countdown
// before a round, and the moment before the room's state exists.
test('the host room shows an h1 when there are not enough answers', () => {
  const at = src.indexOf('start.deck.length < 2');
  assert.ok(at > 0, 'the empty-deck branch moved; update this test');
  const branch = src.slice(at, src.indexOf('return (\n    <Stage', at));
  assert.match(branch, /as="h1"/);
});

test('the host room shows an h1 before its state exists', () => {
  const at = src.indexOf('if (!room)');
  assert.ok(at > 0, 'the no-room branch moved; update this test');
  const branch = src.slice(at, src.indexOf('const round =', at));
  assert.match(branch, /as="h1"/);
});

test('the host room shows an h1 during the countdown', () => {
  const at = src.indexOf("room.phase === 'countdown'");
  assert.ok(at > 0, 'the countdown branch moved; update this test');
  const branch = src.slice(at, src.indexOf('LiveRoom.Countdown', at));
  assert.match(branch, /as="h1"/);
});
