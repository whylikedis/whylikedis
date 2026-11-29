// A route that throws while it renders shows app/error.tsx (Interlace's ErrorFallback) inside the
// site's own frame, moves focus to its title, offers a working Try again and Go back, shows neither
// the message nor a stack, and keeps the failure in the device-only log. The route
// (app/e2e-crash/page.e2e.tsx) exists only in the e2e build.
import { expect, test } from './fixtures';

const MARKER = 'e2e-crash-marker';
const CRASH = '/e2e-crash/';

type Probe = Window & {
  __e2eRecentErrors?: () => readonly {
    id: string;
    where: string;
    message: string;
    stack?: string;
    fatal: boolean;
    count: number;
  }[];
  __e2eHeal?: boolean;
};

// React logs the caught error to the console, and the browser logs the thrown one.
test.beforeEach(() => {
  test.info().annotations.push({ type: 'console-error', description: MARKER });
});

test('a page that throws shows the error page, not a blank screen', async ({
  page,
}) => {
  const sent: string[] = [];
  page.on('request', (r) => sent.push(`${r.url()} ${r.postData() ?? ''}`));
  await page.goto(CRASH);

  const title = page.locator('[data-slot="error-fallback-title"]');
  await expect(title).toHaveText('Something went wrong here');
  await expect(page.locator('section[role="alert"]')).toBeVisible();
  // Focus moved to the title, so a keyboard or screen-reader user lands on it.
  await expect(title).toBeFocused();
  // Inside the site's frame: the bar is still there.
  await expect(page.getByRole('banner')).toBeVisible();

  // Neither the message nor a stack is shown.
  const text = await page.locator('body').innerText();
  expect(text).not.toContain(MARKER);
  expect(text).not.toMatch(/\bat \S+ \(|\.tsx?:\d+/);

  // The failure is in the device-only log, once, and nothing was sent anywhere.
  const log = await page.evaluate(() =>
    (window as Probe).__e2eRecentErrors?.(),
  );
  const mine = (log ?? []).filter((r) => r.message.includes(MARKER));
  expect(mine).toHaveLength(1);
  expect(mine[0]).toMatchObject({ where: 'route', fatal: false });
  // The reference a person can quote is the log entry's.
  await expect(
    page.locator('[data-slot="error-fallback-reference"]'),
  ).toHaveText(`Reference: ${mine[0].id.slice(0, 4)}`);
  expect(sent.filter((s) => s.includes(MARKER))).toEqual([]);
});

test('Try again runs the boundary reset: the page comes back once it can render', async ({
  page,
}) => {
  await page.goto(CRASH);
  await expect(page.locator('section[role="alert"]')).toBeVisible();
  // The route's boundary (app/error.tsx), not the last-resort one: the site's bar is still there.
  await expect(page.getByRole('banner')).toBeVisible();

  // Still broken: Try again shows the error page again rather than doing nothing visible.
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('section[role="alert"]')).toBeVisible();

  await page.evaluate(() => {
    (window as Probe).__e2eHeal = true;
  });
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(
    page.getByRole('heading', { name: 'Crash fixture recovered' }),
  ).toBeVisible();
  await expect(page.locator('section[role="alert"]')).toHaveCount(0);
});

test('if the error screen cannot load, a plain one with the same ways out is shown and the failure is still logged', async ({
  page,
}) => {
  test
    .info()
    .annotations.push({ type: 'console-error', description: 'ERR_FAILED' });
  // Block only the lazily loaded chunk (the one holding the real fallback's title slot).
  await page.route('**/_next/static/**/*.js', async (route) => {
    const res = await route.fetch();
    const body = await res.text();
    if (body.includes('error-fallback-title')) return route.abort();
    return route.fulfill({ response: res, body });
  });
  try {
    await page.goto(CRASH);
    await expect(page.getByText('Something went wrong here')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Go back' })).toBeVisible();
    await expect(
      page.locator('[data-slot="error-fallback-title"]'),
    ).toHaveCount(0);
    // The plain fallback reports in an effect, which runs after the buttons are on screen.
    await expect
      .poll(async () => {
        const log = await page.evaluate(() =>
          (window as Probe).__e2eRecentErrors?.(),
        );
        return (log ?? []).filter((r) => r.message.includes(MARKER)).length;
      })
      .toBe(1);
  } finally {
    // A chunk request can still be inside route.fetch() when the test ends. Without this, its
    // "Response has been disposed" error lands on the next test of the worker. 'ignoreErrors'
    // does not wait for those handlers and silently catches what they throw after removal.
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  }
});

test('Go back leaves the broken page', async ({ page }) => {
  await page.goto('/');
  await page.goto(CRASH);
  await expect(page.getByRole('banner')).toBeVisible();
  await page.getByRole('button', { name: 'Go back' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('the crash page is never listed for real readers', async ({ page }) => {
  const sitemap = await page.request.get('/sitemap.xml');
  expect(sitemap.ok()).toBe(true);
  expect(await sitemap.text()).not.toContain('e2e-crash');
});
