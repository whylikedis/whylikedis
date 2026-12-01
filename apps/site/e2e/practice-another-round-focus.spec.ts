// Keyboard only: finishing a practice round with "Not yet" and pressing "Another round" must not
// drop focus to <body>. The button leaves the page when the next round is dealt, so the new
// round's first heading takes focus and Tab goes on from there.
import { expect, settle, test } from './fixtures';

// A reader takes more than a frame to press the next key. Each answer's own focus step runs one
// animation frame later; it must be over before the next key, or it would take focus by luck.
const afterFrames = (page: import('@playwright/test').Page) =>
  page.evaluate(
    () =>
      new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );

for (const width of [375, 1280]) {
  test(`practice: "Another round" by keyboard keeps focus on the new round at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/daily/practice/');
    await settle(page);
    const reveal = page.locator('[data-slot="recall-card-reveal"]');
    const notYet = page.getByRole('button', { name: 'Not yet' });
    for (let i = 0; i < 20 && (await reveal.isVisible()); i++) {
      await reveal.focus();
      await page.keyboard.press('Enter');
      await expect(
        page.getByRole('region', { name: 'The answer' }),
      ).toBeFocused();
      await notYet.focus();
      await page.keyboard.press('Enter');
      await expect(
        reveal.or(page.locator('[data-slot="round-summary"]')),
      ).toBeVisible();
      await afterFrames(page);
    }
    const another = page.getByRole('button', { name: 'Another round' });
    await another.focus();
    await page.keyboard.press('Enter');
    await expect(reveal).toBeVisible();
    // Not <body>: a heading of the new round.
    await expect(page.locator('main h2').first()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(reveal).toBeFocused();
  });
}
