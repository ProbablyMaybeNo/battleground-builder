import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function open(page: Page) {
  await page.getByRole('button', { name: /^Rulesets/ }).click();
  const drawer = page.getByRole('dialog', { name: 'My Rulesets' });
  await drawer.getByRole('tab', { name: /Mechanics/ }).press('End');
  await expect(drawer.getByRole('tab', { name: /Win Conditions/ })).toBeFocused();
  return drawer;
}

async function audit(page: Page) {
  const { violations } = await new AxeBuilder({ page }).include('.sim-drawer').analyze();
  expect(violations.map(v => [v.id, v.nodes.map(n => [n.target, n.failureSummary])])).toEqual([]);
  expect(await page.locator('.sim-drawer-body').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
}

for (const width of [1280, 320]) {
  test.describe(width + 'px', () => {
    test.use({ viewport: { width, height: 800 } });
    test('Full Skirmish presets support keyboard access, CRUD and persistence', async ({ page }) => {
      await page.goto('/#simulate');
      const drawer = await open(page);
      const button = (name: string) => drawer.getByRole('button', { name, exact: true });
      for (const name of ['Hold & Hack', 'Annihilation', 'Objective Control']) await expect(button('Edit ' + name)).toBeVisible();
      await audit(page);
      await button('+ New Preset').click();
      await expect(drawer.getByLabel('Preset name')).toBeFocused();
      await drawer.getByLabel('Preset name').fill('Raid');
      await drawer.getByLabel('Activation').selectOption('initiative');
      await drawer.getByLabel('Rounds').fill('13');
      await button('Save preset').click();
      await expect(drawer.getByLabel('Rounds')).toBeFocused();
      await drawer.getByLabel('Rounds').fill('6');
      await drawer.getByLabel('Action budget').selectOption('two_ap');
      await drawer.getByLabel('Kill VP').fill('4');
      for (const name of ['Duplicate actions', 'Melee locks movement', 'Wipeout ends match']) await button(name).click();
      await button('Move Surviving HP up').press('Enter');
      await drawer.getByLabel('Objective trigger').selectOption('outnumber');
      await drawer.getByLabel('Objective VP').fill('3');
      await drawer.getByLabel('Terminal timing').selectOption('each_round');
      await drawer.getByLabel('Terminal range (inches)').fill('4.5');
      await audit(page);
      await button('Save preset').click();
      await button('Edit Raid').click();
      await drawer.getByLabel('Preset name').fill('Night raid');
      await button('Save preset').click();
      await button('Duplicate Night raid').click();
      await expect(drawer.getByLabel('Preset name')).toHaveValue('Night raid (copy)');
      await button('Save preset').click();
      await button('Delete Night raid').click();
      await page.reload();
      await open(page);
      await expect(button('Edit Night raid')).toHaveCount(0);
      await button('Edit Night raid (copy)').click();
      await expect(drawer.getByLabel('Activation')).toHaveValue('initiative');
      await expect(drawer.getByLabel('Rounds')).toHaveValue('6');
      await expect(drawer.getByLabel('Action budget')).toHaveValue('two_ap');
      await expect(drawer.getByLabel('Kill VP')).toHaveValue('4');
      await expect(button('Duplicate actions')).toHaveAttribute('aria-pressed', 'true');
      await expect(button('Melee locks movement')).toHaveAttribute('aria-pressed', 'false');
      await expect(button('Wipeout ends match')).toHaveAttribute('aria-pressed', 'false');
      await expect(button('Move Surviving HP up')).toBeDisabled();
      await expect(drawer.getByLabel('Objective trigger')).toHaveValue('outnumber');
      await expect(drawer.getByLabel('Objective VP')).toHaveValue('3');
      await expect(drawer.getByLabel('Terminal timing')).toHaveValue('each_round');
      await expect(drawer.getByLabel('Terminal range (inches)')).toHaveValue('4.5');
    });
  });
}
