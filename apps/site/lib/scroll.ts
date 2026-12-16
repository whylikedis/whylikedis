import { matchesMedia } from '@/lib/match-media';

// @interlace/scroll v1.0.1 — Interlace design system.
// Docs, props and live preview: https://ds.interlace.tools/c/scroll
// What changed since: https://ds.interlace.tools/c/scroll#history
// Generated banner — keep it, the upgrade diff reads this version.

/**
 * @interlace/ui — scroll
 *
 * Scrolling an element into view without forcing motion on a reader who turned
 * it off: `smooth` becomes `instant` under `prefers-reduced-motion: reduce`.
 */

/**
 * `el.scrollIntoView(options)`, with `behavior: 'smooth'` downgraded to
 * `'instant'` when the reader prefers reduced motion. A no-op where the element
 * or the method is missing (jsdom, a detached ref).
 *
 * @example
 * ```ts
 * scrollIntoView(heading, { block: 'nearest' });
 * scrollIntoView(target, { behavior: 'smooth', block: 'start' });
 * ```
 */
export function scrollIntoView(
  el: Element | null | undefined,
  options?: ScrollIntoViewOptions,
): void {
  if (!el || typeof el.scrollIntoView !== 'function') return;
  const reduce =
    options?.behavior === 'smooth' && matchesMedia('(prefers-reduced-motion: reduce)');
  el.scrollIntoView(reduce ? { ...options, behavior: 'instant' } : options);
}
