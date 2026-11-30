// A control that is off for now still has to be read. The practice talk on the home page opens with
// "Back" and "Start over" off, and they were painted at half strength: 2.35 to 1 against the card,
// so a parent saw two faint smudges. (axe skips disabled controls, so it never said so.)
import { expect, settle, test } from './fixtures';
import { DESKTOP, PHONE } from './conditions';

for (const viewport of [PHONE, DESKTOP]) {
  test.describe(`${viewport.width}`, () => {
    test.use({ viewport });

    test('the off controls of the practice talk read at 4.5 to 1', async ({
      page,
    }) => {
      await page.goto('/');
      await settle(page);
      const found = await page.evaluate(() => {
        type C = { r: number; g: number; b: number; a: number };
        const parse = (c: string): C => {
          const m = c.match(/[\d.]+/g)!.map(Number);
          return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 };
        };
        const lum = ({ r, g, b }: { r: number; g: number; b: number }) => {
          const f = (v: number) => {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
          };
          return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
        };
        const under = (el: Element) => {
          const layers: C[] = [];
          for (let n: Element | null = el; n; n = n.parentElement) {
            const c = parse(getComputedStyle(n).backgroundColor);
            if (c.a > 0) {
              layers.push(c);
              if (c.a >= 1) break;
            }
          }
          let base = { r: 255, g: 255, b: 255 };
          for (const c of layers.reverse())
            base = {
              r: c.r * c.a + base.r * (1 - c.a),
              g: c.g * c.a + base.g * (1 - c.a),
              b: c.b * c.a + base.b * (1 - c.a),
            };
          return base;
        };
        return [
          ...document.querySelectorAll<HTMLButtonElement>(
            '[data-slot="dialogue-stepper-controls"] button:disabled',
          ),
        ].map((el) => {
          let opacity = 1;
          for (let n: Element | null = el; n; n = n.parentElement)
            opacity *= Number(getComputedStyle(n).opacity);
          const fg = parse(getComputedStyle(el).color);
          const bg = under(el);
          const a = fg.a * opacity;
          const mixed = {
            r: fg.r * a + bg.r * (1 - a),
            g: fg.g * a + bg.g * (1 - a),
            b: fg.b * a + bg.b * (1 - a),
          };
          const [hi, lo] = [lum(mixed), lum(bg)].sort((x, y) => y - x);
          return {
            text: el.textContent?.trim(),
            ratio: Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100,
          };
        });
      });
      expect(
        found.length,
        'the practice talk starts with controls off',
      ).toBeGreaterThan(0);
      for (const c of found)
        expect(c.ratio, c.text).toBeGreaterThanOrEqual(4.5);
    });
  });
}
