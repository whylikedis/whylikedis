// A verified answer's tab title must not read as our own claim, and its home links must not all
// say the same thing: three "The whole answer" links to three answers tell a screen-reader user
// nothing (WCAG 2.4.4).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { answerTabTitle } from './answer-title.ts';

const read = (p: string) =>
  readFileSync(new URL(`../app/${p}`, import.meta.url), 'utf8');

test('the tab title quotes the claim as heard', () => {
  assert.equal(
    answerTabTitle('Israel is committing genocide in Gaza.'),
    'Heard: “Israel is committing genocide in Gaza.”',
  );
});

test('the answer page builds its tab title with answerTabTitle', () => {
  assert.match(
    read('answers/[id]/page.tsx'),
    /title: answerTabTitle\(c\.claim\)/,
  );
});

test('every home "The whole answer" link names its claim', () => {
  const src = read('page.tsx');
  const links = [
    ...src.matchAll(/The whole answer\s*([\s\S]{0,80}?)<\/Link>/g),
  ];
  assert.ok(links.length >= 2);
  for (const m of links) assert.match(m[1], /sr-only[^>]*>[^<]*c\.claim/);
});
