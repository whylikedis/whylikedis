// The practice talk on the home page, by keyboard on a small phone: focus must never drop to the
// page when a control turns itself off, and "Show the whole conversation" must not push the
// control the reader is on below the fold.
import { expect, settle, test } from './fixtures';

test.use({ viewport: { width: 375, height: 667 } });

test('the practice talk keeps keyboard focus on a control and in view', async ({
  page,
}) => {
  await page.goto('/');
  await settle(page);
  const talk = page.locator('[data-slot="dialogue-stepper"]');
  const focused = () =>
    page.evaluate(() => document.activeElement?.textContent?.trim());
  await talk.getByRole('button', { name: 'What do I say?' }).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter'); // "What else?"

  // Show everything: the control stays on screen.
  const toggle = talk.getByRole('button', {
    name: 'Show the whole conversation',
  });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(talk).toHaveAttribute('data-mode', 'all');
  await expect(toggle).toHaveCount(0);
  const back = talk.getByRole('button', { name: 'Step through' });
  await expect(back).toBeFocused();
  await expect(back).toBeInViewport({ ratio: 0.9 });
  await page.keyboard.press('Enter');

  // Start over turns itself off: focus moves to the first choice, not the page.
  await talk.getByRole('button', { name: 'Start over' }).focus();
  await page.keyboard.press('Enter');
  await expect(
    talk.getByRole('button', { name: 'What do I say?' }),
  ).toBeFocused();

  // So does Back, from the second step.
  await page.keyboard.press('Enter');
  await talk.getByRole('button', { name: 'Back', exact: true }).focus();
  await page.keyboard.press('Enter');
  expect(await focused()).toBe('What do I say?');
});
