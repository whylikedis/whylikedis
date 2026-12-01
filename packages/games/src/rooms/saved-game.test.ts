import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dealMatchReply, type ReplyCard } from './match-reply.ts';
import { usableSavedGame } from './saved-game.ts';

const card = (id: string): ReplyCard => ({
  id,
  claim: `claim ${id}`,
  verified: true,
  lines: [
    {
      says: `Reply ${id}.`,
      sources: [{ publisher: 'P', url: `https://x.test/${id}` }],
    },
  ],
});
const deck = dealMatchReply(['a', 'b', 'c'].map(card), 'K7Q4MZ');
const room = (over: object = {}) => ({
  code: 'K7Q4MZ',
  phase: 'question',
  round: 2,
  players: [],
  ...over,
});
const NOW = 1_000_000;
const save = (over: object = {}) => ({
  room: room(),
  deck,
  savedAt: NOW,
  ...over,
});

test('a save that matches its deck resumes', () => {
  assert.ok(usableSavedGame(save(), NOW));
  assert.ok(
    usableSavedGame(save({ room: room({ phase: 'lobby', round: 0 }) }), NOW),
  );
});

test('a save that cannot resume starts a new game instead', () => {
  assert.equal(usableSavedGame(null, NOW), null);
  assert.equal(
    usableSavedGame(save({ room: room({ phase: 'closed' }) }), NOW),
    null,
  );
  assert.equal(
    usableSavedGame(save({ savedAt: NOW - 4 * 3_600_000 }), NOW),
    null,
  );
  // Round 5 of a 3-round deck: the screen would have no round to show.
  assert.equal(usableSavedGame(save({ room: room({ round: 5 }) }), NOW), null);
  // A deck an older deploy wrote in another shape.
  assert.equal(
    usableSavedGame(save({ deck: [{ question: 'x' }, {}, {}] }), NOW),
    null,
  );
  assert.equal(usableSavedGame(save({ deck: [] }), NOW), null);
  assert.equal(
    usableSavedGame(save({ room: room({ players: 'x' }) }), NOW),
    null,
  );
});
