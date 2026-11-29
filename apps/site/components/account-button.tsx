'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AccountMenu, useAccount } from '@/components/ui/patterns/account-menu';
import {
  supabaseAccountAdapter,
  type AccountClient,
} from '@/lib/supabase/account-adapter';
import { reportError } from '@/lib/error-report-core';
import { AUTH_ENABLED } from '@/lib/supabase/config';
import { supabaseLater } from '@/lib/supabase/lazy';

// One adapter for the page's life: a new one would mean a new subscription.
const ADAPTER = AUTH_ENABLED
  ? supabaseAccountAdapter(
      supabaseLater as unknown as () => Promise<AccountClient>,
      (error) => reportError(error, 'account: profile'),
    )
  : null;
const LINKS = [{ label: 'Your account', href: '/account/' }] as const;

// The right end of the top bar: "Sign in" for a visitor, their photo and a menu once signed in.
// Pages stay static: the session is read here, in the browser.
export function AccountButton() {
  const state = useAccount(ADAPTER);
  const router = useRouter();
  const here = usePathname();
  if (!AUTH_ENABLED) return null;
  return (
    <AccountMenu
      state={state}
      signInHref="/sign-in/"
      here={here}
      links={LINKS}
      renderLink={(link) => <Link {...link} />}
      onSignOut={async () => {
        await (await supabaseLater()).auth.signOut();
        router.refresh();
      }}
    />
  );
}
