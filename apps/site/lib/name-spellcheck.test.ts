// A name is not a word in a dictionary. With spell check left on, a phone draws a red squiggle
// under "Yael", "Avi" or a nickname and offers to "correct" it. Every field that takes a person's
// name (the autocomplete token says so) turns spell check off.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const APP = new URL('../app', import.meta.url).pathname;
const NAME_TOKENS = /autoComplete="(?:name|nickname|given-name|family-name)"/;

test('every name field turns spell check off', () => {
  const files = (readdirSync(APP, { recursive: true }) as string[])
    .map(String)
    .filter((f) => f.endsWith('.tsx'));
  const missing: string[] = [];
  let found = 0;
  for (const f of files) {
    const src = readFileSync(join(APP, f), 'utf8');
    for (const m of src.matchAll(/<Input\b[\s\S]*?\/>/g)) {
      if (!NAME_TOKENS.test(m[0])) continue;
      found++;
      if (!/spellCheck=\{false\}/.test(m[0])) {
        const line = src.slice(0, m.index).split('\n').length;
        missing.push(`app/${f}:${line}`);
      }
    }
  }
  assert.ok(found >= 4, `expected the 4 name fields, found ${found}`);
  assert.deepEqual(missing, []);
});
