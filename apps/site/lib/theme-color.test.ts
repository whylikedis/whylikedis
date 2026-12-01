// The site has a dark theme (prefers-color-scheme: dark in whylikedis-theme.css), but the viewport
// theme colour was one cream value, so a phone in dark mode kept a bright cream browser bar over a
// dark page. The viewport must give a colour per scheme, each matching the page's --background.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (p: string) =>
  readFileSync(new URL(`../app/${p}`, import.meta.url), 'utf8');

const css = read('whylikedis-theme.css');
const light = css.match(/--background:\s*(#[0-9a-f]{6})/i)?.[1];
const dark = css
  .slice(css.indexOf('prefers-color-scheme: dark'))
  .match(/--background:\s*(#[0-9a-f]{6})/i)?.[1];

test('the viewport theme colour follows the colour scheme', () => {
  const layout = read('layout.tsx');
  assert.ok(light && dark, 'theme css backgrounds not found');
  assert.match(
    layout,
    new RegExp(
      `color:\\s*'${light}'[^}]*prefers-color-scheme: light|media:\\s*'\\(prefers-color-scheme: light\\)'[^}]*color:\\s*'${light}'`,
      'i',
    ),
  );
  assert.match(
    layout,
    new RegExp(
      `color:\\s*'${dark}'[^}]*prefers-color-scheme: dark|media:\\s*'\\(prefers-color-scheme: dark\\)'[^}]*color:\\s*'${dark}'`,
      'i',
    ),
  );
});
