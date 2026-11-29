'use client';

import { useEffect } from 'react';
import {
  ErrorFallback,
  type ErrorFallbackProps,
} from '@/components/ui/patterns/error-fallback';
import { THEME_SCRIPT } from '@/lib/theme-script';
import './typefaces';

// The styled error screen, and everything only it needs. It is loaded when an error happens
// (lazy-error-fallback), so none of this is in a page's first load: not the fallback, not the
// typefaces' setup, and not the theme script, which the root layout already inlines in the page.
//
// When the root layout itself throws, app/global-error.tsx replaces it, and its own <html> has no
// theme script. This runs the same one once the screen is up, so the reader's text size and contrast
// still apply (a moment after the static message, not before the first paint).
export function ErrorScreen(props: ErrorFallbackProps) {
  useEffect(() => {
    const s = document.createElement('script');
    s.textContent = THEME_SCRIPT;
    document.head.append(s);
    s.remove();
  }, []);
  return <ErrorFallback {...props} />;
}
