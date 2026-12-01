'use client';
// The big screen of a live room: the code and QR to join, the lobby, each round's claim and the
// replies to pick from, the reveal with the whole answer and its sources, and the podium. The
// room's rules are Interlace's (room-model, useRoom); the game's are @whylikedis/games
// (match-reply); this file only puts them on a screen.
import {
  dealMatchReply,
  MATCH_SECONDS,
  scoreMatchRound,
  type MatchRound,
  type ReplyCard,
} from '@whylikedis/games';
import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Callout } from '@/components/ui/callout';
import { AnswerPad, choiceKey } from '@/components/ui/games/answer-pad';
import { JoinCode } from '@/components/ui/games/join-code';
import { LiveRoom, useRoom } from '@/components/ui/games/live-room';
import { Podium } from '@/components/ui/games/podium';
import { Standings } from '@/components/ui/games/standings';
import {
  createRoom,
  makeJoinCode,
  roomStandings,
  type RoomEvent,
  type RoomHostEvent,
  type RoomState,
} from '@/components/ui/games/room-model';
import { TallyBars } from '@/components/ui/games/tally-bars';
import { tally } from '@/components/ui/games/tally-model';
import { TimerRing } from '@/components/ui/games/timer-ring';
import { Cluster, Stack } from '@/components/ui/stack';
import { Typography } from '@/components/ui/typography';
import {
  MAX_PLAYERS,
  ROOMS_ACROSS_DEVICES,
  useRoomTransport,
} from '@/lib/rooms';

const HOST_ID = 'host';
const CODE_MINUTES = 60;

// A reload of the big screen must not end the game: the room and its deal are kept in this
// browser and picked up again, so the phones carry on where they were.
const SAVE_KEY = 'wld.room.host';
const SAVE_HOURS = 3;

type Saved = { room: RoomState; deck: MatchRound[]; savedAt: number };

function loadSaved(): Saved | null {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as Saved;
    if (
      !saved?.room?.code ||
      !Array.isArray(saved.deck) ||
      saved.room.phase === 'closed' ||
      Date.now() - saved.savedAt > SAVE_HOURS * 3_600_000
    )
      return null;
    return saved;
  } catch {
    return null;
  }
}

function save(room: RoomState, deck: MatchRound[]) {
  try {
    if (room.phase === 'closed') window.localStorage.removeItem(SAVE_KEY);
    else
      window.localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({ room, deck, savedAt: Date.now() } satisfies Saved),
      );
  } catch {
    // Private mode or full storage: the game goes on, a reload just starts a new one.
  }
}

function forget() {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {}
}

// The kit's host controls show why Start is disabled ("Needs 1 player to start") in a status
// line, but do not tie it to the button. This gives the status a stable useId id and points the
// disabled Start button at it with aria-describedby, so a screen reader says why it is disabled.
// Both elements are in the vendored kit, so they are found by their data-slot hooks.
function DescribeStart({ children }: { children: ReactNode }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const link = () => {
      const status = root.querySelector('[data-slot="room-host-status"]');
      const start = root.querySelector('[data-slot="room-host-primary"]');
      if (status) status.id = id;
      if (!start) return;
      if (status && start.hasAttribute('disabled'))
        start.setAttribute('aria-describedby', id);
      else start.removeAttribute('aria-describedby');
    };
    link();
    const watch = new MutationObserver(link);
    watch.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['disabled'],
    });
    return () => watch.disconnect();
  }, [id]);
  return (
    <div ref={ref} className="contents">
      {children}
    </div>
  );
}

export function HostRoom({ cards }: { cards: ReplyCard[] }) {
  // The code and the deal are made in the browser once; a reload picks the same game up again.
  const [start, setStart] = useState<{
    room: RoomState;
    deck: MatchRound[];
    resumed: boolean;
  } | null>(null);
  const [fresh, setFresh] = useState(0);
  useEffect(() => {
    const saved = fresh === 0 ? loadSaved() : null;
    if (saved) {
      setStart({ room: saved.room, deck: saved.deck, resumed: true });
      return;
    }
    const code = makeJoinCode();
    const deck = dealMatchReply(cards, code);
    setStart({
      deck,
      resumed: false,
      room: createRoom({
        code,
        hostId: HOST_ID,
        rounds: deck.length,
        codeExpiresAt: Date.now() + CODE_MINUTES * 60_000,
      }),
    });
  }, [cards, fresh]);

  if (!start)
    return (
      <Typography as="h1" variant="h1">
        Opening a room…
      </Typography>
    );
  if (start.deck.length < 2)
    return (
      <Stack gap="md">
        <Typography as="h1" variant="h1">
          Not enough answers yet
        </Typography>
        <Callout tone="note">
          A game needs at least two checked answers. More are on the way.
        </Callout>
      </Stack>
    );
  return (
    <Stage
      key={start.room.code}
      initial={start.room}
      deck={start.deck}
      resumed={start.resumed}
      onStartOver={() => {
        forget();
        setFresh((n) => n + 1);
      }}
    />
  );
}

function Stage({
  initial,
  deck,
  resumed,
  onStartOver,
}: {
  initial: RoomState;
  deck: MatchRound[];
  resumed: boolean;
  onStartOver: () => void;
}) {
  const { transport, status } = useRoomTransport('host', initial.code);
  const { room, send } = useRoom({
    transport,
    selfId: HOST_ID,
    host: initial,
    settings: { maxPlayers: MAX_PLAYERS },
  });
  const roomRef = useRef(room!);
  roomRef.current = room!;
  useEffect(() => {
    if (room) save(room, deck);
  }, [room, deck]);

  // Every round's claim and replies travel with the host's `question`; the answer only with
  // `reveal`. The host controls send the bare events; this adds the round.
  const sendWithRound = useCallback(
    (event: RoomHostEvent) => {
      const r = roomRef.current;
      if (event.type === 'question') {
        const round = deck[r.round];
        send({ ...event, prompt: round?.prompt });
      } else if (event.type === 'reveal') {
        const round = deck[r.round - 1];
        send({ ...event, solution: round?.solution });
      } else send(event as RoomEvent);
    },
    [deck, send],
  );

  const score = useCallback(
    (r: RoomState) => {
      const round = deck[r.round - 1];
      if (!round || r.endsAt === null) return {};
      return scoreMatchRound(
        r.answers,
        r.players.map((p) => p.id),
        round.solution.correct,
        { openedAt: r.endsAt - round.prompt.seconds * 1000, endsAt: r.endsAt },
      );
    },
    [deck],
  );

  const [origin, setOrigin] = useState('');
  useEffect(() => setOrigin(window.location.origin), []);
  const href = `${origin}/play/join/?code=${initial.code}`;

  if (!room)
    return (
      <Typography as="h1" variant="h1">
        Opening a room…
      </Typography>
    );
  const round = room.round > 0 ? deck[room.round - 1] : undefined;
  const standings = roomStandings(room);

  const controls = (
    <DescribeStart>
      <LiveRoom.HostControls
        room={room}
        send={sendWithRound}
        roundSeconds={MATCH_SECONDS}
        score={score}
        labels={{
          // The kit's default says "Needs 1 players".
          needMore: (min, n) =>
            `Needs ${min} ${min === 1 ? 'player' : 'players'} to start. ${n} so far.`,
        }}
      />
    </DescribeStart>
  );

  return (
    <Stack gap="lg" data-phase={room.phase}>
      {!ROOMS_ACROSS_DEVICES && (
        <Callout tone="note" title="This preview plays in one browser">
          Open the join link in another tab to play. Rooms across phones switch
          on with the live service.
        </Callout>
      )}
      {resumed && room.phase !== 'lobby' && room.phase !== 'closed' && (
        <Callout tone="note" title="Back in the game">
          The page reloaded and picked up where it was. Players stay in.{' '}
          <Button
            variant="link"
            data-tap="box"
            className="h-auto p-0"
            onClick={onStartOver}
          >
            Start a new game instead
          </Button>
        </Callout>
      )}
      {status === 'retrying' && (
        <Callout role="status" tone="warn" title="Reconnecting">
          The room lost its connection for a moment. Players stay in.
        </Callout>
      )}

      {room.phase === 'lobby' && (
        <div className="grid gap-8 @container lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Stack gap="md">
            <Typography as="h1" variant="h1">
              Join on your phone
            </Typography>
            <Typography variant="long" tone="muted">
              Scan the code or type it at the address below. Each round shows
              something people say about Israel; pick the reply that answers it.
              Faster right answers score more.
            </Typography>
            {origin && (
              <JoinCode
                code={room.code}
                href={href}
                where={`${origin.replace(/^https?:\/\//, '')}/play`}
                size="stage"
                expiresAt={room.codeExpiresAt}
              />
            )}
          </Stack>
          <LiveRoom.Lobby
            players={room.players}
            onRemove={(id) => sendWithRound({ type: 'remove', playerId: id })}
            actions={controls}
          />
        </div>
      )}

      {room.phase === 'countdown' && (
        <Stack gap="lg" className="items-center py-10 text-center">
          <Typography as="h1" variant="ui-sm" tone="muted">
            {room.round === 0
              ? 'First round'
              : `Round ${room.round + 1} of ${room.rounds}`}
          </Typography>
          <LiveRoom.Countdown startsAt={room.startsAt} size="stage" />
          {controls}
        </Stack>
      )}

      {(room.phase === 'question' || room.phase === 'reveal') && round && (
        <RoundScreen room={room} round={round} controls={controls} />
      )}

      {room.phase === 'podium' && (
        <Stack gap="lg">
          <Typography as="h1" variant="h1">
            Final standings
          </Typography>
          <Podium
            entries={standings.map((e) => ({
              id: e.id,
              name: e.name,
              score: e.score,
            }))}
          />
          {controls}
        </Stack>
      )}

      {room.phase === 'closed' && (
        <Stack gap="md">
          <Typography as="h1" variant="h1">
            The game has ended
          </Typography>
          <Cluster gap="sm">
            <Button render={<Link href="/play/" />}>Host another game</Button>
            <Button variant="outline" render={<Link href="/facts/" />}>
              Read the answers
            </Button>
          </Cluster>
        </Stack>
      )}
    </Stack>
  );
}

function RoundScreen({
  room,
  round,
  controls,
}: {
  room: RoomState;
  round: MatchRound;
  controls: React.ReactNode;
}) {
  const revealed = room.phase === 'reveal';
  const { prompt, solution } = round;
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const a of Object.values(room.answers))
      if (typeof a.value === 'string') c[a.value] = (c[a.value] ?? 0) + 1;
    return c;
  }, [room.answers]);
  const spread = tally(
    prompt.choices.map((c) => c.id),
    counts,
  );
  const standings = roomStandings(room);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Stack gap="lg">
        <Cluster gap="sm" className="justify-between">
          <Cluster gap="sm">
            <Badge variant="outline">
              Round {prompt.round} of {prompt.rounds}
            </Badge>
            {prompt.chapter && (
              <Typography variant="ui-sm" tone="muted">
                {prompt.chapter}
              </Typography>
            )}
          </Cluster>
          {!revealed && (
            <TimerRing
              seconds={prompt.seconds}
              deadline={room.endsAt}
              size="lg"
            />
          )}
        </Cluster>
        <Stack gap="xs">
          <Typography variant="ui-sm" tone="muted">
            Someone says
          </Typography>
          <Typography as="h1" variant="h1" className="text-balance">
            “{prompt.claim}”
          </Typography>
        </Stack>
        <Typography variant="ui" tone="muted">
          Which reply answers it?
        </Typography>
        {/* The big screen shows the same lettered tiles as the phones, read only. */}
        <AnswerPad
          choices={prompt.choices.map((c) => ({ id: c.id, label: c.text }))}
          value={null}
          closed
          correct={revealed ? solution.correct : null}
          labels={{
            group: 'Replies',
            closed: '',
            result: () => '',
          }}
        />
        {revealed && (
          <Stack gap="md">
            <TallyBars
              rows={spread.rows}
              optionLabels={Object.fromEntries(
                prompt.choices.map((c, i) => [c.id, choiceKey(i)]),
              )}
              marks={{ [solution.correct]: 'correct' }}
              labels={{ total: (n) => (n === 1 ? '1 answer' : `${n} answers`) }}
            />
            <Stack gap="sm">
              <Typography variant="h3" as="h2">
                The whole answer
              </Typography>
              {solution.lines.map((l, i) => (
                <Typography key={i} variant="body">
                  {l}
                </Typography>
              ))}
              {solution.sources.length > 0 && (
                <Typography variant="ui-sm" tone="muted">
                  {solution.sources.length}{' '}
                  {solution.sources.length === 1 ? 'source' : 'sources'},
                  including{' '}
                  {[...new Set(solution.sources.map((s) => s.publisher))]
                    .slice(0, 4)
                    .join(', ')}
                  .{' '}
                  <Link
                    href={solution.href}
                    data-tap="box"
                    className="underline underline-offset-4"
                  >
                    All of them on the answer page
                  </Link>
                </Typography>
              )}
            </Stack>
          </Stack>
        )}
      </Stack>
      <Stack gap="md">
        {controls}
        {revealed && standings.length > 0 && (
          <Standings
            caption={`After round ${prompt.round} of ${prompt.rounds}`}
            entries={standings.map((e) => ({
              id: e.id,
              name: e.name,
              score: e.score,
              gained: room.lastPoints[e.id] ?? 0,
            }))}
            locale="en-US"
          />
        )}
      </Stack>
    </div>
  );
}
