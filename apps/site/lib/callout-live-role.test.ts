// A Callout is a static note (role="note"). A danger or warn Callout that appears after the page
// has loaded (a failed booking, a lost connection) is announced by nothing, so a screen-reader
// reader who pressed "Request the session" hears silence. Such a callout must carry a live role:
// alert for a failure, status for a warning.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const APP = new URL('../app', import.meta.url).pathname;

const files = (readdirSync(APP, { recursive: true }) as string[])
  .map(String)
  .filter((f) => f.endsWith('.tsx'));

test('every danger or warn callout has a live role', () => {
  const missing: string[] = [];
  for (const f of files) {
    const src = readFileSync(join(APP, f), 'utf8');
    for (const m of src.matchAll(
      /<Callout\b[^>]*?tone="(danger|warn)"[^>]*?>/g,
    )) {
      const want = m[1] === 'danger' ? 'alert' : 'status';
      if (!m[0].includes(`role="${want}"`)) {
        const line = src.slice(0, m.index).split('\n').length;
        missing.push(`app/${f}:${line} needs role="${want}"`);
      }
    }
  }
  assert.deepEqual(missing, []);
});
