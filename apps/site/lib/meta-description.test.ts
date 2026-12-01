// An answer page's meta description was its first two answer sentences: up to 816 characters, which
// a search result cuts mid-word at about 160. Every answer page must give a description that fits.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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

test('the answer page sets its description through metaDescription', () => {
  assert.match(
    read('app/answers/[id]/page.tsx'),
    /description: metaDescription\(/,
  );
});

test('every verified answer fits a search result description', () => {
  const site = JSON.parse(read('data/site.json')) as {
    cards: {
      status: string;
      id: string;
      answer: string;
      answer_claims?: { says: string }[];
    }[];
  };
  const src = read('app/answers/[id]/page.tsx');
  const uses = /description: metaDescription\(/.test(src);
  const tooLong: string[] = [];
  for (const c of site.cards.filter((x) => x.status === 'verified')) {
    const raw = (c.answer_claims?.length
      ? c.answer_claims.slice(0, 2).map((l) => l.says)
      : [c.answer]
    ).join(' ');
    const shown = uses ? metaDescription(raw) : raw;
    if (shown.length > META_DESCRIPTION_MAX) tooLong.push(c.id);
  }
  assert.deepEqual(tooLong, []);
});
