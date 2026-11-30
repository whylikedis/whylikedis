// A source chip names the first publisher and "+N" for the rest. At 320px (400% zoom on a desktop,
// the WCAG reflow width) the answer's list is only ~182px wide, and a long publisher name pushed
// the "+N" under the chip's ellipsis, so the reader could not tell how many sources stood behind
// the sentence.
import { expect, settle, test } from './fixtures';

test.use({ viewport: { width: 320, height: 700 } });

for (const id of [
  'era5-genocide-claim',
  'era5-october-7-attack',
  'era7-slogan-history-and-meanings',
]) {
  test(`answer ${id}: no source chip hides its "+N" at 320px`, async ({
    page,
  }) => {
    await page.goto(`/answers/${id}/`);
    await settle(page);
    const clipped = await page.evaluate(() =>
      [
        ...document.querySelectorAll<HTMLElement>(
          '[data-slot="citation-chip-label"]',
        ),
      ]
        .filter((e) => e.scrollWidth > e.clientWidth + 1)
        .map((e) => e.textContent),
    );
    expect(clipped).toEqual([]);
    const over = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(over).toBeLessThanOrEqual(0);
  });
}
