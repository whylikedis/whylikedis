// The big screen keeps its room and deal in the browser so a reload carries on. What comes back
// from storage is untrusted: an older deploy may have written another shape, and a deck that does
// not reach the saved round leaves the screen with no round to show.
import {
  readMatchPrompt,
  readMatchSolution,
  type MatchRound,
} from './match-reply.ts';

export interface SavedHostGame<Room> {
  room: Room;
  deck: MatchRound[];
  savedAt: number;
}

export const SAVE_HOURS = 3;

/** The parsed save when it can be resumed as is, otherwise null (the host starts a new game). */
export function usableSavedGame<Room>(
  saved: unknown,
  now: number,
): SavedHostGame<Room> | null {
  const s = saved as SavedHostGame<{
    code?: string;
    phase?: string;
    round?: number;
    players?: unknown;
  }> | null;
  if (
    !s?.room?.code ||
    !Array.isArray(s.deck) ||
    s.room.phase === 'closed' ||
    typeof s.savedAt !== 'number' ||
    now - s.savedAt > SAVE_HOURS * 3_600_000
  )
    return null;
  const { round, players } = s.room;
  if (
    s.deck.length < 2 ||
    !Number.isInteger(round) ||
    round! < 0 ||
    round! > s.deck.length ||
    !Array.isArray(players)
  )
    return null;
  const readable = s.deck.every(
    (r) => readMatchPrompt(r?.prompt) && readMatchSolution(r?.solution),
  );
  return readable ? (s as SavedHostGame<Room>) : null;
}
