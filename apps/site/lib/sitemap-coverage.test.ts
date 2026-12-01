// Every public page that names its own path in its metadata is in the sitemap. /daily/practice/
// was indexable and linked from the site but missing from it, so search engines had to find it
// by crawling. Pages robots.ts keeps out (accounts, live rooms, share pages) stay unlisted.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const APP = new URL('../app/', import.meta.url).pathname;
const read = (file: string) => readFileSync(join(APP, file), 'utf8');

test('every public page with a fixed path is in the sitemap', () => {
  const sitemap = read('sitemap.ts');
  const disallowed = [
    ...(/disallow: \[([^\]]*)\]/.exec(read('robots.ts'))?.[1] ?? '').matchAll(
      /'(\/[^']*)'/g,
    ),
  ].map((m) => m[1]);
  const missing: string[] = [];
  for (const f of readdirSync(APP, { recursive: true }).map(String)) {
    if (!f.endsWith('page.tsx')) continue;
    const path = /\bpath: '(\/[^']*)'/.exec(read(f))?.[1];
    if (!path || disallowed.some((d) => path.startsWith(d))) continue;
    if (!sitemap.includes(`'${path}'`)) missing.push(path);
  }
  assert.deepEqual(missing, []);
});
