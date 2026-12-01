// A message in the destructive tone appears after the reader acts (a wrong room code, a failed
// join). Nothing announces text that is inserted into the page, so a screen-reader reader who
// pressed "Join" hears silence. Such text must carry role="alert".
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const APP = new URL('../app', import.meta.url).pathname;

const files = (readdirSync(APP, { recursive: true }) as string[])
  .map(String)
  .filter((f) => f.endsWith('.tsx'));

test('every destructive-tone text has role="alert"', () => {
  const missing: string[] = [];
  for (const f of files) {
    const src = readFileSync(join(APP, f), 'utf8');
    for (const m of src.matchAll(
      /<Typography\b[^>]*?tone="destructive"[^>]*?>/g,
    )) {
      if (!m[0].includes('role="alert"')) {
        const line = src.slice(0, m.index).split('\n').length;
        missing.push(`app/${f}:${line} needs role="alert"`);
      }
    }
  }
  assert.deepEqual(missing, []);
});
