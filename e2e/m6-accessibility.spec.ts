import AxeBuilder from '@axe-core/playwright';
import { writeFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { openLoad } from './panels';

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function audit(page: Page, state: string) {
  const result = await new AxeBuilder({ page }).withTags(wcag).exclude('canvas').analyze();
  const violations = result.violations.map(({ id, impact, nodes }) => ({
    id, impact, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
  }));
  const path = test.info().outputPath(`axe-${state}.json`);
  await writeFile(path, JSON.stringify({ state, violations, passedRules: result.passes.map(rule => rule.id) }, null, 2));
  await test.info().attach(`axe-${state}`, { path, contentType: 'application/json' });
  expect(violations.filter(({ impact, id }) => impact === 'serious' || impact === 'critical' || id === 'color-contrast'), state).toEqual([]);
}

test('axe on Board with its drawer', async ({ page }) => {
  await page.goto('/#board');
  await button(page, 'Toggle Board panel').click();
  await expect(page.getByLabel('Board name')).toBeVisible();
  await audit(page, 'board');
});

test('axe on Library with a new stat and the discard dialog', async ({ page }) => {
  await page.goto('/#library');
  await button(page, 'New stat').click();
  await expect(button(page, 'Save stat')).toBeVisible();
  await audit(page, 'library');
  const name = page.getByRole('textbox', { name: 'Stat name', exact: true });
  await name.fill('');
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await audit(page, 'library-error');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: /Save changes/ })).toBeVisible();
  await audit(page, 'discard');
});

test('axe on Mechanics with definition and live result', async ({ page }) => {
  await page.goto('/#mechanics');
  await button(page, 'New mechanic').click();
  await expect(page.getByRole('region', { name: 'Live result' })).toBeVisible();
  await audit(page, 'mechanics');
});

test('axe on Battle home, Teams and the live HUD', async ({ page }) => {
  await page.goto('/#battle');
  await expect(page.getByRole('button', { name: /^New battle/ })).toBeVisible();
  await audit(page, 'battle-home');
  await page.getByRole('button', { name: /^New battle/ }).click();
  await expect(page.getByRole('navigation', { name: 'Setup steps' })).toBeVisible();
  await audit(page, 'battle-teams');
  await openLoad(page, 'demos');
  await button(page, 'Run demo battle').click();
  await expect(button(page, 'End turn')).toBeVisible();
  await audit(page, 'battle-live');
});

test.describe('fresh browser accessibility', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('axe on Welcome', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Welcome to Battleground Builder' })).toBeFocused();
    await audit(page, 'welcome');
  });
});
