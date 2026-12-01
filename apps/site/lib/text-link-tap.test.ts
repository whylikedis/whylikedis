// A text link set inside a sentence ("Back to the start" after "Accounts are not open yet.") is a
// line of text 17 to 24px tall. Without `data-tap` it has no invisible pad, so a thumb a line
// above or below misses it. The e2e build has accounts on, so the browser checks never see the
// sentence the sign-in page shows while accounts are closed: this reads the source instead.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const APP = new URL('../app', import.meta.url).pathname;

const files = (readdirSync(APP, { recursive: true }) as string[])
  .map(String)
  .filter((f) => f.endsWith('.tsx'));

test('every underlined text link carries data-tap for its 44px hit area', () => {
  const missing: string[] = [];
  for (const f of files) {
    const src = readFileSync(join(APP, f), 'utf8');
    // Each opening <Link ...> or <a ...> tag, up to its closing >.
    for (const m of src.matchAll(/<(?:Link|a)\b[^>]*?>/gs)) {
      const tag = m[0];
      if (/\bunderline\b/.test(tag) && !/\bdata-tap\b/.test(tag)) {
        const line = src.slice(0, m.index).split('\n').length;
        missing.push(`app/${f}:${line}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});

test('every external text link (rel="noopener noreferrer") carries data-tap', () => {
  const missing: string[] = [];
  for (const f of files) {
    const src = readFileSync(join(APP, f), 'utf8');
    for (const m of src.matchAll(/<a\b[^>]*?>/gs)) {
      const tag = m[0];
      if (/noopener/.test(tag) && !/\bdata-tap\b/.test(tag)) {
        const line = src.slice(0, m.index).split('\n').length;
        missing.push(`app/${f}:${line}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});
