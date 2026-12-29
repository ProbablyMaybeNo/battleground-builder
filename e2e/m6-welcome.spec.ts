import { expect, test } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test('Welcome opens on a fresh profile and opens Simulate with one click', async ({ page }) => {
  await page.goto('/');
  const title = page.getByRole('heading', { name: 'Welcome to Battleground Builder' });
  await expect(title).toBeFocused();
  await expect(page.getByRole('button', { name: 'Test your rules', exact: true })).toHaveCSS('background-color', 'rgb(136, 192, 208)');
  await page.getByRole('button', { name: 'Test your rules', exact: true }).click();
  await expect(page).toHaveURL(/#simulate$/);
  await expect(page.getByRole('heading', { name: 'Simulation setup' })).toBeVisible();
  await expect(title).toHaveCount(0);
  await expect(page.locator('.sim-dropdown strong')).toHaveText('Outpost / Sector 07');
  await expect(page.locator('.sim-sequence li strong')).toHaveText(['Attack Roll']);
  await expect(page.getByRole('button', { name: 'Run simulations', exact: true })).toBeEnabled();

  await page.getByRole('button', { name: 'Help', exact: true }).click();
  await page.getByRole('button', { name: 'Welcome', exact: true }).click();
  await expect(title).toBeFocused();
  await expect(page.getByRole('button', { name: 'Try a demo battle', exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Simulation setup' })).toBeVisible();
});

test('Board entry opens the editor and remembers dismissal across tabs', async ({ page, context }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Build a board', exact: true }).click();
  await expect(page).toHaveURL(/#board$/);
  await expect(page.getByRole('navigation', { name: 'Board tools' })).toBeVisible();
  const newTab = await context.newPage();
  await newTab.goto('/#board');
  await expect(newTab.getByRole('heading', { name: 'Welcome to Battleground Builder' })).toHaveCount(0);
});
