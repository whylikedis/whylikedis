// The topbar is sticky and 113px tall (--reading-offset in whylikedis-theme.css). Prose and
// ReadingLayout already give their headings a scroll margin, but the anchors outside them did not:
// /facts/#ch3 (the chapter list), /answers/<id>/#fact-2, #step-N on how-we-check, and a claim's id
// on the facts page all scrolled the target up under the bar. A low-specificity base rule gives
// every id'd element the offset, and the Tailwind utilities in Prose still win where they apply.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync(
  new URL('../app/whylikedis-theme.css', import.meta.url),
  'utf8',
);

test('every element with an id clears the sticky topbar when it is scrolled to', () => {
  const rule = css.match(
    /@layer base\s*\{[^}]*?:where\(\[id\]\)\s*\{[^}]*scroll-margin-top:\s*calc\(var\(--reading-offset\)[^}]*\}/s,
  );
  assert.ok(
    rule,
    'whylikedis-theme.css needs `@layer base { :where([id]) { scroll-margin-top: calc(var(--reading-offset) + ...) } }`',
  );
});
