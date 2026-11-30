// The booking flow at the narrowest width a reader can have (WCAG 1.4.10 reflow): on every step
// nothing pushes the page sideways or past the edge, and what a thumb presses is 44px tall.
// The site is English only (Hebrew and Arabic appear as marked quotations), so there is no RTL
// variant of this page to run.
import { expect, settle, test } from './fixtures';

test.use({ viewport: { width: 320, height: 640 } });

const measure = (page: import('@playwright/test').Page, sel: string) =>
  page.evaluate(
    (s) =>
      [...document.querySelectorAll<HTMLElement>(s)]
        .filter((el) => el.getClientRects().length)
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { h: Math.round(r.height), w: Math.round(r.width) };
        }),
    sel,
  );

const edges = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    return {
      sideways: document.documentElement.scrollWidth - vw,
      past: [
        ...document.querySelectorAll<HTMLElement>(
          'main button, main input:not([class*="sr-only"]), main textarea, main a',
        ),
      ]
        .filter((el) => el.getClientRects().length)
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 1 && (r.right > vw + 0.5 || r.left < -0.5);
        })
        .map((el) => el.textContent?.trim().slice(0, 30) || el.tagName),
    };
  });

test('booking at 320px: no sideways scroll, and day and Change buttons are 44px tall', async ({
  page,
}) => {
  await page.goto('/sessions/');
  await settle(page);
  const next = () => page.getByRole('button', { name: 'Continue' }).click();
  const steps: string[] = [];
  const check = async (name: string) => {
    expect(await edges(page), `${name}: edges`).toEqual({
      sideways: 0,
      past: [],
    });
    steps.push(name);
  };

  await check('who is it for');
  await next();
  await check('pick a day');
  const days = await measure(page, '[data-slot="calendar-day"]');
  expect(days.length).toBeGreaterThan(28);
  expect(
    days.filter((d) => d.h < 44),
    'calendar days under 44px tall',
  ).toEqual([]);
  await page
    .getByRole('button', { name: /^Wednesday, December 2, 2026/ })
    .click();
  await page.getByRole('radio', { name: /1:00/ }).click();
  await check('pick a time');
  await next();
  await page.getByRole('textbox', { name: 'Name' }).fill('Dana');
  await page.getByRole('textbox', { name: 'Email' }).fill('dana@example.com');
  await check('details');
  await next();
  await check('check');
  const change = await measure(
    page,
    '[data-slot="multi-step-form-summary"] button',
  );
  expect(change).toHaveLength(6);
  expect(
    change.filter((c) => c.h < 44 || c.w < 44),
    'Change buttons under 44px',
  ).toEqual([]);
  expect(steps).toHaveLength(5);
});
