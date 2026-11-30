// The plain text links on a fact page and the daily card ("source" beside a quote, "See sessions",
// "The full answer and every quote") at 320px and 768px: a thumb on the line above or below the
// link still lands on it (44px hit area), and each "source" link says whose source it is, so a
// screen reader's list of links is not a column of "source".
import type { Page } from '@playwright/test';
import { expect, settle, test } from './fixtures';

const ANSWER = '/answers/era7-slogan-history-and-meanings/';

/** Do the points 21px above and below the link's centre still land on it? */
const hitArea = (page: Page, link: ReturnType<Page['locator']>) =>
  link.evaluate((el) => {
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    const at = (dy: number) => {
      const hit = document.elementFromPoint(
        r.left + r.width / 2,
        r.top + r.height / 2 + dy,
      );
      return !!hit && (hit === el || el.contains(hit));
    };
    return { above: at(-21), below: at(21) };
  });

const expectTall = async (
  page: Page,
  link: ReturnType<Page['locator']>,
  sides: ('above' | 'below')[] = ['above', 'below'],
) => {
  const hit = await hitArea(page, link);
  expect(
    sides.filter((side) => !hit[side]),
    `${await link.textContent()}: sides not covered`,
  ).toEqual([]);
};

for (const width of [320, 768]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    test('answer page: every "source" link has a 44px hit area and names its speaker', async ({
      page,
    }) => {
      await page.goto(ANSWER);
      await settle(page);
      const links = page.locator('a[data-intent="answer_source"]', {
        hasText: /^source$/i,
      });
      expect(await links.count()).toBeGreaterThanOrEqual(3);
      const names: string[] = [];
      for (const link of await links.all()) {
        names.push((await link.getAttribute('aria-label')) ?? 'source');
        expect(
          await hitArea(page, link),
          `hit area of ${names.at(-1)}`,
        ).toEqual({ above: true, below: true });
      }
      expect(
        names.filter((n) => !/^Source for .{3,}/.test(n)),
        'links that do not say whose source they are',
      ).toEqual([]);
      expect(new Set(names).size, 'distinct names').toBe(names.length);
    });

    test("See sessions (and the daily card's links) have a 44px hit area", async ({
      page,
    }) => {
      await page.goto(ANSWER);
      await settle(page);
      await expectTall(page, page.getByRole('link', { name: 'See sessions' }));
      // The daily card keeps its answer behind a button, and its cards turn over, so a pointer
      // test there is timing-dependent. Its links are checked for the same 13px pad instead.
      await page.goto('/daily/');
      await settle(page);
      await page.locator('[data-slot="recall-card-reveal"]').click();
      await settle(page);
      for (const name of ['See sessions', /^The full answer/]) {
        const pad = await page
          .getByRole('link', { name })
          .evaluate((el) => getComputedStyle(el).borderTopWidth);
        expect(pad, `${name} pad`).toBe('13px');
      }
    });
  });
}

// Forced colours (Windows High Contrast, and what the nightly's "more contrast" run applies in
// Firefox) paint a transparent border in a system colour. The 13px pad that makes a text link
// tall enough to tap must stay invisible there, or each "source" link grows a box.
test('forced colours: the tap pad on a text link is not painted', async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto(ANSWER);
  await settle(page);
  const link = page.locator('a[data-intent="answer_source"][data-tap]').first();
  const { pad, canvas } = await link.evaluate((el) => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.color = 'Canvas';
    const canvas = getComputedStyle(probe).color;
    probe.remove();
    return { pad: getComputedStyle(el).borderTopColor, canvas };
  });
  expect(['rgba(0, 0, 0, 0)', canvas], 'pad colour').toContain(pad);
});
