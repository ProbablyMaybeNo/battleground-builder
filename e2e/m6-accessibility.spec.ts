import AxeBuilder from '@axe-core/playwright';
import { writeFile } from 'node:fs/promises';
import { expect, test, type Locator, type Page } from '@playwright/test';

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function audit(page: Page, state: string) {
  const result = await new AxeBuilder({ page }).withTags(wcag).exclude('canvas').analyze();
  const violations = result.violations.map(({ id, impact, nodes }) => ({
    id, impact, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
  }));
  const path = test.info().outputPath(`axe-${state}.json`);
  await writeFile(path, JSON.stringify({
    state, violations, passedRules: result.passes.map(rule => rule.id),
    needsReview: result.incomplete.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) })),
  }, null, 2));
  await test.info().attach(`axe-${state}`, { path, contentType: 'application/json' });
  expect(violations.filter(({ impact, id }) => impact === 'serious' || impact === 'critical' || id === 'color-contrast'), state).toEqual([]);
}

function solidContrast(locator: Locator) {
  return locator.evaluate(node => {
    const luminance = (colour: string) => {
      const channels = colour.match(/[\d.]+/g)!.slice(0, 3).map(channel => Number(channel) / 255);
      const [r, g, b] = channels.map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const style = getComputedStyle(node);
    const foreground = luminance(style.color), background = luminance(style.backgroundColor);
    return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
  });
}

test('axe on Board with its drawer', async ({ page }) => {
  await page.goto('/#board');
  await button(page, 'Toggle Board panel').click();
  await expect(page.getByLabel('Board name')).toBeVisible();
  await audit(page, 'board');
  for (const selector of ['.guest-chip', '.account-button']) {
    const control = page.locator(selector);
    await control.hover();
    await expect.poll(() => solidContrast(control)).toBeGreaterThanOrEqual(4.5);
  }
});

test('axe on Simulate with the saved boards list open', async ({ page }) => {
  await page.goto('/#board');
  await button(page, 'Save board').click();
  await page.getByRole('tab', { name: 'Simulations' }).click();
  await page.getByRole('button', { name: /^Saved board:/ }).click();
  await expect(page.getByRole('listbox')).toBeVisible();
  await audit(page, 'simulate-boards');
});

test.describe('fresh browser accessibility', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('axe on Welcome', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Welcome to Battleground Builder' })).toBeFocused();
    await audit(page, 'welcome');
  });
});
