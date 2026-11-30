// The publisher names in an answer's "The record, in order" timeline are links that sat 21px tall
// (one line of text, no pad), so a thumb a little above or below one hit the quote beside it. They
// get the same 44px hit area as the "source" links (text-links.spec.ts): the point 21px above the
// link's first line and 21px below its last line still lands on it, at 320px and 768px.
import { expect, settle, test } from './fixtures';

// Each of these has a dated record; the first has nine publishers, several on two or three lines.
const ANSWERS = [
  '/answers/era5-genocide-claim/',
  '/answers/era5-october-7-attack/',
  '/answers/era7-slogan-history-and-meanings/',
];

for (const width of [320, 768]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    for (const path of ANSWERS) {
      test(`${path}: every record publisher link has a 44px hit area`, async ({
        page,
      }) => {
        await page.goto(path);
        await settle(page);
        const links = page.locator('a[data-intent="answer_source"]', {
          hasNotText: /^source$/i,
        });
        expect(await links.count()).toBeGreaterThanOrEqual(2);
        const missed: string[] = [];
        for (const link of await links.all()) {
          const hit = await link.evaluate((el) => {
            el.scrollIntoView({ block: 'center' });
            const rects = [...el.getClientRects()];
            const first = rects[0];
            const last = rects[rects.length - 1];
            const lands = (x: number, y: number) => {
              const hit = document.elementFromPoint(x, y);
              return !!hit && (hit === el || el.contains(hit));
            };
            return {
              name: el.textContent ?? '',
              above: lands(
                first.left + first.width / 2,
                first.top + first.height / 2 - 21,
              ),
              below: lands(
                last.left + last.width / 2,
                last.top + last.height / 2 + 21,
              ),
            };
          });
          if (!hit.above || !hit.below) {
            missed.push(
              `${hit.name} (${hit.above ? '' : 'above '}${hit.below ? '' : 'below'})`.trim(),
            );
          }
        }
        expect(missed, 'links a thumb can miss').toEqual([]);
      });
    }
  });
}
