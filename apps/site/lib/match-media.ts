export const hasMatchMedia = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function';

/**
 * Whether `query` matches now. `false` where `matchMedia` does not exist.
 *
 * @example
 * ```ts
 * if (matchesMedia('(pointer: coarse)')) showTouchHint();
 * ```
 */
export function matchesMedia(query: string): boolean {
  return hasMatchMedia() ? window.matchMedia(query).matches : false;
}


/**
 * @interlace/ui — match-media
 *
 * `matchesMedia` without 'use client', so server modules (lib/scroll) get the
 * function and not a client reference. The hooks stay in media-query.
 */

// @interlace/match-media v1.0.0 — Interlace design system.
// Docs, props and live preview: https://ds.interlace.tools/c/match-media
// What changed since: https://ds.interlace.tools/c/match-media#history
// Generated banner — keep it, the upgrade diff reads this version.
