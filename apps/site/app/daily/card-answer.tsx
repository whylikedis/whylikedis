// The answer side of a "What would you say?" card: the claim it checks, the reply in lines, the
// sources, and a link to the full answer. Shared by today's question and the practice round.
import Link from 'next/link';
import { Stack } from '@/components/ui/stack';
import { Typography } from '@/components/ui/typography';
import { TalkItThrough } from '../talk-it-through';
import type { DailyCard } from './daily-question';

export function CardAnswer({ card }: { card: DailyCard }) {
  return (
    <Stack gap="sm">
      <Typography variant="h3" as="p">
        {card.claim}
      </Typography>
      {card.lines.map((line, i) => (
        <Typography key={i} variant="body">
          {line}
        </Typography>
      ))}
      {card.sources.length ? (
        <Typography variant="caption" tone="muted">
          Sources: {card.sources.join(', ')}
        </Typography>
      ) : null}
      {card.verified ? (
        // The link's invisible 13px tap pad and the pad of "See sessions" below it need 26px
        // between their lines; the stack's gap is not enough once that line fits on one row.
        <div className="pb-3">
          <Link
            href={`/answers/${card.id}/`}
            data-tap=""
            className="text-primary text-sm font-medium underline underline-offset-4"
          >
            The full answer and every quote
          </Link>
        </div>
      ) : null}
      <TalkItThrough where="daily_answer" />
    </Stack>
  );
}

// Who makes the claim, and the claim in their words, in quotes: it is what people hear, which the
// answer checks, not ours.
export function heardOf(card: DailyCard) {
  return {
    who: card.heard?.who ? `${card.heard.who} says` : 'Someone says',
    prompt: card.heard ? `“${card.heard.quote}”` : `“${card.claim}”`,
  };
}
