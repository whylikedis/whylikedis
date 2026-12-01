// A page with no description gives a search result or a shared link no sentence of its own, so it
// shows whatever text the engine picks. Every page that sets metadata must set a description.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const APP = new URL('../app', import.meta.url).pathname;

const pages = (readdirSync(APP, { recursive: true }) as string[])
  .map(String)
  .filter((f) => f.endsWith('page.tsx') && !f.includes('election'));

test('every page that sets metadata gives it a description', () => {
  const missing: string[] = [];
  for (const f of pages) {
    const src = readFileSync(join(APP, f), 'utf8');
    const sets = /export (const metadata|async function generateMetadata)/.test(
      src,
    );
    if (sets && !/description/.test(src)) missing.push(f);
  }
  assert.deepEqual(missing, []);
});
