import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Section } from '@/components/ui/section';
import { Typography } from '@/components/ui/typography';
import { AUTH_ENABLED } from '@/lib/supabase/config';
import { signInLead } from '@/lib/sign-in-lead';
import { shareOf } from '../share-cards';
import { pageMeta } from '@/lib/share-image';
import { SignInPanel } from './sign-in-panel';

export const metadata: Metadata = pageMeta({
  title: 'Sign in',
  description:
    'Sign in to keep your place in the daily question and your practice rounds.',
  path: '/sign-in/',
  share: shareOf(''),
});

export default function SignIn() {
  return (
    <Section container="prose" spacing="tight">
      <div className="mx-auto flex w-full max-w-96 flex-col gap-6">
        <div>
          <Typography as="h1" variant="h2">
            Sign in
          </Typography>
          {signInLead(AUTH_ENABLED) ? (
            <Typography variant="body" tone="muted" className="mt-2">
              {signInLead(AUTH_ENABLED)}
            </Typography>
          ) : null}
        </div>
        {/* The panel reads ?next= and ?error= from the address, so it renders on the client. */}
        <Suspense>
          <SignInPanel />
        </Suspense>
      </div>
    </Section>
  );
}
