// The join page's name field sat inside a <label> that also held the page's h1 and its hint, so a
// screen reader announced the whole paragraph as the field's name and the h1 was a heading inside a
// label. The name must be the short prompt; the hint is a description.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const src = readFileSync(
  new URL('../app/play/join/player-room.tsx', import.meta.url),
  'utf8',
);
const at = src.indexOf('id="player-name"');

test('the player name field is not named by a label that wraps the heading', () => {
  assert.ok(at > 0, 'the name field moved; update this test');
  const before = src.slice(src.lastIndexOf('<form', at), at);
  assert.doesNotMatch(before, /<label[^>]*htmlFor="player-name"/);
});

test('the player name field is named by the heading and described by the hint', () => {
  const tag = src.slice(src.lastIndexOf('<Input', at), src.indexOf('/>', at));
  assert.match(tag, /aria-labelledby="player-name-label"/);
  assert.match(tag, /aria-describedby=\{[^}]*'player-name-hint'/s);
  assert.match(src, /id="player-name-label"/);
  assert.match(src, /id="player-name-hint"/);
});
