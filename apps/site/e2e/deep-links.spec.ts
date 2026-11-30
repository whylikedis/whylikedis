// A fact's address opens that fact: /answers/<id>/#fact-<n>, on a fresh visit and after a refresh.
// Before, the facts were a closed accordion with no ids, so a shared fact landed on the page top.
// That every link and anchor of the built site lands is check.mjs's job; this is what only a
// browser can see.
import { expect, settle, test } from './fixtures';
import { PAGES } from './pages';

const answer = PAGES.find((p) => p.route === '/answers/[id]')!;

test('a fact address opens that fact, and a refresh keeps it open', async ({
  page,
}) => {
  await page.goto(`${answer.path}#fact-2`);
  await settle(page);
  const fact = page.locator('#fact-2');
  await expect(fact.getByRole('button')).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await expect(page.locator('#fact-1').getByRole('button')).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await expect(fact).toBeInViewport();
  await page.reload();
  await settle(page);
  await expect(fact.getByRole('button')).toHaveAttribute(
    'aria-expanded',
    'true',
  );
});
