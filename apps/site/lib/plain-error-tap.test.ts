// The plain error fallback shows when the real one cannot load (offline, the likely cause of the
// failure). Its two buttons were px-4 py-2 around one 24px line: 40px tall, under the 44px a thumb
// needs. The real screen never renders in that state, so this reads the source.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const src = readFileSync(
  new URL('../app/lazy-error-fallback.tsx', import.meta.url),
  'utf8',
);

test('the plain error fallback buttons are at least 44px tall', () => {
  const tags = [...src.matchAll(/<button\b[^>]*?>/gs)].map((m) => m[0]);
  assert.ok(tags.length >= 2);
  for (const tag of tags) assert.match(tag, /\bmin-h-11\b/);
});
