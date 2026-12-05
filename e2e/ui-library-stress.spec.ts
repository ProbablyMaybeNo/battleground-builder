import { expect, test, type Page } from '@playwright/test';
import { librarySave } from './panels';

const targetName = 'Profile 119 — Long name for library overflow verification';

function stressLibrary() {
  const stats = [{ id: 'stat-aim', name: 'Aim', min: 0, max: 10 }];
  const factions = [{ id: 'faction-blue', name: 'Blue faction', color: '#68e8ee' }];
  const profiles = Array.from({ length: 120 }, (_, index) => ({
    id: `unit-${index}`,
    name: index === 119 ? targetName : `Profile ${String(index).padStart(3, '0')} — Long name for library overflow verification`,
    stats: { 'stat-aim': index % 11 },
    baseDiameter: 1,
    silhouette: 1,
    color: '#68e8ee',
    factionId: 'faction-blue',
  }));
  return {
    schema: 'nexus.game_library' as const,
    version: 1 as const,
    id: 'library.ui-stress',
    name: 'UI library stress fixture',
    stats,
    factions,
    profiles,
    teams: [{ id: 'team-blue', name: 'Blue team', units: [{ profileId: 'unit-0', quantity: 1 }], factionId: 'faction-blue' }],
    equipment: [{ id: 'equipment-medkit', name: 'Field medkit', kind: 'equipment' as const, slot: '', slotCost: 0, cost: 0, requiredTags: [], statModifiers: {}, notes: '' }],
  };
}

async function seedIsolatedLibrary(page: Page, document = stressLibrary()) {
  // Establish the app origin before touching IndexedDB; opaque about:blank
  // documents are not permitted to access IndexedDB in Chromium.
  await page.goto('/');
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase('nexus.content.v1');
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('content database deletion was blocked'));
  }));
  await page.evaluate((value) => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('nexus.content.v1', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('content', { keyPath: 'id' });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const transaction = open.result.transaction('content', 'readwrite');
      transaction.objectStore('content').put({ id: 'library', document: value, savedAt: new Date().toISOString() });
      transaction.oncomplete = () => { open.result.close(); resolve(); };
      transaction.onerror = () => reject(transaction.error);
    };
  }), document);
  await page.goto('/');
  await page.getByRole('tab',{name:'Library',exact:true}).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Units/}).click();
  await expect(page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Units/})).toContainText('120');
}

/** The Library body and each of its scrolling panes stay within their own width. */
const overflowing = (page: Page) => page.locator('.side-panel :is(.lib-body, .lib-body .ui-panel, .lib-scroll)').evaluateAll(nodes => nodes.filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.className));

test('large library supports long-name search and stays within 1024px panel width', async ({ page }) => {
  await seedIsolatedLibrary(page);
  await page.setViewportSize({ width: 1024, height: 800 });

  const panel = page.locator('.side-panel .lib-body');
  await expect(panel).toBeVisible();
  expect(await panel.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  expect(await overflowing(page)).toEqual([]);

  const units = page.getByRole('group',{name:'Units in this library'});
  await expect(units.locator('.ui-list-row')).toHaveCount(120);
  await page.getByLabel('Search library',{exact:true}).fill(targetName);await page.getByLabel('Search library',{exact:true}).press('Tab');
  await expect(units.locator('.ui-list-row')).toHaveCount(1);
  await expect(units.getByRole('button', { name: targetName, exact: true })).toBeVisible();
  await expect(units).toContainText(targetName);
  expect(await panel.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  expect(await overflowing(page)).toEqual([]);
});

test('large stat lists remain editable inside the Unit editor at compact width', async ({page}) => {
  const content=stressLibrary();
  content.stats=Array.from({length:100},(_,index)=>({id:`stat-${index}`,name:`Stat ${index} with a descriptive label`,min:0,max:10}));
  content.profiles=content.profiles.map(profile=>({...profile,stats:Object.fromEntries(content.stats.map(stat=>[stat.id,3]))}));
  await seedIsolatedLibrary(page,content);
  await page.setViewportSize({width:768,height:600});
  await page.getByRole('button',{name:'New unit',exact:true}).click();
  await expect(librarySave(page)).toBeVisible();
  const last=page.getByLabel('Stat 99 with a descriptive label',{exact:true});
  await last.fill('8');
  await last.press('Tab');
  expect(await overflowing(page)).toEqual([]);
  // Escape asks before anything is lost; Keep editing leaves the draft as it was.
  await last.press('Escape');
  const prompt=page.getByRole('dialog',{name:/^Save changes to /});
  await prompt.getByRole('button',{name:'Keep editing',exact:true}).click();
  await expect(prompt).toHaveCount(0);
  await expect(last).toHaveValue('8');
});

test('each content kind opens an inline editor and closes with Escape at 1024px', async ({ page }) => {
  await seedIsolatedLibrary(page);
  await page.setViewportSize({ width: 1024, height: 800 });

  for (const kind of ['stat', 'faction', 'unit', 'team', 'equipment']) {
    const category = page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:new RegExp('^'+(kind==='equipment'?'Equipment':kind+'s'),'i')});
    await category.click();
    const trigger = page.getByRole('button', { name: `New ${kind}`, exact: true });
    await expect(trigger).toBeVisible();
    await trigger.click();
    const editor = page.getByRole('region', { name: `New ${kind}`, exact: true });
    await expect(editor).toBeVisible();
    await expect(page.locator('dialog:modal')).toHaveCount(0);
    expect((await editor.boundingBox())?.width).toBeGreaterThan(0);
    await page.keyboard.press('Escape');
    // A new entry is unsaved, so Escape asks first. Discard closes the editor and the Library.
    await page.getByRole('dialog',{name:/^Save changes to /}).getByRole('button',{name:'Discard',exact:true}).click();
    await expect(editor).toHaveCount(0);
    await expect(page.locator('dialog:modal')).toHaveCount(0);
    await page.getByRole('tab',{name:'Library',exact:true}).click();
  }
});
