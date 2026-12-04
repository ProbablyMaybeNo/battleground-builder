import {expect,test,type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {mkdirSync,mkdtempSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {closeData,openData,openFieldGuide} from './panels';

const NAMES=['Board','Library','Mechanics','Battle'] as const;
const tab=(page:Page,name:string)=>page.getByRole('tab',{name,exact:true});
async function expectWorkspace(page:Page,name:string){
 const id=name.toLowerCase();
 await expect(tab(page,name)).toHaveAttribute('aria-selected','true');
 await expect(page.locator('.app')).toHaveAttribute('data-workspace',id);
 await expect(page).toHaveURL(new RegExp(`#${id}$`));
 await expect(page.locator('.rail')).toHaveCount(id==='board'?1:0);
 await expect(page.getByRole('navigation',{name:'Editor tools'})).toHaveCount(id==='board'?1:0);
 await expect(page.getByRole('button',{name:/^Guest/})).toBeVisible();
 if(id!=='board')await expect(page.locator(`.side-panel.workspace-${id==='library'?'content':id}`)).toBeVisible();
}

test('tabs and Ctrl+1–4 switch workspaces and the rail keeps only board tools',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');
 await expectWorkspace(page,'Board');
 await expect(page.locator('.rail button span')).toHaveText(['Board','Structures','Objects','Camera']);
 for(const name of ['Library','Mechanics','Battle','Board']){await tab(page,name).click();await expectWorkspace(page,name);}
 for(const [key,name] of [['2','Library'],['3','Mechanics'],['4','Battle'],['1','Board']]){await page.keyboard.press(`Control+${key}`);await expectWorkspace(page,name);}
 // The shortcut also works while typing, and the draft is committed first.
 await page.getByRole('button',{name:'Toggle Board panel',exact:true}).click();
 await page.getByLabel('Board name').fill('Committed by hotkey');
 await page.keyboard.press('Control+2');await expectWorkspace(page,'Library');
 await page.keyboard.press('Control+1');
 await expect(page.locator('.project-title')).toHaveText('Committed by hotkey');
 // Arrow keys move along the tabs.
 await tab(page,'Board').focus();await page.keyboard.press('ArrowRight');await expectWorkspace(page,'Library');await expect(tab(page,'Library')).toBeFocused();
 // Board shortcuts do nothing while the board is covered.
 await page.keyboard.press('b');await expectWorkspace(page,'Library');
 expect(errors).toEqual([]);
});

test('the hash follows the workspace and Back and Forward work',async({page})=>{
 await page.goto('/');
 await expect(page).toHaveURL(/#board$/);
 await tab(page,'Library').click();await tab(page,'Mechanics').click();
 await page.goBack();await expectWorkspace(page,'Library');
 await page.goBack();await expectWorkspace(page,'Board');
 await page.goForward();await expectWorkspace(page,'Library');
 await page.evaluate(()=>{location.hash='battle';});await expectWorkspace(page,'Battle');
 // An unknown hash falls back to the last workspace.
 await page.evaluate(()=>{location.hash='attic';});await expectWorkspace(page,'Battle');
});

test('Back commits a focused draft, and tab arrows never move the selection',async({page})=>{
 await page.goto('/');
 await tab(page,'Library').click();await tab(page,'Board').click();
 await page.getByRole('button',{name:'Toggle Board panel',exact:true}).click();
 await page.getByLabel('Board name').fill('Committed by Back');
 await page.goBack();await expectWorkspace(page,'Library');
 await page.goForward();await expectWorkspace(page,'Board');
 await expect(page.locator('.project-title')).toHaveText('Committed by Back');
 await page.keyboard.press('Control+a');
 const positions=()=>page.evaluate(async()=>{const {useEditor}=await import('/src/state/editor.ts');const s=useEditor.getState();return {selected:s.selected.length,at:JSON.stringify([s.board.structures,s.board.markers])};});
 const before=await positions();
 expect(before.selected).toBeGreaterThan(0);
 await tab(page,'Library').click();
 await page.evaluate(async()=>{const {useEditor}=await import('/src/state/editor.ts');useEditor.getState().select([useEditor.getState().board.structures[0].id]);});
 await tab(page,'Library').focus();
 await page.keyboard.press('ArrowLeft');await expectWorkspace(page,'Board');
 expect((await positions()).at).toBe(before.at);
});

test('Back is held while an authoring dialog is open, so its typed draft survives',async({page})=>{
 await page.goto('/');
 const dialog=page.getByRole('dialog');
 // Press Back with the field still focused and uncommitted, then check nothing moved or was lost.
 const backIsHeld=async(workspace:string,label:string,value:string)=>{
  const field=dialog.getByLabel(label,{exact:true});
  await field.fill(value);
  await page.goBack();await expectWorkspace(page,workspace);
  await expect(field).toHaveValue(value);await expect(field).toBeFocused();
 };
 await tab(page,'Mechanics').click();
 await page.getByRole('button',{name:'New mechanic',exact:true}).click();
 await dialog.getByLabel('Mechanic name').fill('Mech draft');
 await backIsHeld('Mechanics','Target number','5');
 // A second Back is held too.
 await page.goBack();await expectWorkspace(page,'Mechanics');
 await expect(dialog.getByLabel('Mechanic name')).toHaveValue('Mech draft');
 await dialog.getByRole('button',{name:'Save mechanic in this browser',exact:true}).click();await expect(dialog).toHaveCount(0);
 const saved=page.locator('.mechanic-library-row').filter({hasText:'Mech draft'});
 await expect(saved).toContainText('Target 5');
 await saved.getByRole('button',{name:'Edit',exact:true}).click();
 await backIsHeld('Mechanics','Mechanic name','Mech edit draft');
 await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);
 // With the dialog closed, Back and Forward navigate again.
 await page.goBack();await expectWorkspace(page,'Board');
 await page.goForward();await expectWorkspace(page,'Mechanics');
 await tab(page,'Library').click();
 for(const [category,kind,label] of [['Stats','Stat','Stat name'],['Factions','Faction','Faction name'],['Units','Unit','Profile name'],['Teams','Team','Team name'],['Equipment','equipment','Item name']]){
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:new RegExp(`^${category}`)}).click();
  await page.getByRole('button',{name:`New ${kind}`,exact:true}).click();
  await backIsHeld('Library',label,`Kept ${kind}`);
  await dialog.getByRole('button',{name:'Save',exact:true}).click();await expect(dialog).toHaveCount(0);
  const row=page.getByRole('button',{name:`Edit Kept ${kind}`,exact:true});
  await row.click();
  await backIsHeld('Library',label,`Edited ${kind}`);
  await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);
 }
 await page.goBack();await expectWorkspace(page,'Mechanics');
});

test('a reload restores the last workspace from bgb.ui.last-workspace.v1',async({page})=>{
 await page.goto('/');
 await tab(page,'Mechanics').click();
 expect(await page.evaluate(()=>localStorage.getItem('bgb.ui.last-workspace.v1'))).toBe('"mechanics"');
 await page.goto('/');await expectWorkspace(page,'Mechanics');
 await page.reload();await expectWorkspace(page,'Mechanics');
 await page.goto('/#library');await expectWorkspace(page,'Library');
 await page.evaluate(()=>localStorage.setItem('bgb.ui.last-workspace.v1','{broken'));
 await page.goto('about:blank');await page.goto('/');await expectWorkspace(page,'Board');
});

test('the guest chip downloads a full backup in one click from every workspace',async({page})=>{
 await page.goto('/');
 for(const name of NAMES){
  await tab(page,name).click();
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:/^Guest/}).click()]);
  const file=join(mkdtempSync(join(tmpdir(),'bgb-guest-')),download.suggestedFilename());
  await download.saveAs(file);
  expect(JSON.parse(readFileSync(file,'utf8')).schema).toBe('nexus.workspace_backup');
  await expect(page.locator('.ui-toast')).toContainText('Backup downloaded');
 }
});

test('the Help drawer is non-modal: the board stays interactive behind it',async({page})=>{
 await page.goto('/');
 const drawer=await openFieldGuide(page);
 await page.getByTitle('Build (B)',{exact:true}).click();
 await expect(page.getByTitle('Build (B)',{exact:true})).toHaveAttribute('aria-pressed','true');
 const canvas=page.locator('.board-canvas canvas');
 const box=(await canvas.boundingBox())!;
 const hit=await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.tagName,{x:box.x+box.width*.4,y:box.y+box.height*.5});
 expect(hit).toBe('CANVAS');
 await page.mouse.move(box.x+box.width*.4,box.y+box.height*.5);
 await expect(page.locator('.coordinates b').first()).not.toHaveText('—');
 await expect(drawer).toBeVisible();
});

test('Data & backups is reached through Account and keeps its actions',async({page})=>{
 await page.goto('/');
 await expect(page.getByRole('button',{name:'Toggle Data panel'})).toHaveCount(0);
 await openData(page);
 for(const name of ['Recheck stored data','Download full backup','Restore from backup file','Third-party licences'])await expect(page.getByRole('button',{name,exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:/Copy build details|Report a problem/})).toBeVisible();
 // Dismissing the file picker must not dismiss the page behind it.
 await page.getByLabel('Choose a backup file').dispatchEvent('cancel',{bubbles:true});
 await expect(page.getByRole('button',{name:'Download full backup'})).toBeVisible();
 await closeData(page);
});

test('the status bar shows NORMAL when viewing and INSERT when typing or placing',async({page})=>{
 await page.goto('/');
 const mode=page.locator('.status-mode');
 await expect(mode).toHaveText('NORMAL');
 await page.getByRole('button',{name:'Toggle Board panel',exact:true}).click();
 await page.getByLabel('Board name').focus();await expect(mode).toHaveText('INSERT');
 await page.getByLabel('Board name').blur();await expect(mode).toHaveText('NORMAL');
 await page.keyboard.press('b');await expect(mode).toHaveText('INSERT');
 await page.keyboard.press('v');await expect(mode).toHaveText('NORMAL');
 await page.getByRole('button',{name:/^Place/}).click();await expect(mode).toHaveText('INSERT');
 await page.getByRole('button',{name:/^Select/}).click();await expect(mode).toHaveText('NORMAL');
 await tab(page,'Library').click();
 await page.getByLabel('Search library').focus();await expect(mode).toHaveText('INSERT');
 // Leaving the workspace removes the focused field.
 await page.keyboard.press('Control+3');await expect(mode).toHaveText('NORMAL');
 await expect(page.locator('.status-meta')).toContainText('Guest');
 await expect(page.locator('.statusbar')).not.toContainText(/\d{1,2}:\d{2}/);
});

test('screenshots and colour contrast: workspaces, Help drawer and Account',async({page})=>{
 test.setTimeout(180000);
 mkdirSync('verification/m1b',{recursive:true});
 const violations:unknown[]=[];
 const scan=async(view:string)=>{
  const result=await new AxeBuilder({page}).withRules(['color-contrast']).exclude('.board-canvas').analyze();
  violations.push(...result.violations.map(v=>({view,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})));
 };
 for(const [width,height] of [[1440,900],[1280,800]]){
  await page.setViewportSize({width,height});
  await page.goto('/#board');await page.evaluate(()=>document.fonts.ready);
  const shot=async(name:string)=>{await page.waitForTimeout(400);await page.screenshot({path:`verification/m1b/${name}-${width}x${height}.png`,animations:'disabled'});await scan(`${name} ${width}`);};
  for(const name of NAMES){await tab(page,name).click();await shot(name.toLowerCase());}
  await tab(page,'Board').click();
  const drawer=await openFieldGuide(page);await shot('help-drawer');
  await drawer.getByRole('tab',{name:'Guide reference'}).click();await scan(`help reference ${width}`);
  await page.getByRole('button',{name:'Close Field guide'}).click();
  await page.locator('.account-button').click();await shot('account');
  await page.getByRole('tab',{name:'Data & backups'}).click();
  await expect(page.getByText('Saved settings')).toBeVisible();await shot('account-data');
  await closeData(page);
 }
 expect(violations).toEqual([]);
});
