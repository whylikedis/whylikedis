// A phone at 200% zoom is 195 CSS px wide. An answer page must still fit it: the "I want more on
// this" button used to keep its label on one line and push the page 16px past the screen.
import { expect, settle, test } from './fixtures';

test.use({ viewport: { width: 195, height: 800 } });

for (const id of [
  'era5-october-7-attack',
  'era7-slogan-history-and-meanings',
]) {
  test(`answer ${id}: no sideways scroll at 200% zoom on a phone`, async ({
    page,
  }) => {
    await page.goto(`/answers/${id}/`);
    await settle(page);
    const over = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(over).toBeLessThanOrEqual(0);
    const button = page.locator('[data-slot="interest-signal-button"]');
    await button.scrollIntoViewIfNeeded();
    const box = (await button.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(195);
  });
}
