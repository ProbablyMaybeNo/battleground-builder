import { expect, test } from '@playwright/test';

test('W-04: + Mod on a mechanic with no modifiers opens that mechanic in My Rulesets', async ({ page }) => {
  await page.goto('/#simulate');
  const mod = page.getByRole('button', { name: '+ Mod', exact: true });
  await mod.click();
  await expect(page.getByText('No modifiers yet.')).toBeVisible();
  await page.getByRole('button', { name: 'Add modifier in Rulesets' }).click();
  const drawer = page.getByRole('dialog', { name: 'My Rulesets' });
  await expect(drawer).toBeVisible();
  const name = drawer.getByRole('textbox', { name: 'Mechanic name' });
  await expect(name).toHaveValue('Attack Roll');
  await expect(name).toBeFocused();
  // The unsaved-changes guard still applies inside the drawer.
  await name.fill('Attack Roll 2');
  await drawer.getByRole('button', { name: 'Close My Rulesets' }).click();
  await expect(page.getByRole('dialog', { name: 'Discard unsaved changes?' })).toBeVisible();
  await page.getByRole('button', { name: 'Discard changes' }).click();
  await expect(drawer).toBeHidden();
  await expect(mod).toBeFocused();
});
