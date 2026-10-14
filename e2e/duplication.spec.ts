import { test, expect } from '@playwright/test';
import { sampleBoard } from '../src/domain/model';

test('duplicates equipped units, teams and equipment without sharing editable data', async ({ page }) => {
  const board = sampleBoard();
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(value => {
    sessionStorage.setItem('nexus.board.draft.v1', JSON.stringify(value));
  }, board);
  await page.goto('/');
  await page.getByRole('button', { name: 'Toggle Library panel' }).click();

  const fill = async (label: string, value: string) => {
    const field = page.getByRole('dialog').getByLabel(label, { exact: true });
    if(!(await field.isVisible()))for(const section of ['Slots & restrictions','Stat modifiers','Notes','Slot capacities']){const summary=page.getByRole('dialog').locator('summary').filter({hasText:section});if(await summary.count()&&await summary.isVisible()&&(await summary.locator('..').getAttribute('open'))===null)await summary.click();if(await field.isVisible())break;}
    await field.fill(value);
    await field.press('Tab');
  };
  const saved = (label: string) => page.getByRole('dialog').getByLabel(label, { exact: true });
  const duplicateEntry = async (name: string) => {
    if(await page.getByRole('button', { name, exact: true }).getAttribute('aria-pressed')!=='true') await page.getByRole('button', { name, exact: true }).click();
    await page.getByRole('region', { name: `${name} details` }).getByRole('button', { name: 'Duplicate', exact: true }).click();
  };
  const openFiles = async () => {
    const details = page.locator('details').filter({ hasText: 'Library files' });
    if (await details.locator('summary').count()) await details.locator('summary').click();
  };

  await page.getByRole('button', { name: 'New Stat', exact: true }).click();
  await fill('Stat name', 'Power');
  await fill('Maximum', '20');
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Equipment/}).click();await page.getByRole('button', { name: 'New equipment', exact: true }).click();
  await fill('Item name', 'Rifle');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await duplicateEntry('Rifle');
  await expect(saved('Item name')).toHaveValue('Rifle Copy');
  await fill('Item name', 'Rifle Copy Edited');
  await fill('Equipment notes', 'clone-only notes');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Equipment/}).click();if(await page.getByRole('button',{name:'Rifle',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Rifle',exact:true}).click();await page.getByRole('button',{name:'Edit Rifle',exact:true}).click();
  await expect(saved('Item name')).toHaveValue('Rifle');
  await page.getByRole('dialog').locator('summary').filter({hasText:'Notes'}).click();await expect(saved('Equipment notes')).toHaveValue('');
  await page.getByRole('button', { name: 'Close', exact: true }).click();

  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Units/}).click();await page.getByRole('button', { name: 'New Unit', exact: true }).click();
  await fill('Profile name', 'Scout');
  await fill('Power', '5');
  await page.getByRole('button', { name: 'Add loadout item', exact: true }).click();
  await page.getByLabel('Loadout item 1', { exact: true }).selectOption({ label: 'Rifle · equipment' });
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await duplicateEntry('Scout');
  await expect(saved('Profile name')).toHaveValue('Scout Copy');
  await fill('Profile name', 'Scout Copy Edited');
  await fill('Power', '8');
  await fill('Quantity for item 1', '2');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Units/}).click();if(await page.getByRole('button',{name:'Scout',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Scout',exact:true}).click();await page.getByRole('button',{name:'Edit Scout',exact:true}).click();
  await expect(saved('Profile name')).toHaveValue('Scout');
  await expect(saved('Power')).toHaveValue('5');
  await expect(saved('Quantity for item 1')).toHaveValue('1');
  await page.getByRole('button', { name: 'Close', exact: true }).click();

  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Teams/}).click();await page.getByRole('button', { name: 'New Team', exact: true }).click();
  await fill('Team name', 'Blue team');
  await page.getByRole('button', { name: 'Add unit profile', exact: true }).click();
  await fill('Quantity', '3');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await duplicateEntry('Blue team');
  await expect(saved('Team name')).toHaveValue('Blue team Copy');
  await fill('Team name', 'Blue team Copy Edited');
  await fill('Quantity', '7');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Teams/}).click();if(await page.getByRole('button',{name:'Blue team',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Blue team',exact:true}).click();await page.getByRole('button',{name:'Edit Blue team',exact:true}).click();
  await expect(saved('Team name')).toHaveValue('Blue team');
  await expect(saved('Quantity')).toHaveValue('3');
  await page.getByRole('button', { name: 'Close', exact: true }).click();

  await openFiles();
  await page.getByRole('button', { name: 'Keep library in session', exact: true }).click();
  await expect(page.locator('p[role=status]').filter({ hasText: 'Added to this session’s library.' })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')!))).toEqual(board);

  await page.reload();
  await page.getByRole('button', { name: 'Toggle Library panel' }).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Equipment/}).click();if(await page.getByRole('button',{name:'Rifle Copy Edited',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Rifle Copy Edited',exact:true}).click();await page.getByRole('button',{name:'Edit Rifle Copy Edited',exact:true}).click();
  await page.getByRole('dialog').locator('summary').filter({hasText:'Notes'}).click();await expect(saved('Equipment notes')).toHaveValue('clone-only notes');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Equipment/}).click();if(await page.getByRole('button',{name:'Rifle',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Rifle',exact:true}).click();await page.getByRole('button',{name:'Edit Rifle',exact:true}).click();
  await page.getByRole('dialog').locator('summary').filter({hasText:'Notes'}).click();await expect(saved('Equipment notes')).toHaveValue('');
  await page.getByRole('button', { name: 'Close', exact: true }).click();

  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Units/}).click();if(await page.getByRole('button',{name:'Scout Copy Edited',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Scout Copy Edited',exact:true}).click();await page.getByRole('button',{name:'Edit Scout Copy Edited',exact:true}).click();
  await expect(saved('Power')).toHaveValue('8');
  await expect(saved('Quantity for item 1')).toHaveValue('2');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Units/}).click();if(await page.getByRole('button',{name:'Scout',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Scout',exact:true}).click();await page.getByRole('button',{name:'Edit Scout',exact:true}).click();
  await expect(saved('Power')).toHaveValue('5');
  await expect(saved('Quantity for item 1')).toHaveValue('1');
  await page.getByRole('button', { name: 'Close', exact: true }).click();

  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Teams/}).click();if(await page.getByRole('button',{name:'Blue team Copy Edited',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Blue team Copy Edited',exact:true}).click();await page.getByRole('button',{name:'Edit Blue team Copy Edited',exact:true}).click();
  await expect(saved('Quantity')).toHaveValue('7');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Teams/}).click();if(await page.getByRole('button',{name:'Blue team',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Blue team',exact:true}).click();await page.getByRole('button',{name:'Edit Blue team',exact:true}).click();
  await expect(saved('Quantity')).toHaveValue('3');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')!))).toEqual(board);
  expect(errors).toEqual([]);
  await page.screenshot({ path: 'verification/duplication-library.png' });
});
