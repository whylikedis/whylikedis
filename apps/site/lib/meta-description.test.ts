// An answer page's meta description was its first two answer sentences: up to 816 characters, which
// a search result cuts mid-word at about 160. Every answer page must give a description that fits.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { META_DESCRIPTION_MAX, metaDescription } from './meta-description.ts';

const read = (p: string) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('whole sentences are kept while they fit', () => {
  assert.equal(
    metaDescription('One short one. Two is here too. ' + 'x'.repeat(200)),
    'One short one. Two is here too.',
  );
});

test('a first sentence that is too long is cut at a word with an ellipsis', () => {
  const out = metaDescription('word '.repeat(80));
  assert.ok(out.length <= META_DESCRIPTION_MAX);
  assert.match(out, /word…$/);
});

test('text that already fits is unchanged', () => {
  assert.equal(metaDescription('Short.'), 'Short.');
});

const usesHelper = /description: metaDescription\(/.test(
  readFileSync(
    new URL('../app/answers/[id]/page.tsx', import.meta.url),
    'utf8',
  ),
);

test('the answer page sets its description through metaDescription', () => {
  assert.match(
    read('app/answers/[id]/page.tsx'),
    /description: metaDescription\(/,
  );
});

test('every verified answer fits a search result description', () => {
  // The cards themselves (the repository's facts/ folder), not the generated data/site.json,
  // which CI does not have.
  const dir = new URL('../../../facts/', import.meta.url);
  const tooLong: string[] = [];
  let verified = 0;
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.json'))) {
    const c = JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as {
      status?: string;
      answer: string;
      answer_claims?: { says: string }[];
    };
    if (c.status !== 'verified') continue;
    verified += 1;
    const raw = (
      c.answer_claims?.length
        ? c.answer_claims.slice(0, 2).map((l) => l.says)
        : [c.answer]
    ).join(' ');
    const shown = usesHelper ? metaDescription(raw) : raw;
    if (shown.length > META_DESCRIPTION_MAX) tooLong.push(f);
  }
  assert.ok(verified > 0);
  assert.deepEqual(tooLong, []);
});
