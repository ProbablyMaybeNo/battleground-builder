import {setupStep} from './panels';
import {expect,test,type Locator,type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {mkdirSync} from 'node:fs';

const CATEGORIES=[['Stats','stat'],['Factions','faction'],['Equipment','equipment'],['Units','unit'],['Teams','team']] as const;
const tab=(page:Page,name:string)=>page.getByRole('tab',{name,exact:true});
const library=(page:Page)=>page.getByRole('complementary',{name:'Game library'});
const categories=(page:Page)=>page.getByRole('navigation',{name:'Library categories'});
const category=(page:Page,name:string)=>categories(page).getByRole('button',{name:new RegExp(`^${name}`)});
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const row=(page:Page,list:string,name:string)=>page.getByRole('group',{name:`${list} in this library`}).getByRole('button',{name,exact:true});
const prompt=(page:Page)=>page.getByRole('dialog',{name:/^Save changes to /});
const noModal=(page:Page)=>expect(page.locator('dialog:modal')).toHaveCount(0);

/** Reach a control with the Tab key only. */
async function tabTo(page:Page,target:Locator){
 await expect(target).toBeVisible();
 for(let press=0;press<200;press++){
  if(await target.evaluate(node=>node===document.activeElement))return;
  await page.keyboard.press('Tab');
 }
 throw Error(`Tab never reached ${target}`);
}
async function activate(page:Page,target:Locator){await tabTo(page,target);await page.keyboard.press('Enter');}
async function retype(page:Page,target:Locator,value:string){await tabTo(page,target);await page.keyboard.press('Control+a');await page.keyboard.type(value);}

async function openLibrary(page:Page,hash='/'){
 await page.goto(hash);
 if(hash==='/')await tab(page,'Library').click();
 await expect(library(page)).toBeVisible();
 await expect(library(page).getByText('Loading library…')).toHaveCount(0);
}
async function addExamples(page:Page){
 await button(page,'Library ⋯').click();
 await page.getByRole('group',{name:'Library menu'}).getByRole('button',{name:'Add example content'}).click();
 await expect(library(page).getByText(/Example content ready/)).toBeVisible();
}

test('a fresh profile shows Stats as Next, build order with counts, and a teaching empty state everywhere',async({page})=>{
 await openLibrary(page);
 const checklist=page.getByRole('region',{name:'Getting started'});
 await expect(checklist.getByRole('listitem')).toHaveText([/Stats\s*Next/,/Factions\s*Not started/,/Equipment\s*Not started/,/Units\s*Not started/,/Teams\s*Not started/]);
 await expect(categories(page).getByRole('button')).toHaveText([/^Stats\s*0$/,/^Factions\s*0$/,/^Equipment\s*0$/,/^Units\s*0$/,/^Teams\s*0$/,'Game system']);
 for(const [name,thing] of CATEGORIES){
  await category(page,name).click();
  await expect(button(page,`New ${thing}`)).toBeVisible();
  await expect(button(page,`Create your first ${thing}`)).toBeVisible();
  await expect(library(page).getByRole('button',{name:'Add example content',exact:true})).toBeVisible();
  await expect(library(page).locator('.ui-button-primary').filter({visible:true})).toHaveCount(1);
 }
 await category(page,'Game system').click();
 await expect(button(page,'Create your first stat')).toBeVisible();
 // Hiding the checklist is remembered.
 await checklist.getByRole('button',{name:'Hide'}).click();
 await page.reload();await expect(button(page,'Show getting started')).toBeVisible();
 expect(await page.evaluate(()=>localStorage.getItem('bgb.ui.library-checklist.v1'))).toBe('true');
});

test('a stat, faction, weapon, unit and team are created and saved with the keyboard only, without any modal',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');await page.keyboard.press('Control+2');
 await expect(library(page).getByText('Loading library…')).toHaveCount(0);
 const create=async(list:string,thing:string,label:string,name:string,fill?:()=>Promise<void>)=>{
  await activate(page,category(page,list));
  await activate(page,button(page,`New ${thing}`));
  await expect(page.getByLabel(label,{exact:true})).toBeFocused();
  await noModal(page);
  await page.keyboard.type(name);
  await fill?.();
  await activate(page,button(page,`Save ${thing}`));
  await expect(row(page,list,name)).toBeVisible();
  await expect(button(page,`Edit ${name}`)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel(label,{exact:true})).toBeFocused();
  await noModal(page);
  await activate(page,button(page,'Cancel'));
 };
 await create('Stats','stat','Stat name','Health',()=>retype(page,page.getByLabel('Maximum',{exact:true}),'20'));
 await create('Factions','faction','Faction name','Wardens');
 await create('Equipment','equipment','Item name','Long rifle',async()=>{
  await tabTo(page,page.getByLabel('Catalog kind'));await page.keyboard.type('Weapon');
  await activate(page,button(page,'Configure weapon'));
  await retype(page,page.getByLabel('Damage',{exact:true}),'3');
  await noModal(page);
 });
 await expect(library(page).getByRole('region',{name:'Weapon profile'})).toContainText('3');
 await create('Units','unit','Profile name','Marksman',()=>retype(page,page.getByLabel('Health',{exact:true}),'4'));
 await create('Teams','team','Team name','Watch',async()=>{await activate(page,button(page,'Add unit profile'));});
 await expect(categories(page).getByRole('button')).toHaveText([/1$/,/1$/,/1$/,/1$/,/1$/,'Game system']);
 await expect(page.getByRole('region',{name:'Getting started'})).toContainText('Setup complete');
 await page.reload();
 await category(page,'Equipment').click();await row(page,'Equipment','Long rifle').click();
 await expect(library(page).getByRole('region',{name:'Weapon profile'})).toContainText('3');
 expect(errors).toEqual([]);
});

test('a dirty editor asks first on row, category and workspace switches and on Back',async({page})=>{
 await openLibrary(page);await addExamples(page);
 await category(page,'Stats').click();
 await row(page,'Stats','Health').click();
 await button(page,'Edit Health').click();
 const name=page.getByLabel('Stat name');
 await name.fill('Vitality');
 await expect(library(page).locator('.lib-unsaved')).toBeVisible();
 await row(page,'Stats','Armor').click();
 await expect(prompt(page)).toBeVisible();
 await prompt(page).getByRole('button',{name:'Keep editing'}).click();
 await expect(name).toHaveValue('Vitality');
 await category(page,'Units').click();
 await prompt(page).getByRole('button',{name:'Keep editing'}).click();
 await tab(page,'Board').click();
 await prompt(page).getByRole('button',{name:'Keep editing'}).click();
 await expect(page.locator('.app')).toHaveAttribute('data-workspace','library');
 // Back is held, the draft and address stay, and Discard then completes the step.
 await page.goBack();
 await expect(prompt(page)).toBeVisible();
 await expect(page).toHaveURL(/#library\/stats\/example\.stat\.health$/);
 await prompt(page).getByRole('button',{name:'Keep editing'}).click();
 await expect(name).toHaveValue('Vitality');
 await page.goBack();
 await prompt(page).getByRole('button',{name:'Discard'}).click();
 await expect(page).toHaveURL(/#library\/stats$/);
 await expect(row(page,'Stats','Health')).toBeVisible();
 await page.goForward();
 await expect(button(page,'Edit Health')).toBeVisible();
 // Save from the prompt, then land on the row that was clicked.
 await button(page,'Edit Health').click();await name.fill('Vitality');
 await row(page,'Stats','Armor').click();
 await prompt(page).getByRole('button',{name:'Save',exact:true}).click();
 await expect(button(page,'Edit Armor')).toBeVisible();
 await expect(row(page,'Stats','Vitality')).toBeVisible();
 // A clean editor does not ask.
 await button(page,'Edit Armor').click();await row(page,'Stats','Vitality').click();
 await noModal(page);await expect(button(page,'Edit Vitality')).toBeVisible();
});

test('Advanced persists, search filters within 200ms, and problems are explained in plain words',async({page})=>{
 await openLibrary(page);await addExamples(page);
 await category(page,'Units').click();await row(page,'Units','Alpha Scout').click();
 await expect(page.getByLabel('Raw data (JSON)')).toHaveCount(0);
 await page.getByRole('switch',{name:'Advanced'}).click();
 await expect(page.getByLabel('Raw data (JSON)')).toHaveValue(/example\.alpha\.scout/);
 await page.reload();
 await expect(page.getByRole('switch',{name:'Advanced'})).toHaveAttribute('aria-checked','true');
 await page.getByRole('switch',{name:'Advanced'}).click();
 const elapsed=await page.evaluate(()=>new Promise<number>(resolve=>{
  const input=document.querySelector<HTMLInputElement>('.lib-list input[type=search]')!;
  const list=document.querySelector('.lib-list [role=group]')!;
  const started=performance.now();
  new MutationObserver((_,observer)=>{if(list.querySelectorAll('button').length===1){observer.disconnect();resolve(performance.now()-started);}}).observe(list,{childList:true,subtree:true});
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,'bravo lead');
  input.dispatchEvent(new Event('input',{bubbles:true}));
 }));
 expect(elapsed).toBeLessThan(200);
 await expect(row(page,'Units','Bravo Leader')).toBeVisible();
 await page.getByLabel('Search library').fill('');
 await row(page,'Units','Alpha Scout').click();await button(page,'Edit Alpha Scout').click();
 await page.getByRole('spinbutton',{name:'Facing'}).fill('500');await page.getByRole('spinbutton',{name:'Facing'}).blur();
 await expect(page.getByRole('spinbutton',{name:'Facing'})).toHaveValue('359');
 await expect(library(page).getByText('Changed from 500 to 359. Allowed range is 0 to 359.')).toBeVisible();
 await page.getByLabel('Profile name').fill('');
 await expect(page.getByLabel('Profile name')).toHaveAttribute('aria-invalid','true');
 await expect(library(page).getByText('✗ Give this unit a name.')).toBeVisible();
 await expect(library(page).getByText(/1 problem to fix/)).toBeVisible();
 await button(page,'Save unit').click();
 await expect(page.getByLabel('Profile name')).toBeFocused();
 await expect(library(page)).not.toContainText('$.');
 await button(page,'Cancel').click();
 // An imported file with a bad value is described by field, never by path.
 await page.getByLabel('Import library file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({schema:'nexus.game_library',version:1,id:'x',name:'Bad',stats:[{id:'s',name:'',min:0,max:1}],profiles:[],teams:[]}))});
 await expect(library(page).getByRole('alert')).toContainText('Import failed. Stat 1, Name: Enter a value.');
 await expect(library(page)).not.toContainText('$.');
});

test('game system rules are edited in the Library and Battle links there',async({page})=>{
 await openLibrary(page);await addExamples(page);
 await category(page,'Game system').click();
 await page.getByLabel('Health stat').selectOption({label:'Health'});
 await page.getByRole('combobox',{name:'Turn structure'}).selectOption('alternating-unit');
 await page.getByLabel('Move allowance',{exact:true}).fill('9');await page.getByLabel('Move allowance',{exact:true}).blur();
 // The re-hosted editors still work, and Back is held while one is open.
 await button(page,'Configure reactions').click();
 await page.goBack();await expect(page.getByRole('dialog',{name:'Reaction rules'})).toBeVisible();
 await expect(page).toHaveURL(/#library\/game-system$/);
 await page.getByRole('switch',{name:'After being attacked'}).click();
 await button(page,'Save reactions').click();
 await page.reload();
 await expect(page.getByLabel('Move allowance',{exact:true})).toHaveValue('9');
 await expect(page.getByRole('combobox',{name:'Turn structure'})).toHaveValue('alternating-unit');
 await expect(library(page)).toContainText('1 per unit / round');
 await tab(page,'Battle').click();
 await page.getByRole('button',{name:/^New battle/}).click();await button(page,'Next: Deploy').click();
 await setupStep(page,'Rules').click();
 await expect(page.getByRole('region',{name:'Game system'})).toContainText('from game system');
 await expect(page.getByLabel('Move allowance',{exact:true})).toHaveCount(0);
 await button(page,'Edit in Library').click();
 await expect(page).toHaveURL(/#library\/game-system$/);
 await expect(page.getByLabel('Move allowance',{exact:true})).toHaveValue('9');
});

test('roster colour and unit numbers save and survive reload; deep links open entries and Back returns',async({page})=>{
 await openLibrary(page);await addExamples(page);
 await tab(page,'Board').click();
 await page.evaluate(()=>{location.hash='library/units/example.bravo.scout';});
 await expect(button(page,'Edit Bravo Scout')).toBeVisible();
 await page.goBack();await expect(page.locator('.app')).toHaveAttribute('data-workspace','board');
 await page.goto('about:blank');await page.goto('/#library/units/example.alpha.leader');
 await expect(button(page,'Edit Alpha Leader')).toBeVisible();
 await page.evaluate(()=>{location.hash='library/units/nobody';});
 await expect(page).toHaveURL(/#library\/units$/);
 await expect(row(page,'Units','Alpha Leader')).toBeVisible();
 await category(page,'Teams').click();await row(page,'Teams','Team Alpha').click();await button(page,'Edit Team Alpha').click();
 await expect(page.getByLabel('Unit number 1')).toHaveAttribute('placeholder','1');
 await button(page,'Preset 4: Gold').click();
 await page.getByLabel('Unit number 1').fill('7');
 await page.getByLabel('Unit number 3').fill('7');
 await expect(library(page).getByText(/Number 7 is also used by roster row/).first()).toBeVisible();
 await page.getByLabel('Unit number 3').fill('100');
 await expect(library(page).getByText('✗ Use a whole number from 1 to 99.')).toBeVisible();
 await page.getByLabel('Unit number 3').fill('');
 await page.getByLabel('Team name').fill('Team Bravo');
 await expect(library(page).getByText(/Another roster is already called/)).toBeVisible();
 await page.getByLabel('Team name').fill('Team Alpha');
 await button(page,'Save team').click();
 await expect(button(page,'Edit Team Alpha')).toBeVisible();
 await page.reload();
 await expect(library(page).getByRole('region',{name:'Roster'})).toContainText('#7');
 await button(page,'Edit Team Alpha').click();
 await expect(page.getByLabel('Unit number 1')).toHaveValue('7');
 await expect(page.getByLabel('Hex colour')).toHaveValue('#FFC24D');
 await expect(button(page,'Preset 4: Gold')).toHaveAttribute('aria-pressed','true');
});

test('screenshots and colour contrast: every category empty, filled and in error, and Game system',async({page})=>{
 test.setTimeout(300000);
 mkdirSync('verification/m2',{recursive:true});
 const violations:unknown[]=[];
 for(const [width,height] of [[1440,900],[1280,800]]){
  await page.setViewportSize({width,height});
  const shot=async(view:string)=>{
   await page.evaluate(()=>document.fonts.ready);await page.mouse.move(0,0);await page.waitForTimeout(400);
   await page.screenshot({path:`verification/m2/${view}-${width}x${height}.png`,animations:'disabled'});
   const result=await new AxeBuilder({page}).withRules(['color-contrast']).exclude('.board-canvas').analyze();
   violations.push(...result.violations.map(v=>({view,width,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})));
  };
  // A new tab-session profile for each size.
  await page.goto('/');await page.evaluate(async()=>{sessionStorage.clear();localStorage.clear();});
  await page.goto('about:blank');
  const context=await page.context().browser()!.newContext({viewport:{width,height},baseURL:new URL(test.info().project.use.baseURL!).href});
  const fresh=await context.newPage();
  const original=page;page=fresh;
  await openLibrary(page);
  for(const [name] of CATEGORIES){await category(page,name).click();await shot(`${name.toLowerCase()}-empty`);}
  await category(page,'Game system').click();await shot('game-system-empty');
  await addExamples(page);
  for(const [name,thing] of CATEGORIES){
   await category(page,name).click();
   await page.getByRole('group',{name:`${name} in this library`}).getByRole('button').first().click();
   await shot(`${name.toLowerCase()}-filled`);
   await page.getByRole('button',{name:/^Edit /}).click();await shot(`${name.toLowerCase()}-editor`);
   await page.locator('[data-field="name"]').fill('');
   await expect(library(page).getByText(/problems? to fix/)).toBeVisible();
   await shot(`${name.toLowerCase()}-error`);
   await button(page,'Cancel').click();
   await button(page,`New ${thing}`).click();await button(page,'Cancel').click();
  }
  await category(page,'Game system').click();await shot('game-system');
  await button(page,'Library ⋯').click();await shot('library-menu');
  await context.close();page=original;
 }
 expect(violations).toEqual([]);
});
