// A search result shows about 160 characters of a page's description and cuts the rest mid-word;
// a shared link shows less. The answer pages built theirs from the first two answer sentences,
// which ran to 816 characters. This keeps whole sentences while they fit, and otherwise cuts at
// a word with an ellipsis, so a preview ends where a reader can see it end.
export const META_DESCRIPTION_MAX = 160;

export function metaDescription(
  text: string,
  max: number = META_DESCRIPTION_MAX,
): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  const sentences = flat.match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? [];
  let out = '';
  for (const s of sentences) {
    const next = `${out} ${s.trim()}`.trim();
    if (next.length > max) break;
    out = next;
  }
  if (out) return out;
  const cut = flat.slice(0, max - 1);
  const word = cut.slice(
    0,
    cut.lastIndexOf(' ') > 0 ? cut.lastIndexOf(' ') : cut.length,
  );
  return `${word.replace(/[\s,;:.\-–—]+$/, '')}…`;
}
