// A search result cuts a description at about 160 characters, mid-word. The answer pages already
// fit (meta-description.test.ts); the home page, the answers index and the doc pages (/open/ ran to
// 262 characters) did not, because pageMeta passed the text through as it was.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { FACTS_DESCRIPTION } from '../app/facts/copy.ts';
import { HOME_DESCRIPTION } from '../app/home-copy.ts';
import { META_DESCRIPTION_MAX, metaDescription } from './meta-description.ts';

test('pageMeta fits every description it is given, doc pages included', () => {
  const src = readFileSync(
    new URL('./share-image.tsx', import.meta.url),
    'utf8',
  );
  assert.match(src, /description = metaDescription\(description\)/);
});

test('the home and answers-index descriptions fit once fitted', () => {
  for (const d of [HOME_DESCRIPTION, FACTS_DESCRIPTION]) {
    assert.ok(metaDescription(d).length <= META_DESCRIPTION_MAX);
  }
});
