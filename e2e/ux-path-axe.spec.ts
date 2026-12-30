import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { openFieldGuide, openSidePanel } from './panels';

// Zero axe violations on every affected screen at the four review sizes.
const sizes = [{ width: 1280, height: 800 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 320, height: 700 }];
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa', 'best-practice'];
async function audit(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect(violations.map(v => [label, v.id, v.nodes.map(n => n.target)]), label).toEqual([]);
}

for (const viewport of sizes) {
  test.describe(`axe ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('Welcome', async ({ browser }) => {
      const context = await browser.newContext({ viewport, storageState: { cookies: [], origins: [] } });
      const page = await context.newPage();
      await page.goto('http://127.0.0.1:4193/');
      await expect(page.getByRole('button', { name: 'Build a board', exact: true })).toBeFocused();
      await audit(page, 'welcome');
      await context.close();
    });

    test('Board, its panels and the Field Guide', async ({ page }) => {
      await page.goto('/#board');
      await audit(page, 'board');
      for (const name of ['Board', 'Structures', 'Objects', 'Camera']) {
        await openSidePanel(page, name);
        await audit(page, 'panel ' + name);
        await page.keyboard.press('Escape');
      }
      await openFieldGuide(page);
      await audit(page, 'field guide');
    });

    test('Mechanic Test setup, Full Skirmish setup and a roster sheet', async ({ page }) => {
      await page.goto('/#simulate');
      await expect(page.getByRole('heading', { name: 'Simulation setup' })).toBeVisible();
      // Under 1024px the empty + Mod control is hidden to save room, so only desktop opens the popover.
      const mod = page.getByRole('button', { name: '+ Mod', exact: true });
      if (await mod.isVisible()) {
        await mod.click();
        await audit(page, 'mod popover');
        await page.keyboard.press('Escape');
      }
      await audit(page, 'mechanic test');
      await page.getByRole('button', { name: 'Full Skirmish', exact: true }).click();
      await audit(page, 'skirmish setup');
      await page.getByRole('button', { name: /^Team B/ }).click();
      const sheet = page.getByRole('dialog', { name: 'Team B · Set Up Roster' });
      await sheet.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
      await audit(page, 'roster sheet');
    });

    test('Mechanic Test report with the heatmap legend', async ({ page }) => {
      await page.goto('/#simulate');
      await page.getByRole('button', { name: 'Run simulations', exact: true }).click();
      await expect(page.locator('.heatmap-legend')).toBeVisible({ timeout: 60000 });
      await expect(page.locator('.heatmap-legend')).toContainText(/Low .*High/s);
      await audit(page, 'report');
    });

    test('Rulesets drawer and its empty Mechanics list', async ({ page }) => {
      await page.goto('/#simulate');
      await page.getByRole('button', { name: 'Rulesets', exact: true }).first().click();
      const dialog = page.getByRole('dialog', { name: 'My Rulesets' });
      await audit(page, 'rulesets');
      await dialog.getByRole('button', { name: '+ New Ruleset' }).click();
      await page.getByLabel('Ruleset name').fill('Blank');
      await page.getByRole('button', { name: 'Create ruleset' }).click();
      await expect(dialog.getByRole('button', { name: 'Start from Attack Roll' })).toBeVisible();
      await audit(page, 'rulesets empty');
    });
  });
}
