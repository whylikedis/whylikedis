// The accessibility pass every page is checked with. `withRules` REPLACES axe's tag selection
// instead of adding to it, so a condition that wants an extra rule needs a second pass: running
// `withTags(AA).withRules([...])` on one builder would run only the rule and skip everything else.
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

export const AA = [
  'wcag2a',
  'wcag2aa',
  'wcag21a',
  'wcag21aa',
  'wcag22aa',
  'best-practice',
];

/** The opt-in high-contrast setting promises AAA text contrast, on top of everything in AA. */
export const ENHANCED_RULES = ['color-contrast-enhanced'];

export type AxeRun = {
  violations: Awaited<ReturnType<AxeBuilder['analyze']>>['violations'];
  /** Every rule that ran and reached a verdict (passed or failed), across all passes. */
  ruleIds: string[];
};

export async function runAxe(
  page: Page,
  { enhanced = false }: { enhanced?: boolean } = {},
): Promise<AxeRun> {
  const passes = [await new AxeBuilder({ page }).withTags(AA).analyze()];
  if (enhanced)
    passes.push(
      await new AxeBuilder({ page }).withRules(ENHANCED_RULES).analyze(),
    );
  const ids = new Set<string>();
  const violations: AxeRun['violations'] = [];
  for (const r of passes) {
    for (const x of [...r.passes, ...r.violations]) ids.add(x.id);
    violations.push(...r.violations);
  }
  return { violations, ruleIds: [...ids].sort() };
}
