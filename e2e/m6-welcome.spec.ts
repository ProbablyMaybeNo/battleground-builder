import { expect, test } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test('Welcome opens on a fresh profile and starts a live demo with one click', async ({ page }) => {
  await page.goto('/');
  const title = page.getByRole('heading', { name: 'Welcome to Battleground Builder' });
  await expect(title).toBeFocused();
  await page.getByRole('button', { name: 'Try a demo battle', exact: true }).click();
  await expect(page.getByRole('button', { name: 'End turn', exact: true })).toBeVisible();
  await expect(title).toHaveCount(0);

  await page.getByRole('button', { name: 'Help', exact: true }).click();
  await page.getByRole('button', { name: 'Welcome', exact: true }).click();
  await expect(title).toBeFocused();
  await expect(page.getByRole('button', { name: 'Try a demo battle', exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'End turn', exact: true })).toBeVisible();
});

test('game setup opens the Library checklist and a successful save shows the one-time tab notice', async ({ page, context }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Set up a game', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Getting started', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'New stat', exact: true }).click();
  const name = page.getByRole('textbox', { name: 'Stat name', exact: true });
  await name.fill('Health');
  await page.getByRole('button', { name: 'Save stat', exact: true }).click();
  const notice = page.getByText('Your library is kept in this tab.', { exact: false });
  await expect(notice).toBeVisible();
  await page.getByRole('button', { name: 'Dismiss save notice' }).click();
  await expect(notice).toHaveCount(0);
  await page.getByRole('button', { name: 'New stat', exact: true }).click();
  await name.fill('Armor');
  await page.getByRole('button', { name: 'Save stat', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Edit Armor' })).toBeVisible();
  await expect(notice).toHaveCount(0);

  const newTab = await context.newPage();
  await newTab.goto('/#board');
  await expect(newTab.getByRole('heading', { name: 'Welcome to Battleground Builder' })).toHaveCount(0);
});
