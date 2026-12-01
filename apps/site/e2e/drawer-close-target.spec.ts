// The small-screen menu drawer has a close "X" in its corner. It was 16x16px, a target a thumb
// misses; a tap that misses lands on the page behind. Every touch target is at least 44x44.
import { expect, settle, test } from './fixtures';

for (const width of [320, 390]) {
  test(`menu drawer close button is at least 44x44 at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto('/facts/');
    await settle(page);
    await page.getByRole('button', { name: 'Menu' }).click();
    const close = page.locator('[data-slot="drawer-close-x"]');
    await expect(close).toBeVisible();
    const box = await close.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
    // It still closes the menu.
    await close.click();
    await expect(close).toBeHidden();
  });
}
