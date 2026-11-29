'use client';

import { ErrorFallback } from '@/components/ui/patterns/error-fallback';

// A page that throws while it renders shows this inside the site's own header and footer, not a blank
// screen. The fallback reports the error once (to this device's log; nothing is sent anywhere) and
// the words are the kit's.
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-16">
      <ErrorFallback
        error={error}
        reset={reset}
        where="route"
        onBack={() => history.back()}
      />
    </div>
  );
}
