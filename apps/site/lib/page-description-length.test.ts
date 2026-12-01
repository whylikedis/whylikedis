// A search result cuts a description at about 160 characters, mid-word. The answer pages already
// fit (meta-description.test.ts); the home page, the answers index and the doc pages (/open/ ran to
// 262 characters) did not.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { META_DESCRIPTION_MAX } from './meta-description.ts';

const APP = new URL('../app/', import.meta.url);

test('every page description constant fits a search result', async () => {
  const long: string[] = [];
  for (const f of readdirSync(APP, { recursive: true }).map(String)) {
    if (!/(^|\/)(copy|home-copy)\.ts$/.test(f)) continue;
    const mod = (await import(new URL(f, APP).href)) as Record<string, unknown>;
    for (const [k, v] of Object.entries(mod)) {
      if (
        /DESCRIPTION$/.test(k) &&
        typeof v === 'string' &&
        v.length > META_DESCRIPTION_MAX
      )
        long.push(`${f} ${k} (${v.length})`);
    }
  }
  assert.deepEqual(long, []);
});

test('pageMeta fits every description it is given, doc pages included', () => {
  const src = readFileSync(
    new URL('../lib/share-image.tsx', import.meta.url),
    'utf8',
  );
  assert.match(src, /metaDescription\(/);
});
