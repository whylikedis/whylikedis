// The "What's new" list links each new answer by its claim, in a line of text 18px tall. A thumb
// on the line above or below still has to land on that link (a 44px hit area, the same pad the
// other text links carry), at the three phone and tablet widths the site is read at.
import { expect, settle, test } from './fixtures';

for (const width of [320, 390, 768]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    test('every answer link in the updates list has a 44px hit area', async ({
      page,
    }) => {
      await page.goto('/updates/');
      await settle(page);
      const links = page.locator('main a[href^="/answers/"]');
      expect(await links.count()).toBeGreaterThanOrEqual(1);
      const missed = await links.evaluateAll((els) =>
        els.flatMap((el) => {
          el.scrollIntoView({ block: 'center', behavior: 'instant' });
          // A link that wraps has one box per line: above is tested by its first line, below by
          // its last, at an x every line covers.
          const rects = [...el.getClientRects()];
          const x =
            (Math.max(...rects.map((q) => q.left)) +
              Math.min(...rects.map((q) => q.right))) /
            2;
          return (['above', 'below'] as const)
            .filter((side) => {
              const r = side === 'above' ? rects[0] : rects[rects.length - 1];
              const hit = document.elementFromPoint(
                x,
                r.top + r.height / 2 + (side === 'above' ? -21 : 21),
              );
              return !(hit && (hit === el || el.contains(hit)));
            })
            .map((side) => `${el.textContent?.trim().slice(0, 30)} (${side})`);
        }),
      );
      expect(missed).toEqual([]);
    });
  });
}
