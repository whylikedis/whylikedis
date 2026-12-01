// When the root layout itself throws, app/global-error.tsx replaces the whole document. It cannot
// export metadata (it is a client component), so unless it renders its own <title> the tab, the
// history list and a screen reader's page announcement show the bare address. It must name the
// page, like every other page does, with the brand once.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const src = readFileSync(
  new URL('../app/global-error.tsx', import.meta.url),
  'utf8',
);

test('the last-resort error page has a title that names the site', () => {
  const title = /<title>([^<]*)<\/title>/.exec(src)?.[1];
  assert.ok(title, 'global-error.tsx renders no <title>');
  assert.match(title, /WhyLikeDIs/);
});
