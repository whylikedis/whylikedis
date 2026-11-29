// Every internal link in the source points at a page that exists. A link to a missing page is a
// 404 for a visitor, and it is invisible until someone clicks it (the game-over buttons did).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { test } from 'node:test';

const SITE = new URL('..', import.meta.url).pathname;
const read = (path: string) => readFileSync(join(SITE, path), 'utf8');

/** The docs the site serves under /<doc>/: those export.py writes, minus the held ones. */
function docNames(): Set<string> {
  const written = [...read('export.py').matchAll(/^ {4}"([\w-]+)": \(/gm)].map(
    (m) => m[1],
  );
  const heldSource = /HELD_DOCS\s*=\s*new Set\(\[([^\]]*)\]/.exec(
    read('app/data.ts'),
  );
  const held = new Set(
    [...(heldSource?.[1] ?? '').matchAll(/['"]([\w-]+)['"]/g)].map((m) => m[1]),
  );
  return new Set(written.filter((d) => !held.has(d)));
}

/** Page routes under app/, as segment lists. `[doc]` is expanded to the real doc names. */
function routes(): string[][] {
  const docs = docNames();
  return (readdirSync(join(SITE, 'app'), { recursive: true }) as string[])
    .map(String)
    .filter((f) => f === 'page.tsx' || f.endsWith(`${sep}page.tsx`))
    .flatMap((f) => {
      const segs = f.split(sep).slice(0, -1);
      if (segs[0] === '[doc]') return [...docs].map((d) => [d]);
      return [segs];
    });
}

function sourceFiles(dir: string): string[] {
  return (readdirSync(join(SITE, dir), { recursive: true }) as string[])
    .map(String)
    .filter((f) => /\.tsx?$/.test(f) && !/\.(test|spec)\./.test(f))
    .map((f) => join(dir, f));
}

const matches = (route: string[], segs: string[]) =>
  route.length === segs.length &&
  route.every((r, i) => /^\[.+\]$/.test(r) || r === segs[i]);

test('every internal href in app/ and components/ is a page', () => {
  const known = routes();
  const missing: string[] = [];
  for (const file of [...sourceFiles('app'), ...sourceFiles('components')]) {
    // Comment lines show example markup, not links.
    const code = read(file)
      .split('\n')
      .filter((l) => !/^\s*(\*|\/\/|\/\*)/.test(l))
      .join('\n');
    for (const m of code.matchAll(/href=(?:"|\{?['"`])(\/[^"'`{}#?]*)/g)) {
      const segs = m[1].split('/').filter(Boolean);
      if (!known.some((r) => matches(r, segs)))
        missing.push(`${file}: ${m[1]}`);
    }
  }
  assert.deepEqual(missing, []);
});
