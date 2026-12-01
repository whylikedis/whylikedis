// Typing the room code and pressing Join swaps the code form for the room, so the Join button that
// had focus is removed and focus falls to <body>: a keyboard user is put back at the top of the page
// and a screen reader hears nothing. A visit that came through the form must hand focus to the
// "Finding the room" line and then to the name field; one that arrived by the QR link must not pull.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const src = readFileSync(
  new URL('../app/play/join/player-room.tsx', import.meta.url),
  'utf8',
);

test('the code form tells the room it was used', () => {
  assert.match(src, /onJoin\?\.\(\);\s*router\.push/);
  assert.match(src, /<Room code=\{code\} focusOnMount=\{typedHere\.current\}/);
});

test('the room moves focus to the waiting line, then the name field, only after the form', () => {
  assert.match(src, /if \(!focusOnMount\) return;/);
  assert.match(src, /finding: 'finding-room', name: 'player-name'/);
  assert.match(src, /id="finding-room"\s+tabIndex=\{-1\}/);
});
