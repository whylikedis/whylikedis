// A link with target="_blank" opens a new tab and takes the reader out of the page they were on.
// A screen reader says nothing about that, so a player in a live room loses the room without
// warning. Every such link must say so in its text.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const APP = new URL('../app', import.meta.url).pathname;

const files = (readdirSync(APP, { recursive: true }) as string[])
  .map(String)
  .filter((f) => f.endsWith('.tsx'));

test('every link that opens a new tab says so', () => {
  const missing: string[] = [];
  for (const f of files) {
    const src = readFileSync(join(APP, f), 'utf8');
    for (const m of src.matchAll(
      /<(Link|a)\b[^>]*?target="_blank"[^>]*?>[\s\S]*?<\/\1>/g,
    )) {
      if (!/opens in a new tab/i.test(m[0])) {
        const line = src.slice(0, m.index).split('\n').length;
        missing.push(`app/${f}:${line}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});
