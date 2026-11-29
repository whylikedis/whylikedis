'use client';

import { lazy, Suspense, useEffect } from 'react';
import type { ErrorFallbackProps } from '@/components/ui/patterns/error-fallback';
import { reportError } from '@/lib/error-report-core';

// Interlace's ErrorFallback (and the model behind its words) is only for a page that has already
// failed, yet app/error.tsx and app/global-error.tsx are part of every page's first load. So the
// fallback is loaded when an error happens, not before: every other page keeps only the small core
// (error-report-core). Until it arrives, and if it cannot (the device went offline, which is a
// likely reason for a failure), a plain message with the same two ways out is shown.
type Props = ErrorFallbackProps;

function Plain({ error, reset, retry, where, onBack }: Props) {
  // The real fallback reports on mount; this one reports too, so a failure is never silent.
  useEffect(() => {
    reportError(error, where);
  }, [error, where]);
  return (
    <div className="space-y-4">
      <p className="font-heading text-xl font-semibold">
        Something went wrong here
      </p>
      <p className="text-muted-foreground">Try again in a moment.</p>
      <div className="flex gap-3">
        <button
          type="button"
          className="rounded-md border px-4 py-2"
          onClick={reset ?? retry}
        >
          Try again
        </button>
        {onBack && (
          <button
            type="button"
            className="rounded-md border px-4 py-2"
            onClick={onBack}
          >
            Go back
          </button>
        )}
      </div>
    </div>
  );
}

const Loaded = lazy(() =>
  import('@/components/ui/patterns/error-fallback').then(
    (m) => ({ default: m.ErrorFallback }),
    () => ({ default: Plain }),
  ),
);

export function ErrorFallback(props: Props) {
  return (
    <Suspense fallback={<p>Something went wrong here</p>}>
      <Loaded {...props} />
    </Suspense>
  );
}
