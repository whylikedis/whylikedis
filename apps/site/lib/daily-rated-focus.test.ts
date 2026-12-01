// Pressing "I had it" or "Not yet" on the daily question swaps the card for the round summary: the
// puzzle remounts its body, so the button that had focus is removed and focus falls to <body>. A
// keyboard user is put back at the top of the page and a screen reader hears nothing. The summary
// that replaces the card must take focus on the visit that rated, and only then (a reload of a
// played day must not pull focus).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const src = readFileSync(
  new URL('../app/daily/daily-question.tsx', import.meta.url),
  'utf8',
);

test('the daily round summary takes focus on the visit that rated', () => {
  const m = src.match(/<RoundSummary\b[^>]*?>/s);
  assert.ok(m, 'daily-question.tsx renders a RoundSummary');
  assert.match(m[0], /focusOnMount=\{justRated\}/);
});
