// The facts page at 320px and 768px: a thumb 21px above or below the centre of an era jump pill
// or of a source link in a citation list still lands on that same link (a 44px hit area). The
// pills used to share their tap areas with the row above and below, so the one on top won.
import type { Page } from '@playwright/test';
import { expect, settle, test } from './fixtures';

type Probe = { name: string; missed: string[] };

/** Per link: which of the points 21px above and below its centre land on something else. */
const probe = (page: Page, selector: string): Promise<Probe[]> =>
  page.evaluate((sel) => {
    return [...document.querySelectorAll<HTMLElement>(sel)]
      .filter((el) => el.getClientRects().length)
      .map((el) => {
        el.scrollIntoView({ block: 'center', behavior: 'instant' });
        // A link that wraps has one box per line. A thumb above the link lands by its first line and
        // one below it by its last, at an x every line covers.
        const rects = [...el.getClientRects()];
        const x =
          (Math.max(...rects.map((q) => q.left)) +
            Math.min(...rects.map((q) => q.right))) /
          2;
        const missed = (['above', 'below'] as const).flatMap((side) => {
          const r = side === 'above' ? rects[0] : rects[rects.length - 1];
          const hit = document.elementFromPoint(
            x,
            r.top + r.height / 2 + (side === 'above' ? -21 : 21),
          );
          return hit && (hit === el || el.contains(hit)) ? [] : [side];
        });
        return { name: el.textContent?.trim().slice(0, 40) ?? '', missed };
      });
  }, selector);

for (const width of [320, 768]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    test('era jump pills each have a 44px hit area of their own', async ({
      page,
    }) => {
      await page.goto('/facts/');
      await settle(page);
      const pills = await probe(page, '[data-slot="tag-list"] a');
      expect(pills.length).toBeGreaterThanOrEqual(5);
      expect(pills.filter((p) => p.missed.length)).toEqual([]);
    });

    test('"Open the answer page" links have a 44px hit area', async ({
      page,
    }) => {
      await page.goto('/facts/');
      await settle(page);
      const links = await probe(
        page,
        '[data-slot="claim-card"] a[href^="/answers/"]',
      );
      expect(links.length).toBeGreaterThanOrEqual(1);
      expect(links.filter((l) => l.missed.length)).toEqual([]);
    });

    test('source links in the citation lists have a 44px hit area', async ({
      page,
    }) => {
      await page.goto('/facts/');
      await settle(page);
      // The lists sit in closed sections; a reader opens one before tapping a link in it.
      await page.evaluate(() =>
        document.querySelectorAll('details').forEach((d) => (d.open = true)),
      );
      const links = await probe(
        page,
        '[data-slot="claim-card"] li > ul > li > a',
      );
      expect(links.length).toBeGreaterThanOrEqual(3);
      expect(links.filter((l) => l.missed.length)).toEqual([]);
    });
  });
}
