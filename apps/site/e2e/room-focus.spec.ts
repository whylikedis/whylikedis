// Keyboard focus on a player's phone as the room moves on: the form button that had it is removed
// (name form to lobby), the pad is replaced (round to podium). Focus must land somewhere, not <body>.
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

test.beforeEach(() => test.setTimeout(120_000));

const active = (p: Page) =>
  p.evaluate(() => {
    const a = document.activeElement;
    return a && a !== document.body
      ? `${a.tagName.toLowerCase()}${a.id ? '#' + a.id : ''}`
      : 'body';
  });

for (const width of [375, 1280])
  test.describe(`a player who tabbed in, at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });
    test('keeps keyboard focus as the room moves on', async ({
      page: host,
      openPage,
    }) => {
      await host.goto('/play/host/');
      const code = (
        await host.locator('[data-slot="join-code-value"]').innerText()
      ).replace(/\s/g, '');
      const phone = await openPage();
      await phone.goto(`/play/join/?code=${code}`);
      const name = phone.getByLabel('Your name for this game');
      await name.focus();
      await phone.keyboard.type('Dana');
      await phone.keyboard.press('Enter');
      await expect(phone.getByText('You are in')).toBeVisible();
      const seen: Record<string, string> = { lobby: await active(phone) };
      await host.getByRole('button', { name: 'Start' }).click();
      const phase = phone.locator('[data-phase]').first();
      for (let round = 1; ; round++) {
        await expect(phase).toHaveAttribute('data-phase', 'question', {
          timeout: 20_000,
        });
        seen[`question${round}`] = await active(phone);
        const tile = phone.locator('[data-slot="answer-pad-choice"]').first();
        await tile.focus();
        await phone.keyboard.press('b');
        await expect(
          phone.locator('[data-slot="answer-pad-status"]'),
        ).toContainText('Answer in');
        await expect(phase).toHaveAttribute('data-phase', 'reveal', {
          timeout: 20_000,
        });
        seen[`reveal${round}`] = await active(phone);
        if (
          await host.getByRole('button', { name: 'Show the podium' }).count()
        ) {
          await host.getByRole('button', { name: 'Show the podium' }).click();
          break;
        }
        await host.getByRole('button', { name: 'Next round' }).click();
      }
      await expect(phase).toHaveAttribute('data-phase', 'podium');
      seen.podium = await active(phone);
      // Round one's tiles are not focused yet, so only the moves that dropped focus are checked.
      const { question1: _first, ...moved } = seen;
      for (const [where, el] of Object.entries(moved))
        expect(el, `focus after ${where}`).not.toBe('body');
    });
  });
