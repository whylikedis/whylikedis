'use client';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { FeaturedIcon } from '@/components/ui/featured-icon';
import {
  ScrollStory,
  ScrollStoryStep,
} from '@/components/ui/patterns/scroll-story';
import { Stack } from '@/components/ui/stack';
import { Typography } from '@/components/ui/typography';
import { Ear, MessageCircle, MessagesSquare } from 'lucide-react';

const ICONS = [Ear, MessageCircle, MessagesSquare];

type Props = {
  steps: { kicker: string; title: string; body: string }[];
  // One real answer, word for word: the claim, its first line, its sources and what is argued.
  claim: string;
  says: string;
  sources: string[];
  argued?: string;
};

// The three steps of an answer, told on one real card that fills in as the reader scrolls:
// first what the kid heard, then what you say with its sources, then what is still argued.
// Wide, the card is pinned in its own column and fills in as the steps pass. On a phone the pinned
// card shares the screen with the step card and the chart used to sit under it, so it keeps only
// the claim (one line) and each step card carries its own part of the answer, without its icon, and steps two and three give their room to the answer instead of their intro line.
export function HowItWorksStory({
  steps,
  claim,
  says,
  sources,
  argued,
}: Props) {
  const saysBlock = (
    <Stack gap="xs">
      <Typography variant="ui-sm" tone="primary">
        You say
      </Typography>
      <Typography>{says}</Typography>
      <Typography variant="ui-sm" tone="muted">
        Sources: {sources.join(' · ')}
      </Typography>
    </Stack>
  );
  const arguedBlock = argued && (
    <Stack gap="xs">
      <Typography variant="ui-sm" tone="primary">
        Still argued
      </Typography>
      <Typography tone="muted">{argued}</Typography>
    </Stack>
  );
  const graphic = (step: number) => (
    <Card>
      <CardHeader>
        <Typography variant="ui-sm" tone="muted">
          Your kid heard
        </Typography>
        <Typography
          as="p"
          variant="h4"
          className={
            step >= 1 ? 'line-clamp-1 @3xl/story:line-clamp-none' : undefined
          }
        >
          “{claim}”
        </Typography>
      </CardHeader>
      <CardContent className="hidden @3xl/story:block">
        <Stack gap="md">
          {step >= 1 && (
            <div className="hidden @3xl/story:block">{saysBlock}</div>
          )}
          {step >= 2 && arguedBlock && (
            <div className="hidden @3xl/story:block">{arguedBlock}</div>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
  return (
    <ScrollStory graphic={graphic} side="end">
      {steps.map((s, i) => {
        const Icon = ICONS[i] ?? Ear;
        return (
          <ScrollStoryStep key={s.kicker}>
            <Stack gap="sm">
              <FeaturedIcon size="lg" className="hidden @3xl/story:flex">
                <Icon />
              </FeaturedIcon>
              <Typography variant="ui-sm" tone="primary">
                {i + 1} · {s.kicker}
              </Typography>
              <Typography as="h3" variant="h3">
                {s.title}
              </Typography>
              <Typography
                tone="muted"
                className={i > 0 ? 'hidden @3xl/story:block' : undefined}
              >
                {s.body}
              </Typography>
              {i === 1 && <div className="@3xl/story:hidden">{saysBlock}</div>}
              {i === 2 && arguedBlock && (
                <div className="@3xl/story:hidden">{arguedBlock}</div>
              )}
            </Stack>
          </ScrollStoryStep>
        );
      })}
    </ScrollStory>
  );
}
