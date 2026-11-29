'use client';

import { recentErrors } from '@/lib/error-report-core';

// A page that throws while it renders, for the browser check of app/error.tsx
// (e2e/error-page.spec.ts). It exists ONLY in the e2e build: the `.e2e.tsx` extension is a page
// extension only when E2E_FIXTURES is set (next.config.ts, e2e/env.mjs). A real build has no such
// route, and check.mjs fails the build if it does. It is never listed in the sitemap.
//
// It throws in the browser, on hydration and on every retry, until the check sets `__e2eHeal`; the
// server render is a placeholder, so the static build of this route cannot fail.

const MARKER = 'e2e-crash-marker';

type Probe = Window & {
  /** The device-only log the fallback reported into: the same module the site's code uses. */
  __e2eRecentErrors?: typeof recentErrors;
  __e2eHeal?: boolean;
};

if (typeof window !== 'undefined') {
  (window as Probe).__e2eRecentErrors = recentErrors;
}

export default function CrashFixture() {
  if (typeof window === 'undefined') return <p>Crash fixture</p>;
  if (!(window as Probe).__e2eHeal) {
    throw new Error(`${MARKER}: this message must never be shown`);
  }
  return <h1>Crash fixture recovered</h1>;
}
