// The host's Start button is disabled until enough players join, and the status line beside it
// says why ("Needs 1 player to start"). A screen-reader user who lands on the disabled button
// must hear that reason, so the button points at the status with aria-describedby. The status and
// the button live in the vendored kit, so host-room.tsx links them with a useId id.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const src = readFileSync(
  new URL('../app/play/host/host-room.tsx', import.meta.url),
  'utf8',
);

test('the disabled Start button is described by the lobby status', () => {
  assert.match(src, /useId\(\)/, 'the status id must come from React useId');
  assert.match(src, /room-host-status/, 'the status element must get the id');
  assert.match(src, /room-host-primary/, 'the Start button must be targeted');
  assert.match(
    src,
    /aria-describedby/,
    'the Start button must reference the status',
  );
});
