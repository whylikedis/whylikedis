'use client';
// A player's phone in a live room: type the code (or arrive from the QR with it), pick a name, wait
// in the lobby, pick a reply each round, see how you did, and the podium. The phone never learns
// the right reply before the host reveals it.
import {
  readMatchPrompt,
  readMatchSolution,
  type MatchPrompt,
} from '@whylikedis/games';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Callout } from '@/components/ui/callout';
import { AnswerPad, choiceKey } from '@/components/ui/games/answer-pad';
import {
  LiveRoom,
  useRoom,
  useSecondsLeft,
} from '@/components/ui/games/live-room';
import { Podium } from '@/components/ui/games/podium';
import {
  cleanName,
  formatJoinCode,
  normalizeJoinCode,
  roomStandings,
  type RoomRejection,
  type RoomState,
} from '@/components/ui/games/room-model';
import { TimerRing } from '@/components/ui/games/timer-ring';
import { Input } from '@/components/ui/input';
import { Cluster, Stack } from '@/components/ui/stack';
import { Typography } from '@/components/ui/typography';
import { JOIN_TITLE } from '../copy';
import {
  ROOMS_ACROSS_DEVICES,
  saveName,
  savedName,
  useDeviceId,
  useRoomTransport,
} from '@/lib/rooms';

const REJECTED: Partial<Record<RoomRejection, string>> = {
  locked: 'The host has locked the room. Ask them to open it.',
  expired: 'This code has run out. Ask the host for a new one.',
  full: 'The room is full.',
  removed: 'The host removed you from this room.',
  'name-empty': 'Type a name first.',
  'name-taken': 'Someone in the room has that name. Try another.',
  closed: 'This game has ended.',
};

const ordinal = (n: number) => {
  const rule = new Intl.PluralRules('en-US', { type: 'ordinal' }).select(n);
  return `${n}${{ one: 'st', two: 'nd', few: 'rd' }[rule as 'one'] ?? 'th'}`;
};

export function PlayerRoom({ initialCode }: { initialCode: string | null }) {
  const code = initialCode ? normalizeJoinCode(initialCode) : null;
  // Submitting the code form swaps it for the room, so the Join button that had focus is removed and
  // focus falls to <body>. Only a visit that came through the form hands focus on; arriving by the
  // QR link must not pull it.
  const typedHere = useRef(false);
  if (code) return <Room code={code} focusOnMount={typedHere.current} />;
  // The page's own heading: /play shows this form under its own.
  return (
    <Stack gap="md">
      <Typography as="h1" variant="h2">
        {JOIN_TITLE}
      </Typography>
      <CodeForm bad={!!initialCode} onJoin={() => (typedHere.current = true)} />
    </Stack>
  );
}

export function CodeForm({
  bad,
  onJoin,
}: {
  bad: boolean;
  onJoin?: () => void;
}) {
  const router = useRouter();
  const [value, setValue] = useState('');
  const [error, setError] = useState(
    bad ? 'That code does not look right.' : '',
  );
  return (
    <form
      className="grid max-w-prose gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const code = normalizeJoinCode(value);
        if (!code) return setError('A code has six letters and numbers.');
        onJoin?.();
        router.push(`/play/join/?code=${code}`);
      }}
    >
      <label htmlFor="room-code" className="grid gap-2">
        <Typography variant="ui">The code on the big screen</Typography>
        <Input
          id="room-code"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError('');
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          inputMode="text"
          placeholder="K7Q 4MZ"
          aria-invalid={!!error || undefined}
          aria-describedby={error ? 'room-code-error' : undefined}
          className="font-mono text-2xl tracking-widest uppercase"
        />
      </label>
      {error && (
        <Typography
          id="room-code-error"
          variant="ui-sm"
          tone="destructive"
          role="alert"
        >
          {error}
        </Typography>
      )}
      <div>
        <Button type="submit" size="lg">
          Join
        </Button>
      </div>
    </form>
  );
}

function Room({ code, focusOnMount }: { code: string; focusOnMount: boolean }) {
  const selfId = useDeviceId();
  const { transport, status } = useRoomTransport(
    'player',
    selfId ? code : null,
  );
  const [problem, setProblem] = useState<string | null>(null);
  const { room, send, now } = useRoom({
    transport,
    selfId: selfId ?? '',
    code,
    onRejected: (reason) => setProblem(REJECTED[reason] ?? null),
  });
  const [name, setName] = useState('');
  const [joining, setJoining] = useState(false);
  useEffect(() => setName(savedName()), []);

  const inRoom =
    !!room && !!selfId && room.players.some((p) => p.id === selfId);

  // Keep keyboard focus in step with what replaced the form: the waiting line, then the name field.
  const stage = !room ? 'finding' : !inRoom ? 'name' : 'in';
  useEffect(() => {
    if (!focusOnMount) return;
    const id = { finding: 'finding-room', name: 'player-name', in: '' }[stage];
    document.getElementById(id)?.focus();
  }, [focusOnMount, stage]);

  // Once in, the screen under the player's fingers is replaced as the room moves on (the name form
  // for the lobby, one round's pad for the next, a round for the podium), and the button that had
  // focus goes with it. Hand focus to the new screen's heading, but only when it was dropped: a
  // phone that never used the keyboard, or focus the player moved elsewhere, is left alone.
  const hadFocus = useRef(false);
  useEffect(() => {
    const note = () => {
      if (document.activeElement !== document.body) hadFocus.current = true;
    };
    document.addEventListener('focusin', note);
    return () => document.removeEventListener('focusin', note);
  }, []);
  const screen = inRoom ? `${room?.phase}:${room?.round}` : '';
  useEffect(() => {
    if (!screen || !hadFocus.current) return;
    if (document.activeElement && document.activeElement !== document.body)
      return;
    const root = document.querySelector<HTMLElement>('[data-phase]');
    const target = root?.querySelector<HTMLElement>('h1') ?? root;
    target?.setAttribute('tabindex', '-1');
    target?.classList.add('outline-none');
    target?.focus();
  }, [screen]);

  // The join is sent again for about 15 s; past that, say so instead of spinning forever.
  useEffect(() => {
    if (!joining || inRoom || problem) return;
    const t = setTimeout(
      () =>
        setProblem(
          'The room did not answer. Check your connection and try again.',
        ),
      18_000,
    );
    return () => clearTimeout(t);
  }, [joining, inRoom, problem]);

  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = cleanName(name);
    if (!clean || !selfId) return setProblem(REJECTED['name-empty']!);
    setProblem(null);
    saveName(clean);
    setJoining(true);
    send({ type: 'join', playerId: selfId, name: clean });
  };

  const header = (
    <Cluster gap="sm" className="justify-between">
      <Typography variant="ui-sm" tone="muted">
        Room <span className="font-mono">{formatJoinCode(code)}</span>
      </Typography>
      {status === 'retrying' && (
        <Typography variant="ui-sm" tone="muted" role="status">
          Reconnecting…
        </Typography>
      )}
    </Cluster>
  );

  if (!room)
    return (
      <Stack gap="md">
        {header}
        <Typography
          tone="muted"
          role="status"
          id="finding-room"
          tabIndex={-1}
          className="outline-none"
        >
          {ROOMS_ACROSS_DEVICES
            ? 'Finding the room…'
            : 'Finding the room… In this preview, the host must be open in another tab of this browser.'}
        </Typography>
        <Button variant="outline" render={<Link href="/play/join/" />}>
          Type another code
        </Button>
      </Stack>
    );

  if (!inRoom)
    return (
      <Stack gap="md">
        {header}
        {room.phase === 'closed' ? (
          <Typography>This game has ended.</Typography>
        ) : (
          <form onSubmit={join} className="grid max-w-prose gap-4">
            <div className="grid gap-2">
              <Typography as="h1" variant="h2" id="player-name-label">
                Your name for this game
              </Typography>
              <Typography variant="ui-sm" tone="muted" id="player-name-hint">
                Everyone in the room sees it. A first name or a nickname is
                fine.
              </Typography>
              <Input
                id="player-name"
                aria-labelledby="player-name-label"
                aria-describedby={
                  problem
                    ? 'player-name-hint player-name-problem'
                    : 'player-name-hint'
                }
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={24}
                autoComplete="nickname"
                spellCheck={false}
                className="text-lg"
              />
            </div>
            {problem && (
              <Typography
                id="player-name-problem"
                variant="ui-sm"
                tone="destructive"
                role="alert"
              >
                {problem}
              </Typography>
            )}
            <div>
              <Button type="submit" size="lg" loading={joining && !problem}>
                Join the game
              </Button>
            </div>
          </form>
        )}
      </Stack>
    );

  return (
    <Stack gap="lg" data-phase={room.phase}>
      {header}
      <InRoom room={room} selfId={selfId!} send={send} now={now} />
    </Stack>
  );
}

function InRoom({
  room,
  selfId,
  send,
  now,
}: {
  room: RoomState;
  selfId: string;
  send: ReturnType<typeof useRoom>['send'];
  now: () => number;
}) {
  const standings = roomStandings(room);
  const me = standings.find((e) => e.id === selfId);
  const prompt = readMatchPrompt(room.prompt);
  const solution = readMatchSolution(room.solution);

  switch (room.phase) {
    case 'lobby':
      return (
        <LiveRoom.Lobby
          players={room.players}
          selfId={selfId}
          hideAway
          labels={{ waiting: 'You are in. The game starts on the big screen.' }}
        />
      );
    case 'countdown':
      return (
        <Stack gap="md" className="items-center py-8 text-center">
          <Typography variant="ui" tone="muted">
            Get ready
          </Typography>
          <LiveRoom.Countdown startsAt={room.startsAt} now={now} />
        </Stack>
      );
    case 'question':
    case 'reveal':
      return prompt ? (
        <Round
          room={room}
          now={now}
          prompt={prompt}
          correct={room.phase === 'reveal' ? (solution?.correct ?? null) : null}
          selfId={selfId}
          onPick={(id) =>
            send({
              type: 'answer',
              playerId: selfId,
              value: id,
              at: Date.now(),
            })
          }
          after={
            room.phase === 'reveal' && (
              <Stack gap="sm">
                {me && (
                  <Typography variant="ui" role="status">
                    You are {ordinal(me.rank)} of {standings.length}, with{' '}
                    {me.score.toLocaleString('en-US')} points.
                  </Typography>
                )}
                {solution && (
                  <Link
                    href={solution.href}
                    target="_blank"
                    data-tap="box"
                    className="text-primary underline underline-offset-4"
                  >
                    Read the whole answer and its sources
                    <span className="sr-only"> (opens in a new tab)</span>
                  </Link>
                )}
              </Stack>
            )
          }
        />
      ) : (
        <Typography tone="muted">Watch the big screen.</Typography>
      );
    case 'podium':
      return (
        <Stack gap="md">
          <Typography as="h1" variant="h2">
            {me ? `You finished ${ordinal(me.rank)}` : 'Final standings'}
          </Typography>
          <Podium
            entries={standings.map((e) => ({
              id: e.id,
              name: e.name,
              score: e.score,
            }))}
            currentId={selfId}
          />
          <Button variant="outline" render={<Link href="/daily/" />}>
            Play today’s question
          </Button>
        </Stack>
      );
    default:
      return (
        <Stack gap="md">
          <Typography as="h1" variant="h2">
            The game has ended
          </Typography>
          <Button variant="outline" render={<Link href="/facts/" />}>
            Read the answers
          </Button>
        </Stack>
      );
  }
}

function Round({
  room,
  now,
  prompt,
  correct,
  selfId,
  onPick,
  after,
}: {
  room: RoomState;
  now: () => number;
  prompt: MatchPrompt;
  correct: string | null;
  selfId: string;
  onPick: (id: string) => void;
  after: React.ReactNode;
}) {
  // What this phone picked shows at once; the host's copy confirms it.
  const [picked, setPicked] = useState<{ round: number; id: string } | null>(
    null,
  );
  const answered = room.answers[selfId]?.value;
  const value =
    typeof answered === 'string'
      ? answered
      : picked?.round === room.round
        ? picked.id
        : null;
  const left = useSecondsLeft(
    room.phase === 'question' ? room.endsAt : null,
    now,
  );
  return (
    <Stack gap="md">
      <Cluster gap="sm" className="justify-between">
        <Typography variant="ui-sm" tone="muted">
          Round {prompt.round} of {prompt.rounds}
        </Typography>
        {room.phase === 'question' && room.endsAt !== null && (
          <TimerRing
            seconds={prompt.seconds}
            deadline={room.endsAt}
            now={now}
            size="sm"
          />
        )}
      </Cluster>
      <Typography as="h1" variant="h3" className="text-balance">
        “{prompt.claim}”
      </Typography>
      <AnswerPad
        choices={prompt.choices.map((c) => ({ id: c.id, label: c.text }))}
        value={value}
        closed={left === 0}
        correct={correct}
        points={correct ? (room.lastPoints[selfId] ?? 0) : null}
        locale="en-US"
        labels={{
          group: 'Which reply answers it?',
          result: ({ outcome, points }) => {
            const i = prompt.choices.findIndex((c) => c.id === correct);
            const right = `The right reply was ${choiceKey(i)}.`;
            return outcome === 'correct'
              ? `Right. +${(points ?? 0).toLocaleString('en-US')} points.`
              : outcome === 'missed'
                ? `No answer this time. ${right}`
                : `Not this time. ${right}`;
          },
        }}
        onPick={(id) => {
          setPicked({ round: room.round, id });
          onPick(id);
        }}
      />
      {after}
    </Stack>
  );
}
