import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SITE_BANNER } from './site-banner.ts';

// About 40 characters fit on a line at 375px in the banner's type size.
test('the site banner fits two lines at phone width', () => {
  assert.ok(SITE_BANNER.length <= 90, `${SITE_BANNER.length} chars`);
});

test('the site banner does not say "still" twice or end on "yet"', () => {
  assert.equal(SITE_BANNER.match(/\bstill\b/gi)?.length, 1);
  assert.ok(!/yet\.$/.test(SITE_BANNER));
});
