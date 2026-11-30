// The daily card's two text links ("The full answer and every quote", "See sessions") carry an
// invisible 13px pad so a thumb lands on them. That pad must not reach into a button: a tap on the
// edge of the rating buttons (or any other control) has to hit the control it was aimed at, and a
// tap on a link has to hit the link. Checked on /daily/ and on a practice card, at three widths.
import type { Page } from '@playwright/test';
import { expect, settle, test } from './fixtures';

/** Every link in the open answer whose pad (its border box) overlaps another control's box. */
async function overlaps(page: Page) {
  return page.evaluate(() => {
    const links = [
      ...document.querySelectorAll<HTMLElement>(
        '[data-slot="recall-card-answer"] a[data-tap]',
      ),
    ];
    const controls = [
      ...document.querySelectorAll<HTMLElement>('button, a, [role="button"]'),
    ];
    const out: string[] = [];
    for (const link of links) {
      link.scrollIntoView({ block: 'center', behavior: 'instant' });
      const a = link.getBoundingClientRect();
      for (const other of controls) {
        if (other === link || link.contains(other) || other.contains(link))
          continue;
        const b = other.getBoundingClientRect();
        if (!b.width || !b.height) continue;
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (w > 0.5 && h > 0.5)
          out.push(
            `"${link.textContent?.trim()}" overlaps ${other.tagName.toLowerCase()} "${other.textContent?.trim().slice(0, 30)}" by ${w.toFixed(0)}x${h.toFixed(0)}px`,
          );
      }
    }
    return { count: links.length, out };
  });
}

for (const width of [320, 390, 768]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    for (const path of ['/daily/', '/daily/practice/']) {
      test(`${path}: no control's hit area overlaps the answer's links`, async ({
        page,
      }) => {
        await page.goto(path);
        await settle(page);
        await page.locator('[data-slot="recall-card-reveal"]').click();
        await settle(page);
        const { count, out } = await overlaps(page);
        expect(count, 'links in the answer').toBeGreaterThanOrEqual(2);
        expect(out).toEqual([]);
      });
    }
  });
}
