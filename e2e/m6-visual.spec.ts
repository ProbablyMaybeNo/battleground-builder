import { expect, test, type Page } from '@playwright/test';

test.use({
  reducedMotion: 'reduce',
  viewport: { width: 1440, height: 900 },
  // Ubuntu defaults to RGB subpixel text and Debian to grayscale. Use the same
  // rasterization on both without relaxing the screenshot comparison.
  launchOptions: { args: ['--disable-lcd-text'] },
});

async function snapshot(page: Page, name: string) {
  // A new commit changes the displayed build ID even if the UI pixels are identical.
  await page.locator('.status-version').evaluate(node => { node.style.visibility = 'hidden'; });
  await expect(page).toHaveScreenshot(`${name}.png`, {
    animations: 'disabled',
  });
}

test('Board and its settings drawer', async ({ page }) => {
  await page.goto('/#board');
  await page.getByRole('button', { name: 'Toggle Canvas panel' }).click();
  await expect(page.getByLabel('Board name')).toBeVisible();
  await snapshot(page, 'board');
});

test.describe('first visit', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('Welcome', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Welcome to Battleground Builder' })).toBeFocused();
    await snapshot(page, 'welcome');
  });
});
