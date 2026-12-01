// The booking confirmation said "We will write to you" without saying where. A mistyped address then
// went unnoticed until no reply came. The confirmation must name the address the reply goes to.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const src = readFileSync(
  new URL('../app/sessions/booking-flow.tsx', import.meta.url),
  'utf8',
);

test('the sent confirmation names the email address it will write to', () => {
  const sent = src.slice(
    src.indexOf('if (sent)'),
    src.indexOf('return (\n    <MultiStepForm'),
  );
  assert.match(sent, /sentCopy\(who\.email\)/);
  assert.match(src, /We will write to you at \$\{email\.trim\(\)\}/);
});
