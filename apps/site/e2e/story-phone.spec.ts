// The "How it works" story on a phone: the answer card is pinned under the top bar while three
// cards slide up from the foot of the screen. Whatever the pinned card shows at a step must stay
// readable beside the card that is up: on a 375px phone the third step's "Still argued" used to
// sit under the step card, and the sources line ran out of the screen.
import { expect, settle, test } from './fixtures';

for (const height of [667, 812]) {
  test.describe(`375x${height}`, () => {
    test.use({ viewport: { width: 375, height } });

    test('no text of the pinned answer card is covered by the step card or cut off', async ({
      page,
    }) => {
      await page.goto('/');
      await settle(page);
      const steps = page.locator('[data-slot="scroll-story-step"]');
      expect(await steps.count()).toBe(3);
      for (const i of [0, 1, 2]) {
        // The first card rests right under the pinned one (that is where the reader first sees it);
        // the others are read with their card in the middle of the screen.
        await steps.nth(i).evaluate((el, first) => {
          el.scrollIntoView({ block: 'center' });
          if (first) {
            const g = document.querySelector(
              '[data-slot="scroll-story-graphic"]',
            )!;
            scrollBy(
              0,
              el.getBoundingClientRect().top - g.getBoundingClientRect().bottom,
            );
          }
        }, i === 0);
        await page.waitForFunction(
          (n) =>
            document
              .querySelector('[data-slot="scroll-story"]')
              ?.getAttribute('data-step') === String(n),
          i,
        );
        const bad = await page.evaluate((n) => {
          const card = document
            .querySelectorAll('[data-slot="scroll-story-card"]')
            [n].getBoundingClientRect();
          const graphic = document.querySelector(
            '[data-slot="scroll-story-graphic"]',
          )!;
          const out: string[] = [];
          for (const el of graphic.querySelectorAll('p, span, q')) {
            if (
              ![...el.childNodes].some(
                (c) => c.nodeType === 3 && c.textContent!.trim(),
              )
            )
              continue;
            const r = el.getBoundingClientRect();
            if (!r.height) continue;
            const hidden = r.top < card.bottom && r.bottom > card.top;
            const cut = r.bottom > innerHeight;
            if (hidden || cut)
              out.push(
                `${hidden ? 'under the step card' : 'off screen'}: ${el.textContent!.trim().slice(0, 40)}`,
              );
          }
          return out;
        }, i);
        expect(bad, `step ${i + 1}`).toEqual([]);
      }
    });
  });
}
