export async function copyText(text: string): Promise<boolean> {
  // No navigator, no clipboard or a refusal all throw, and all mean "not copied".
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Whether the native share sheet exists here (`navigator.share`).
 *
 * @example
 * ```ts
 * const label = canShare() ? 'Share' : 'Copy link';
 * ```
 */
export function canShare(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

/**
 * Opens the native share sheet. Resolves `'shared'`, `'cancelled'` (the user
 * closed it) or `'unsupported'` / `'failed'`.
 *
 * @example
 * ```ts
 * if ((await share({ url })) === 'unsupported') await copyText(url);
 * ```
 */
export async function share(
  data: ShareData,
): Promise<'shared' | 'cancelled' | 'unsupported' | 'failed'> {
  if (!canShare()) return 'unsupported';
  try {
    await navigator.share(data);
    return 'shared';
  } catch (error) {
    return (error as { name?: string } | null)?.name === 'AbortError' ? 'cancelled' : 'failed';
  }
}

/**
 * @interlace/ui — clipboard
 *
 * Copy and share as promises that resolve to what happened, never reject: an
 * insecure context, a sandboxed frame or a denied permission is `false`, and
 * the caller shows its fallback instead of catching.
 */

/**
 * Writes `text` to the clipboard. Resolves `true` when it was written.
 *
 * @example
 * ```ts
 * if (await copyText(url)) setCopied(true);
 * ```
 */

// @interlace/clipboard v1.0.1 — Interlace design system.
// Docs, props and live preview: https://ds.interlace.tools/c/clipboard
// What changed since: https://ds.interlace.tools/c/clipboard#history
// Generated banner — keep it, the upgrade diff reads this version.
