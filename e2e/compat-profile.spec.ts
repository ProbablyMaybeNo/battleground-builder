import {expect,test,type Page} from '@playwright/test';
import {mkdtempSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {openData} from './panels';

/**
 * Data-compat proof for the UI redesign. `fixtures/profile-2f60b4d.json` is a full backup
 * exported from the app as built at 2f60b4d: a saved board, the test library, the Settlements
 * rules pack, saved mechanics, a kept battle setup and a running (demo) battle.
 * Later milestones reuse this spec unchanged: if it fails, stored user data no longer loads.
 */
const FIXTURE=fileURLToPath(new URL('./fixtures/profile-2f60b4d.json',import.meta.url));
const fixture=JSON.parse(readFileSync(FIXTURE,'utf8'));

async function restore(page:Page,file:string){
 await openData(page);
 await page.getByRole('button',{name:'Restore from backup file'}).click();
 await page.getByLabel('Choose a backup file').setInputFiles(file);
 await expect(page.getByRole('alertdialog',{name:'Confirm restore'})).toBeVisible();
 await page.getByRole('button',{name:'Replace my data'}).click();
 await expect(page.locator('.account-data [role="status"]')).toContainText(/Restored/i,{timeout:15000});
}

async function exportBackup(page:Page){
 const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download full backup'}).click()]);
 const file=join(mkdtempSync(join(tmpdir(),'bgb-compat-')),download.suggestedFilename());
 await download.saveAs(file);
 return {file,backup:JSON.parse(readFileSync(file,'utf8'))};
}

const parsed=(local:Record<string,string>)=>Object.fromEntries(Object.entries(local).map(([key,value])=>[key,JSON.parse(value)]));

test('the 2f60b4d profile restores, round-trips and loads in every workspace',async({page})=>{
 test.setTimeout(180000);
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 expect(fixture.schema).toBe('nexus.workspace_backup');
 await page.goto('/');
 await restore(page,FIXTURE);

 // Export straight after the restore (before any workspace rewrites runtime keys): same data out.
 const first=await exportBackup(page);
 expect(Object.keys(first.backup.local).sort()).toEqual(Object.keys(fixture.local).sort());
 expect(parsed(first.backup.local)).toEqual(parsed(fixture.local));
 expect(first.backup.databases).toEqual(fixture.databases);

 // Import the export again: still identical.
 await page.reload();
 await restore(page,first.file);
 const second=await exportBackup(page);
 expect(parsed(second.backup.local)).toEqual(parsed(fixture.local));
 expect(second.backup.databases).toEqual(fixture.databases);

 // Board: the saved board loads.
 await page.reload();
 await page.getByRole('button',{name:'Toggle Board panel',exact:true}).click();
 if(!await page.getByRole('button',{name:'Load browser save'}).isVisible())await page.getByText('Board files',{exact:true}).click();
 await page.getByRole('button',{name:'Load browser save'}).click();
 await expect(page.getByLabel('Board name')).toHaveValue('Compat fixture board');
 await page.getByRole('button',{name:'Toggle Board panel',exact:true}).click();

 // Library: stored entries and the installed rules pack.
 await page.getByRole('tab',{name:'Library',exact:true}).click();
 await page.getByRole('group',{name:'Stats in this library'}).getByRole('button',{name:'Health',exact:true}).click();
 await expect(page.getByRole('button',{name:'Edit Health',exact:true})).toBeVisible();
 await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:'Game system',exact:true}).click();
 await page.locator('summary').filter({hasText:'Game systems'}).click();
 await expect(page.locator('.side-panel').getByText(/Settlements · r\d+/).first()).toBeVisible();

 // Mechanics: saved checks are listed.
 await page.getByRole('tab',{name:'Mechanics',exact:true}).click();
 await expect(page.getByText('My check',{exact:true})).toBeVisible();

 // Battle: the kept setup and the running battle are offered.
 await page.getByRole('tab',{name:'Battle',exact:true}).click();
 await expect(page.locator('.side-panel .panel-content')).toBeVisible();
 await expect(page.getByRole('button',{name:/Resume/}).first()).toBeVisible();
 await page.getByText('Demos and saved battles',{exact:true}).click();
 await expect(page.locator('.side-panel').getByText('Compat fixture setup').first()).toBeVisible();
 expect(errors).toEqual([]);
});
