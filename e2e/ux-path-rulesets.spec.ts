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

const drawerOf = async (page: import('@playwright/test').Page) => {
  await page.getByRole('button', { name: 'Rulesets', exact: true }).first().click();
  const dialog = page.getByRole('dialog', { name: 'My Rulesets' });
  await expect(dialog).toBeVisible();
  return dialog;
};

test('W-10: an empty Mechanics list explains itself and offers Start from Attack Roll', async ({ page }) => {
  await page.goto('/#simulate');
  const dialog = await drawerOf(page);
  await dialog.getByRole('button', { name: '+ New Ruleset' }).click();
  await page.getByLabel('Ruleset name').fill('Blank');
  await page.getByRole('button', { name: 'Create ruleset' }).click();
  await expect(dialog.getByText(/A mechanic is one dice roll/)).toBeVisible();
  const start = dialog.getByRole('button', { name: 'Start from Attack Roll' });
  await start.click();
  await expect(dialog.getByText(/No mechanics yet/)).toHaveCount(0);
  await expect(dialog.locator('.sim-mechanic strong')).toHaveText(['Attack Roll']);
  await expect(dialog.getByText('★ Core', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('bgb.simulate.rulesets.v1')!)
    .find((r: { name: string }) => r.name === 'Blank').mechanics.length)).toBe(1);
});

test('Duplicate exists for mechanics, units and rulesets and makes distinct copies', async ({ page }) => {
  await page.goto('/#simulate');
  const dialog = await drawerOf(page);
  // Mechanic: the copy opens in the editor, so save it.
  await dialog.getByRole('button', { name: 'Duplicate mechanic Attack Roll' }).click();
  await expect(dialog.getByRole('textbox', { name: 'Mechanic name' })).toHaveValue('Attack Roll (copy)');
  await dialog.getByRole('button', { name: /^(Save|✓ Saved)$/ }).click();
  await expect(dialog.locator('.sim-mechanic strong')).toHaveText(['Attack Roll', 'Attack Roll (copy)']);
  // Unit
  await dialog.getByRole('tab', { name: /Units/ }).click();
  await dialog.getByRole('button', { name: 'Duplicate Rifleman' }).click();
  await expect(dialog.getByLabel('Unit name')).toHaveValue('Rifleman (copy)');
  await dialog.getByRole('button', { name: 'Save unit' }).click();
  await expect(dialog.locator('.sim-unit strong')).toContainText(['3× Rifleman', '3× Rifleman (copy)', '3× Breacher']);
  // Ruleset: becomes the active one, with the same contents under new ids.
  await dialog.getByRole('button', { name: 'Duplicate ruleset' }).click();
  await expect(dialog.getByLabel('Active ruleset')).toHaveValue(/.+/);
  await expect(dialog.getByLabel('Active ruleset').locator('option:checked')).toHaveText('My Ruleset (copy)');
  await dialog.getByRole('tab', { name: /Mechanics/ }).click();
  await expect(dialog.locator('.sim-mechanic strong')).toHaveText(['Attack Roll', 'Attack Roll (copy)']);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bgb.simulate.rulesets.v1')!));
  const ids = saved.flatMap((r: { id: string; mechanics: { id: string }[]; units: { id: string }[] }) => [r.id, ...r.mechanics.map(m => m.id), ...r.units.map(u => u.id)]);
  expect(new Set(ids).size).toBe(ids.length);
});
