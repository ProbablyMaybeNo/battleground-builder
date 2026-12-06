import { expect, test, type Page } from '@playwright/test';
import { openLoad } from './panels';

test.use({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });

async function snapshot(page: Page, name: string) {
  // WebGL pixels vary with the renderer, and the version includes the commit being tested.
  // The chrome, labels and any overlap on top of the canvas remain in the comparison.
  await expect(page).toHaveScreenshot(`${name}.png`, {
    mask: [page.locator('.board-canvas canvas'), page.locator('.status-version')],
    animations: 'disabled',
  });
}

test('Board and its settings drawer', async ({ page }) => {
  await page.goto('/#board');
  await page.getByRole('button', { name: 'Toggle Board panel' }).click();
  await expect(page.getByLabel('Board name')).toBeVisible();
  await snapshot(page, 'board');
});

test('Library editing a stat', async ({ page }) => {
  await page.goto('/#library');
  await page.getByRole('button', { name: 'New stat', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Save stat', exact: true })).toBeVisible();
  await snapshot(page, 'library');
});

test('Mechanics definition and live chance', async ({ page }) => {
  await page.goto('/#mechanics');
  await page.getByRole('button', { name: 'New mechanic', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Live result' })).toBeVisible();
  await snapshot(page, 'mechanics');
});

test('Battle setup and live HUD', async ({ page }) => {
  await page.goto('/#battle');
  await page.getByRole('button', { name: /^New battle/ }).click();
  await expect(page.getByRole('navigation', { name: 'Setup steps' })).toBeVisible();
  await snapshot(page, 'battle-setup');
  await openLoad(page, 'demos');
  await page.getByRole('button', { name: 'Run demo battle', exact: true }).click();
  await expect(page.getByTestId('unit-card-team')).toHaveText('Cyan Wardens');
  await snapshot(page, 'battle-live');
});

test.describe('first visit', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('Welcome', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Welcome to Battleground Builder' })).toBeFocused();
    await snapshot(page, 'welcome');
  });
});
