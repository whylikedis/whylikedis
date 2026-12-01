import type { Metadata } from 'next';
import { Section } from '@/components/ui/section';
import { Typography } from '@/components/ui/typography';
import { pageMeta } from '@/lib/share-image';
import { shareOf } from '../share-cards';
import { AccountView } from './account-view';

export const metadata: Metadata = pageMeta({
  title: 'Your account',
  description: 'Your sign-in and what is saved to your account.',
  path: '/account/',
  share: shareOf(''),
});

export default function Account() {
  return (
    <Section container="prose" spacing="tight">
      <Typography as="h1" variant="h2">
        Your account
      </Typography>
      <AccountView />
    </Section>
  );
}
