// A `<Button variant="link">` set inside a sentence ("Start a new game instead" after "Players stay
// in.") with `h-auto p-0` is a line of text about 24px tall. Without `data-tap` it has no invisible
// pad, so a thumb a line above or below misses it. Reads the source, like text-link-tap.test.ts.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const APP = new URL('../app', import.meta.url).pathname;

const files = (readdirSync(APP, { recursive: true }) as string[])
  .map(String)
  .filter((f) => f.endsWith('.tsx'));

test('every link-styled Button that shrinks to its text carries data-tap', () => {
  const missing: string[] = [];
  for (const f of files) {
    const src = readFileSync(join(APP, f), 'utf8');
    for (const m of src.matchAll(/<Button\b[^>]*?>/gs)) {
      const tag = m[0];
      if (
        /variant="link"/.test(tag) &&
        /\bh-auto\b/.test(tag) &&
        !/\bdata-tap\b/.test(tag)
      ) {
        const line = src.slice(0, m.index).split('\n').length;
        missing.push(`app/${f}:${line}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});
