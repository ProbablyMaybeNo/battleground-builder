import { test, expect } from '@playwright/test';

test('equipment authoring, unit loadouts and referenced deletion protection persist', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Toggle Library panel' }).click();

  const fill = async (label: string, value: string) => {
    const field = page.getByRole('dialog').getByLabel(label, { exact: true });
    if(!(await field.isVisible()))for(const section of ['Slots & restrictions','Stat modifiers','Notes','Slot capacities']){const summary=page.getByRole('dialog').locator('summary').filter({hasText:section});if(await summary.count()&&await summary.isVisible()&&(await summary.locator('..').getAttribute('open'))===null)await summary.click();if(await field.isVisible())break;}
    await field.fill(value);
    await field.press('Tab');
  };

  await page.getByRole('button', { name: 'New Stat', exact: true }).click();
  await fill('Stat name', 'Power');
  await fill('Minimum', '0');
  await fill('Maximum', '20');
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Equipment/}).click();await page.getByRole('button', { name: 'New equipment', exact: true }).click();
  await fill('Item name', 'Rifle');
  await page.getByLabel('Catalog kind', { exact: true }).selectOption('weapon');
  await fill('Slot name', 'weapon');
  await fill('Slot cost', '1');
  await fill('Item point cost', '7');
  await fill('Required unit tags', 'trained');
  await fill('Power modifier', '2');
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Units/}).click();await page.getByRole('button', { name: 'New Unit', exact: true }).click();
  await fill('Profile name', 'Soldier');
  await fill('Power', '5');
  await fill('Unit tags', 'trained');
  await fill('Base point cost', '10');
  await page.getByRole('dialog').locator('summary').filter({hasText:'Slot capacities'}).click();await page.getByRole('button', { name: 'Add slot capacity', exact: true }).click();
  await fill('Slot name', 'weapon');
  await fill('weapon capacity', '2');
  await page.getByRole('button', { name: 'Add loadout item', exact: true }).click();
  await page.getByLabel('Loadout item 1', { exact: true }).selectOption({ label: 'Rifle · weapon' });
  await fill('Quantity for item 1', '2');

  await expect(page.getByLabel('Loadout preview', { exact: true })).toContainText('Total points');
  await expect(page.getByLabel('Loadout preview', { exact: true })).toContainText('24');
  await expect(page.getByLabel('Loadout preview', { exact: true })).toContainText('Power +4');
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  await page.locator('details').filter({ hasText: 'Library files' }).locator('summary').click();
  await page.getByRole('button', { name: 'Keep library in session', exact: true }).click();
  await expect(page.locator('p[role=status]').filter({ hasText: 'Added to this session’s library.' })).toBeVisible();

  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Equipment/}).click();if(await page.getByRole('button', { name: 'Rifle', exact: true }).getAttribute('aria-pressed')!=='true')await page.getByRole('button', { name: 'Rifle', exact: true }).click();
  await page.getByRole('button', { name: 'Delete Rifle', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('used by a unit profile');
  await expect(page.getByRole('button', { name: /Rifle/ }).first()).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Toggle Library panel' }).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Units/}).click();if(await page.getByRole('button',{name:'Soldier',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Soldier',exact:true}).click();await page.getByRole('button',{name:'Edit Soldier',exact:true}).click();
  await expect(page.getByLabel('Profile name', { exact: true })).toHaveValue('Soldier');
  await expect(page.getByLabel('Quantity for item 1', { exact: true })).toHaveValue('2');
  await expect(page.getByLabel('Loadout preview', { exact: true })).toContainText('24');
  await expect(page.getByLabel('Loadout preview', { exact: true })).toContainText('Power +4');

  await page.setViewportSize({ width: 1024, height: 800 });
  expect(await page.locator('.side-panel .panel-content').evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  await page.screenshot({ path: 'verification/equipment-library.png' });
  expect(errors).toEqual([]);
});
