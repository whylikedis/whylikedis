'use client';

import { ErrorFallback } from './lazy-error-fallback';
import './globals.css';

// The last resort: the root layout itself threw, so there is no header, footer or page. It must
// bring its own <html> and <body>, and the styles the layout would have brought. Nothing else is
// in it: the typefaces, the theme script and the styled screen come with the lazy chunk, and only
// when this happens. Until then the page shows a plain message with the same two ways out, set in
// the fallback faces globals.css names.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" data-density="comfortable">
      {/* No metadata export here (a client component): React puts this title in the head. */}
      <title>Something went wrong · WhyLikeDIs</title>
      <body className="bg-background text-foreground font-body flex min-h-dvh flex-col">
        <main className="mx-auto w-full max-w-xl px-4 py-16">
          <ErrorFallback
            error={error}
            reset={reset}
            where="app"
            onBack={() => history.back()}
          />
        </main>
      </body>
    </html>
  );
}
