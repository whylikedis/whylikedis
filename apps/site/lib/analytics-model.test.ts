import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { eventPage, isAutomated } from './analytics-model.ts';

const read = (path: string) =>
  readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('a browser driven by a script is not counted as a reader', () => {
  assert.equal(isAutomated({ webdriver: true }), true);
  assert.equal(isAutomated({ webdriver: false }), false);
  assert.equal(isAutomated({}), false);
  assert.equal(isAutomated(undefined), false);
});

test('an event names the page it belongs to, not the one the address bar moved to', () => {
  const location = { origin: 'https://example.org', pathname: '/daily/' };
  assert.deepEqual(eventPage(location), {
    $current_url: 'https://example.org/daily/',
    $pathname: '/daily/',
  });
  assert.deepEqual(eventPage(location, '/'), {
    $current_url: 'https://example.org/',
    $pathname: '/',
  });
});

test('capture skips automated browsers and a page leave carries the page it left', () => {
  assert.match(read('lib/analytics.ts'), /isAutomated\(navigator\)/);
  assert.match(
    read('app/intent-bridge.tsx'),
    /capture\(\s*'\$pageleave',[\s\S]*?event\.name,?\s*\)/,
  );
});
