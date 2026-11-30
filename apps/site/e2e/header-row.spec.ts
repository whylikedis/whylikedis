// The top bar is one row on a 375px phone (iPhone mini, SE and most Androids): the mark, the
// reading button, Sign in and Menu share a line. Before, they were 13px too wide, so the buttons
// wrapped under the mark and the bar grew from 90px to 142px on every page.
import { expect, settle, test } from './fixtures';

test.use({ viewport: { width: 375, height: 812 } });

for (const path of ['/', '/facts/', '/how-we-check/', '/daily/practice/']) {
  test(`${path}: the top bar's mark and buttons share one row at 375px`, async ({
    page,
  }) => {
    await page.goto(path);
    await settle(page);
    const tops = await page.evaluate(() => {
      const bar = document.querySelector('[data-slot="topbar"]') as HTMLElement;
      const mid = (el: Element) => {
        const r = el.getBoundingClientRect();
        return r.top + r.height / 2;
      };
      const mark = bar.querySelector('a[href="/"]') as HTMLElement;
      const signIn = bar.querySelector('a[href*="sign-in"]') as HTMLElement;
      const menu = [...bar.querySelectorAll('button')].find((b) =>
        /menu/i.test(b.textContent ?? ''),
      ) as HTMLElement;
      return { mark: mid(mark), signIn: mid(signIn), menu: mid(menu) };
    });
    expect(Math.abs(tops.signIn - tops.mark)).toBeLessThan(20);
    expect(Math.abs(tops.menu - tops.mark)).toBeLessThan(20);
  });
}
