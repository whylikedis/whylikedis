// The join form's problem ("Type a name to join") is an alert, but a reader who moves back to the
// name field heard only the hint. The field must name the problem as well, as the room-code field
// does with its error.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const src = readFileSync(
  new URL('../app/play/join/player-room.tsx', import.meta.url),
  'utf8',
);

test('the name field is described by the problem alert', () => {
  assert.match(src, /id="player-name-problem"/);
  assert.match(
    src,
    /aria-describedby=\{[^}]*player-name-hint player-name-problem/s,
  );
});
