'use client';

import { ErrorFallback } from '@/components/ui/patterns/error-fallback';
import { THEME_SCRIPT } from '@/lib/theme-script';
import './typefaces';
import './globals.css';

// The last resort: the root layout itself threw, so there is no header, footer or page. It must
// bring its own <html> and <body>, and the styles the layout would have brought.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" data-density="comfortable" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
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
