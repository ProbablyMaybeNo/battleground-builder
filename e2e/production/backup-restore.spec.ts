import {expect,test} from '@playwright/test';
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

/**
 * The combined backup is the only thing standing between a user and total loss
 * when they clear site data or change browser, so it is verified end to end in
 * a real browser: write data, download, wipe everything, restore, confirm.
 */

const BOARD_NAME='Backup round trip board';

async function wipeBrowserData(page:import('@playwright/test').Page){
 await page.evaluate(async()=>{
  for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(key?.startsWith('nexus.'))localStorage.removeItem(key);}
  const names=(await indexedDB.databases?.())??[];
  await Promise.all(names.filter(d=>d.name?.startsWith('nexus.')).map(d=>new Promise<void>(resolve=>{
   const request=indexedDB.deleteDatabase(d.name!);
   request.onsuccess=()=>resolve();request.onerror=()=>resolve();request.onblocked=()=>resolve();
  })));
 });
}

async function storedKeys(page:import('@playwright/test').Page){
 return page.evaluate(()=>Array.from({length:localStorage.length},(_,index)=>localStorage.key(index)).filter((key):key is string=>Boolean(key?.startsWith('nexus.'))).sort());
}

async function loadBrowserSave(page:import('@playwright/test').Page){
 await page.getByRole('button',{name:'Toggle Board panel',exact:true}).click();
 const files=page.getByText('Board files',{exact:true});
 if(!await page.getByRole('button',{name:'Load browser save'}).isVisible())await files.click();
 await page.getByRole('button',{name:'Load browser save'}).click();
}

test('a full backup restores boards and stored records after site data is cleared',async({page})=>{
 await page.goto('/');

 // Create identifiable work and commit it to browser storage.
 await page.getByRole('button',{name:'Toggle Board panel',exact:true}).click();
 await page.getByLabel('Board name').fill(BOARD_NAME);
 await page.getByRole('button',{name:'Save board'}).click();
 await expect(page.locator('.status-notice')).toContainText(/saved in this browser/i);

 // Seed an IndexedDB record so the backup is proven to carry more than localStorage.
 await page.evaluate(()=>new Promise<void>((resolve,reject)=>{
  const open=indexedDB.open('nexus.content.v1',1);
  open.onupgradeneeded=()=>{if(!open.result.objectStoreNames.contains('content'))open.result.createObjectStore('content',{keyPath:'id'});};
  open.onsuccess=()=>{const db=open.result;const tx=db.transaction('content','readwrite');tx.objectStore('content').put({id:'library',marker:'ROUND-TRIP-RECORD'});tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>{db.close();reject(Error('seed failed'));};};
  open.onerror=()=>reject(Error('open failed'));
 }));

 const before=await storedKeys(page);
 expect(before.length,'the app should have written at least one storage key').toBeGreaterThan(0);

 await page.getByRole('button',{name:'Toggle Data panel',exact:true}).click();
 await expect(page.getByText('Working changes are in this browser session.')).toBeVisible();

 const download=await Promise.all([
  page.waitForEvent('download'),
  page.getByRole('button',{name:'Download full backup'}).click(),
 ]).then(([event])=>event);

 const file=join(mkdtempSync(join(tmpdir(),'bgb-backup-')),download.suggestedFilename());
 await download.saveAs(file);
 const backup=JSON.parse(readFileSync(file,'utf8'));
 expect(backup.schema).toBe('nexus.workspace_backup');
 expect(JSON.stringify(backup.local)).toContain(BOARD_NAME);
 expect(JSON.stringify(backup.databases),'the backup must carry IndexedDB records too').toContain('ROUND-TRIP-RECORD');

 // Simulate "cleared site data" / a different browser.
 await wipeBrowserData(page);
 await page.reload();
 expect(await storedKeys(page)).not.toContain('nexus.board.saved.v1');
 await page.getByRole('button',{name:'Toggle Board panel',exact:true}).click();
 await expect(page.getByLabel('Board name')).not.toHaveValue(BOARD_NAME);

 // Restore from the downloaded file.
 await page.getByRole('button',{name:'Toggle Data panel',exact:true}).click();
 await page.getByRole('button',{name:'Restore from backup file'}).click();
 await page.getByLabel('Choose a backup file').setInputFiles(file);
 await expect(page.getByRole('alertdialog',{name:'Confirm restore'})).toBeVisible();
 await page.getByRole('button',{name:'Replace my data'}).click();
 await expect(page.locator('.side-panel [role="status"]')).toContainText(/Restored/i,{timeout:15000});

 await page.reload();
 await loadBrowserSave(page);
 await expect(page.getByLabel('Board name')).toHaveValue(BOARD_NAME);

 // And the IndexedDB record must be back as well.
 const marker=await page.evaluate(()=>new Promise<string|null>(resolve=>{
  const open=indexedDB.open('nexus.content.v1');
  open.onsuccess=()=>{const db=open.result;if(!db.objectStoreNames.contains('content')){db.close();resolve(null);return;}
   const get=db.transaction('content').objectStore('content').get('library');
   get.onsuccess=()=>{db.close();resolve((get.result as {marker?:string}|undefined)?.marker??null);};
   get.onerror=()=>{db.close();resolve(null);};};
  open.onerror=()=>resolve(null);
 }));
 expect(marker).toBe('ROUND-TRIP-RECORD');
});

test('an unreadable backup file is refused without changing anything',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Toggle Board panel',exact:true}).click();
 await page.getByLabel('Board name').fill('Keep me');
 await page.getByRole('button',{name:'Save board'}).click();

 const junk=join(mkdtempSync(join(tmpdir(),'bgb-junk-')),'not-a-backup.json');
 writeFileSync(junk,'{"schema":"some.other.app","version":1}');

 await page.getByRole('button',{name:'Toggle Data panel',exact:true}).click();
 await page.getByRole('button',{name:'Restore from backup file'}).click();
 await page.getByLabel('Choose a backup file').setInputFiles(junk);

 await expect(page.getByRole('alert')).toContainText(/not a Battleground Builder backup/i);
 await expect(page.getByRole('alertdialog',{name:'Confirm restore'})).toHaveCount(0);

 // The existing save must survive a refused import.
 await loadBrowserSave(page);
 await expect(page.getByLabel('Board name')).toHaveValue('Keep me');
});

test('cancelling a restore leaves current work untouched',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Toggle Board panel',exact:true}).click();
 await page.getByLabel('Board name').fill('Untouched board');
 await page.getByRole('button',{name:'Save board'}).click();

 await page.getByRole('button',{name:'Toggle Data panel',exact:true}).click();
 const download=await Promise.all([
  page.waitForEvent('download'),
  page.getByRole('button',{name:'Download full backup'}).click(),
 ]).then(([event])=>event);
 const file=join(mkdtempSync(join(tmpdir(),'bgb-cancel-')),download.suggestedFilename());
 await download.saveAs(file);

 await page.getByRole('button',{name:'Restore from backup file'}).click();
 await page.getByLabel('Choose a backup file').setInputFiles(file);
 await page.getByRole('button',{name:'Cancel'}).click();
 await expect(page.locator('.side-panel [role="status"]')).toContainText(/cancelled/i);

 await loadBrowserSave(page);
 await expect(page.getByLabel('Board name')).toHaveValue('Untouched board');
});
