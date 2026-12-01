// /play, /play/host and /play/join each set a meta description. Sharing one string made three
// pages read the same in search results and link previews, so each page says what it is for.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as copy from '../app/play/copy.ts';

const page = (p: string) =>
  readFileSync(new URL(`../app/play/${p}/page.tsx`, import.meta.url), 'utf8');

test('the host and join pages have their own descriptions', () => {
  const c = copy as Record<string, string>;
  const all = [c.PLAY_DESCRIPTION, c.HOST_DESCRIPTION, c.JOIN_DESCRIPTION];
  assert.ok(
    all.every((d) => typeof d === 'string' && d.length > 0),
    'all three exist',
  );
  assert.equal(new Set(all).size, 3, 'no two play pages share a description');
});

test('host and join pages use their own description, not the landing one', () => {
  assert.doesNotMatch(page('host'), /PLAY_DESCRIPTION/);
  assert.doesNotMatch(page('join'), /PLAY_DESCRIPTION/);
});
