// The page sets data-density="comfortable", which makes a default Button 44px tall and a `sm` one
// 40px (`xs` 32px, the icon-sm and icon-xs squares the same). A thumb needs 44px, so the app
// uses the default or `lg` size only. The "Practice round" button on the daily question was
// `sm`: 40px on a phone. The vendored button is not ours to change, so this reads the call sites.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const APP = new URL('../app', import.meta.url).pathname;

const files = (readdirSync(APP, { recursive: true }) as string[])
  .map(String)
  .filter((f) => f.endsWith('.tsx'));

test('no Button in the app is smaller than the 44px default', () => {
  const small: string[] = [];
  for (const f of files) {
    const src = readFileSync(join(APP, f), 'utf8');
    for (const m of src.matchAll(/<Button\b[^>]*?>/gs)) {
      if (/\bsize=["']\{?(?:xs|sm|icon-xs|icon-sm)["']/.test(m[0])) {
        const line = src.slice(0, m.index).split('\n').length;
        small.push(`app/${f}:${line}`);
      }
    }
  }
  assert.deepEqual(small, []);
});
