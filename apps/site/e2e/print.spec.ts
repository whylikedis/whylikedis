// What a parent prints. A page on paper has nothing to tap, so the header's menu and reading-settings
// buttons, which do nothing there, are left off; the wordmark stays so the page says where it came from.
import { expect, settle, test } from './fixtures';

test('a printed answer page has no menu or reading-settings buttons in its header', async ({
  page,
}) => {
  await page.goto('/answers/era5-genocide-claim/');
  await settle(page);
  await page.emulateMedia({ media: 'print' });
  const header = page.locator('header[data-slot="topbar"]');
  await expect(header.locator('[data-slot="wordmark"]')).toBeVisible();
  for (const control of await header.locator('button, nav').all())
    await expect(control).toBeHidden();
});
