import {libraryMenu} from './panels';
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
  await page.getByRole('tab',{name:'Library',exact:true}).click();

  const fill = async (label: string, value: string) => {
    const field = page.locator('.lib-editor').getByLabel(label, { exact: true });
    
    await field.fill(value);
    await field.press('Tab');
  };
  const saved = (label: string) => page.locator('.lib-editor').getByLabel(label, { exact: true });
  const duplicateEntry = async (name: string) => {
    if(await page.getByRole('button', { name, exact: true }).getAttribute('aria-pressed')!=='true') await page.getByRole('button', { name, exact: true }).click();
    await page.getByRole('button', { name: `Duplicate ${name}`, exact: true }).click();
  };

  await page.getByRole('button', { name: 'New stat', exact: true }).click();
  await fill('Stat name', 'Power');
  await fill('Maximum', '20');
  await page.getByRole('button', { name: /^Save (stat|faction|equipment|unit|team)$/ }).click();

  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Equipment/}).click();await page.getByRole('button', { name: 'New equipment', exact: true }).click();
  await fill('Item name', 'Rifle');
  await page.getByRole('button', { name: /^Save (stat|faction|equipment|unit|team)$/ }).click();
  await duplicateEntry('Rifle');
  await expect(saved('Item name')).toHaveValue('Rifle Copy');
  await fill('Item name', 'Rifle Copy Edited');
  await fill('Equipment notes', 'clone-only notes');
  await page.getByRole('button', { name: /^Save (stat|faction|equipment|unit|team)$/ }).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Equipment/}).click();if(await page.getByRole('button',{name:'Rifle',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Rifle',exact:true}).click();await page.getByRole('button',{name:'Edit Rifle',exact:true}).click();
  await expect(saved('Item name')).toHaveValue('Rifle');
  await expect(saved('Equipment notes')).toHaveValue('');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();

  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Units/}).click();await page.getByRole('button', { name: 'New unit', exact: true }).click();
  await fill('Profile name', 'Scout');
  await fill('Power', '5');
  await page.getByRole('button', { name: 'Add loadout item', exact: true }).click();
  await page.getByLabel('Loadout item 1', { exact: true }).selectOption({ label: 'Rifle · equipment' });
  await page.getByRole('button', { name: /^Save (stat|faction|equipment|unit|team)$/ }).click();
  await duplicateEntry('Scout');
  await expect(saved('Profile name')).toHaveValue('Scout Copy');
  await fill('Profile name', 'Scout Copy Edited');
  await fill('Power', '8');
  await fill('Quantity for item 1', '2');
  await page.getByRole('button', { name: /^Save (stat|faction|equipment|unit|team)$/ }).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Units/}).click();if(await page.getByRole('button',{name:'Scout',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Scout',exact:true}).click();await page.getByRole('button',{name:'Edit Scout',exact:true}).click();
  await expect(saved('Profile name')).toHaveValue('Scout');
  await expect(saved('Power')).toHaveValue('5');
  await expect(saved('Quantity for item 1')).toHaveValue('1');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();

  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Teams/}).click();await page.getByRole('button', { name: 'New team', exact: true }).click();
  await fill('Team name', 'Blue team');
  await page.getByRole('button', { name: 'Add unit profile', exact: true }).click();
  await fill('Quantity', '3');
  await page.getByRole('button', { name: /^Save (stat|faction|equipment|unit|team)$/ }).click();
  await duplicateEntry('Blue team');
  await expect(saved('Team name')).toHaveValue('Blue team Copy');
  await fill('Team name', 'Blue team Copy Edited');
  await fill('Quantity', '7');
  await page.getByRole('button', { name: /^Save (stat|faction|equipment|unit|team)$/ }).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Teams/}).click();if(await page.getByRole('button',{name:'Blue team',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Blue team',exact:true}).click();await page.getByRole('button',{name:'Edit Blue team',exact:true}).click();
  await expect(saved('Team name')).toHaveValue('Blue team');
  await expect(saved('Quantity')).toHaveValue('3');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();

  await libraryMenu(page, 'Save in this browser');
  await expect(page.locator('p[role=status]').filter({ hasText: 'Library saved in this browser.' })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')!))).toEqual(board);

  await page.reload();
  await page.getByRole('tab',{name:'Library',exact:true}).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Equipment/}).click();if(await page.getByRole('button',{name:'Rifle Copy Edited',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Rifle Copy Edited',exact:true}).click();await page.getByRole('button',{name:'Edit Rifle Copy Edited',exact:true}).click();
  await expect(saved('Equipment notes')).toHaveValue('clone-only notes');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Equipment/}).click();if(await page.getByRole('button',{name:'Rifle',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Rifle',exact:true}).click();await page.getByRole('button',{name:'Edit Rifle',exact:true}).click();
  await expect(saved('Equipment notes')).toHaveValue('');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();

  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Units/}).click();if(await page.getByRole('button',{name:'Scout Copy Edited',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Scout Copy Edited',exact:true}).click();await page.getByRole('button',{name:'Edit Scout Copy Edited',exact:true}).click();
  await expect(saved('Power')).toHaveValue('8');
  await expect(saved('Quantity for item 1')).toHaveValue('2');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Units/}).click();if(await page.getByRole('button',{name:'Scout',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Scout',exact:true}).click();await page.getByRole('button',{name:'Edit Scout',exact:true}).click();
  await expect(saved('Power')).toHaveValue('5');
  await expect(saved('Quantity for item 1')).toHaveValue('1');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();

  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Teams/}).click();if(await page.getByRole('button',{name:'Blue team Copy Edited',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Blue team Copy Edited',exact:true}).click();await page.getByRole('button',{name:'Edit Blue team Copy Edited',exact:true}).click();
  await expect(saved('Quantity')).toHaveValue('7');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Teams/}).click();if(await page.getByRole('button',{name:'Blue team',exact:true}).getAttribute('aria-pressed')!=='true')await page.getByRole('button',{name:'Blue team',exact:true}).click();await page.getByRole('button',{name:'Edit Blue team',exact:true}).click();
  await expect(saved('Quantity')).toHaveValue('3');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')!))).toEqual(board);
  expect(errors).toEqual([]);
  await page.screenshot({ path: 'verification/duplication-library.png' });
});
