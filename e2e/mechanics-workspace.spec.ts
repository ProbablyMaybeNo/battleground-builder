import {expect,test,type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {mkdirSync} from 'node:fs';
import {battleExample} from '../src/simulation/battleExample';
import {testLibrary} from '../src/simulation/testContent';
import {checkResult,liveResult,mechanicRow,mechanicSave,newMechanic,returnToBattleRules,saveMechanic,SAVED_MECHANIC} from './panels';

const SHOTS='verification/m3';
const SIZES=[{width:1440,height:900},{width:1280,height:800}];
const workspace=(page:Page)=>page.getByRole('complementary',{name:'Mechanics lab'});
const definition=(page:Page)=>page.getByRole('region',{name:'Definition',exact:true});
const chance=(page:Page)=>page.getByRole('group',{name:'Success chance'});
const usedIn=(page:Page)=>page.getByRole('region',{name:'Used in'});
const button=(page:Page,name:string)=>workspace(page).getByRole('button',{name,exact:true});
const prompt=(page:Page,name:string)=>page.getByRole('dialog',{name:`Save changes to ${name}?`});
const nameField=(page:Page)=>page.getByLabel('Mechanic name',{exact:true});
const openId=(page:Page)=>decodeURIComponent(new URL(page.url()).hash.split('/')[1]??'');

async function fill(page:Page,label:string,value:string){
 const field=page.getByLabel(label,{exact:true});
 await field.fill(value);await field.press('Tab');
}

async function create(page:Page,name:string){
 await button(page,'New mechanic').click();
 await nameField(page).fill(name);
 await saveMechanic(page);
 await expect(page).toHaveURL(/#mechanics\/.+/);
 return openId(page);
}

async function open(page:Page){
 await page.goto('/');
 await page.getByRole('tab',{name:'Mechanics',exact:true}).click();
 await expect(page.getByText('Loading mechanics…')).toHaveCount(0);
}

/** Screenshots at both review sizes, with no colour-contrast violations on the Mechanics workspace. */
async function review(page:Page,name:string){
 mkdirSync(SHOTS,{recursive:true});
 for(const size of SIZES){
  await page.setViewportSize(size);
  await page.screenshot({path:`${SHOTS}/${name}-${size.width}x${size.height}.png`});
  if(await workspace(page).count()){
   const result=await new AxeBuilder({page}).include('.side-panel').withRules(['color-contrast']).analyze();
   expect(result.violations.flatMap(violation=>violation.nodes.map(node=>`${node.target} ${node.failureSummary}`)),`${name} at ${size.width}`).toEqual([]);
  }
 }
 await page.setViewportSize(SIZES[0]);
}

test('list, definition and live result; the chance follows edits or is flagged out of date',async({page})=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await open(page);
 await expect(page.getByRole('region',{name:'Mechanics',exact:true})).toBeVisible();
 await expect(definition(page)).toContainText('No mechanics yet');
 await expect(liveResult(page)).toContainText('Select a mechanic to see its chance.');
 await expect(workspace(page).locator('.ui-button-primary:visible')).toHaveCount(1);
 await review(page,'mechanics-empty');

 await button(page,'New mechanic').click();
 await expect(chance(page)).toContainText('50.0%');
 await expect(page.getByRole('group',{name:'Mechanic summary'})).toHaveText('Roll 1d6, and succeed on 4 or more.');
 // No blur and no button: the edit alone updates the chance within a second.
 await page.getByLabel('Die sides',{exact:true}).fill('20');
 await expect(chance(page)).toContainText('85.0%',{timeout:1000});
 await page.getByLabel('Target number',{exact:true}).fill('15');
 await expect(chance(page)).toContainText('30.0%',{timeout:1000});
 await page.getByLabel('Fixed bonus or penalty',{exact:true}).fill('2');
 await expect(chance(page)).toContainText('40.0%',{timeout:1000});
 await page.getByLabel('Fixed bonus or penalty',{exact:true}).fill('0');
 await expect(chance(page)).toContainText('30.0%',{timeout:1000});
 await expect(liveResult(page).getByRole('img',{name:/^Chance of each score/})).toBeVisible();

 // One filled button, in a footer that stays on screen.
 const primary=workspace(page).locator('.ui-button-primary:visible');
 await expect(primary).toHaveCount(1);await expect(primary).toHaveText('Save mechanic');await expect(primary).toBeInViewport();
 await expect(workspace(page).locator('.lib-unsaved')).toHaveText('! Unsaved changes');
 await saveMechanic(page);
 await expect(workspace(page).locator('.lib-unsaved')).toHaveCount(0);

 await page.getByRole('button',{name:'Try one roll',exact:true}).click();
 await expect(checkResult(page)).toContainText('In plain language');
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Export test run',exact:true}).click();
 expect((await download).suggestedFilename()).toMatch(/json$/);
 await page.getByRole('button',{name:'Estimate success chance',exact:true}).click();
 await expect(page.getByRole('status',{name:'Dice distribution result'})).toBeVisible();
 await expect(liveResult(page).getByText('Out of date · Re-estimate')).toHaveCount(0);
 // The chance is still on screen after the pane has scrolled down to the estimate.
 await expect(chance(page).getByText('30.0%')).toBeInViewport();
 await review(page,'mechanics-filled');
 // An edit flags the earlier estimate.
 await page.getByLabel('Target number',{exact:true}).fill('11');
 await expect(liveResult(page).getByText('Out of date · Re-estimate')).toBeVisible({timeout:1000});
 await liveResult(page).getByRole('button',{name:'Re-estimate',exact:true}).click();
 await expect(liveResult(page).getByText('Out of date · Re-estimate')).toHaveCount(0);

 // A custom modifier is too costly to follow live.
 await page.getByLabel('Modifier type').selectOption('blank');await page.getByRole('button',{name:'Add modifier',exact:true}).click();
 await expect(chance(page)).toContainText('! Out of date · Re-estimate',{timeout:1000});
 await review(page,'mechanics-out-of-date');
 await chance(page).getByRole('button',{name:'Re-estimate',exact:true}).click();
 await expect(chance(page)).toContainText('estimated chance');
 await expect(liveResult(page).getByText('Out of date · Re-estimate')).toHaveCount(0);
 expect(errors).toEqual([]);
});

test('switching with unsaved changes prompts; Duplicate, deep links, Back and reload',async({page})=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await open(page);
 const first=await create(page,'Alpha strike');
 const second=await create(page,'Bravo guard');
 await fill(page,'Target number','5');
 await mechanicRow(page,'Alpha strike').click();
 await expect(prompt(page,'Bravo guard').getByRole('button')).toHaveText(['Save','Discard','Keep editing']);
 await prompt(page,'Bravo guard').getByRole('button',{name:'Keep editing'}).click();
 await expect(page.getByLabel('Target number',{exact:true})).toHaveValue('5');
 await mechanicRow(page,'Alpha strike').click();
 await prompt(page,'Bravo guard').getByRole('button',{name:'Discard'}).click();
 await expect(nameField(page)).toHaveValue('Alpha strike');
 await mechanicRow(page,'Bravo guard').click();
 await expect(page.getByLabel('Target number',{exact:true})).toHaveValue('4');
 await fill(page,'Target number','6');
 await mechanicRow(page,'Alpha strike').click();
 await prompt(page,'Bravo guard').getByRole('button',{name:'Save',exact:true}).click();
 await expect(nameField(page)).toHaveValue('Alpha strike');
 await expect(mechanicRow(page,'Bravo guard')).toContainText('target 6');

 // Back is held by unsaved changes, and works once they are dropped.
 await fill(page,'Target number','2');
 await page.goBack();
 await prompt(page,'Alpha strike').getByRole('button',{name:'Discard'}).click();
 await expect(nameField(page)).toHaveValue('Bravo guard');
 await expect(page).toHaveURL(new RegExp(`#mechanics/${second}$`));
 await page.goForward();await expect(nameField(page)).toHaveValue('Alpha strike');

 await button(page,'Duplicate').click();
 await expect(nameField(page)).toHaveValue('Alpha strike copy');
 expect(openId(page)).not.toBe(first);
 await fill(page,'Target number','3');await saveMechanic(page);
 await mechanicRow(page,'Alpha strike').click();await expect(page.getByLabel('Target number',{exact:true})).toHaveValue('4');

 await page.getByLabel('Search mechanics').fill('copy');
 await expect(page.getByRole('group',{name:'Mechanics in this browser'}).getByRole('button')).toHaveCount(1);
 await page.getByLabel('Search mechanics').fill('');

 // A cold deep link opens that mechanic; Back returns to where it came from.
 await page.goto('about:blank');await page.goto(`/#mechanics/${second}`);
 await expect(nameField(page)).toHaveValue('Bravo guard');
 await mechanicRow(page,'Alpha strike').click();
 await page.goBack();await expect(nameField(page)).toHaveValue('Bravo guard');
 // An unknown id falls back to the list.
 await page.goto('about:blank');await page.goto('/#mechanics/nothing-here');
 await expect(page).toHaveURL(/#mechanics$/);await expect(definition(page)).toContainText('Select a mechanic');
 await page.reload();
 await mechanicRow(page,'Alpha strike copy').click();await expect(page.getByLabel('Target number',{exact:true})).toHaveValue('3');
 await page.reload();await expect(nameField(page)).toHaveValue('Alpha strike copy');
 expect(errors).toEqual([]);
});

test('Used in lists dependants, and Delete refuses until there are none',async({page})=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await open(page);
 const id=await create(page,'Rifle shot');
 await expect(usedIn(page)).toContainText('Not used yet');

 const library=testLibrary();
 const check={schema:'nexus.mechanic' as const,version:1 as const,id,name:'Rifle shot',sides:6,count:1,mode:'sum' as const,modifier:0,goal:'>=' as const,target:4,poolThreshold:4,defenderSides:6,defenderCount:1,defenderModifier:0,ties:'defender' as const,rerollOnes:false,explodeMax:false};
 library.equipment![0].weapon={check,rangeBands:[{name:'Effective',min:0,max:12,modifier:0}],damage:1,penetration:0,ammunition:null,targetShape:'single',areaSize:3,coneAngle:60,lineWidth:1};
 await page.getByRole('tab',{name:'Library',exact:true}).click();
 await page.getByLabel('Import content JSON').setInputFiles({name:'content.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(library))});
 await expect(page.getByText('Library file checked and imported.')).toBeVisible();
 await page.getByRole('tab',{name:'Mechanics',exact:true}).click();
 await expect(usedIn(page).getByRole('button',{name:'Training rifle'})).toBeVisible();
 await expect(mechanicRow(page,'Rifle shot')).toContainText('used 1');

 await button(page,'Delete').click();
 const refused=page.getByRole('dialog',{name:'Cannot delete Rifle shot'});
 await expect(refused).toContainText('Training rifle');
 await review(page,'mechanics-delete-refused');
 await refused.getByRole('button',{name:'Close',exact:true}).click();
 await expect(mechanicRow(page,'Rifle shot')).toBeVisible();
 // The dependant is a link to the thing to change.
 await usedIn(page).getByRole('button',{name:'Training rifle'}).click();
 await expect(page).toHaveURL(/#library\/equipment\/example\.rifle$/);

 await page.getByRole('tab',{name:'Mechanics',exact:true}).click();
 await create(page,'Spare check');
 await expect(usedIn(page)).toContainText('Not used yet');
 await button(page,'Delete').click();
 await page.getByRole('dialog',{name:'Delete Spare check?'}).getByRole('button',{name:'Delete mechanic'}).click();
 await expect(mechanicRow(page,'Spare check')).toHaveCount(0);
 await expect(page).toHaveURL(/#mechanics$/);
 await page.reload();await expect(mechanicRow(page,'Rifle shot')).toBeVisible();await expect(mechanicRow(page,'Spare check')).toHaveCount(0);
 expect(errors).toEqual([]);
});

test('Use as attack check preselects it in Battle and counts as a dependant',async({page})=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/');
 await page.getByRole('tab',{name:'Battle',exact:true}).click();
 await page.getByLabel('Import battle setup',{exact:true}).setInputFiles({name:'relay.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(battleExample()))});
 await page.getByRole('tab',{name:'Mechanics',exact:true}).click();
 const id=await create(page,'Chosen strike');
 await button(page,'Use as attack check…').click();
 await page.getByRole('dialog',{name:'Use Chosen strike in the next battle'}).getByRole('button',{name:'Use as attack check',exact:true}).click();
 await expect(page.locator('.app')).toHaveAttribute('data-workspace','battle');
 await returnToBattleRules(page);
 await expect(page.getByText('Attack check chosen in Mechanics: Chosen strike')).toBeVisible();
 await page.getByText('Checks and objective',{exact:true}).click();
 await expect(page.getByLabel('Attack mechanic',{exact:true})).toHaveValue(id);

 await page.getByRole('tab',{name:'Mechanics',exact:true}).click();
 await expect(usedIn(page).getByRole('button',{name:'Attack check for the next battle'})).toBeVisible();
 await button(page,'Delete').click();
 const refused=page.getByRole('dialog',{name:'Cannot delete Chosen strike'});
 await refused.getByRole('button',{name:'Remove attack check choice'}).click();
 await expect(usedIn(page)).toContainText('Not used yet');
 await button(page,'Delete').click();
 await page.getByRole('dialog',{name:'Delete Chosen strike?'}).getByRole('button',{name:'Delete mechanic'}).click();
 await expect(mechanicRow(page,'Chosen strike')).toHaveCount(0);
 expect(errors).toEqual([]);
});

test('Board check has left Mechanics for the Board drawer and Battle readiness',async({page})=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await open(page);
 await newMechanic(page);
 await expect(workspace(page).getByRole('button',{name:/check (current )?board/i})).toHaveCount(0);
 await expect(workspace(page).getByText(/board check utilities/i)).toHaveCount(0);
 await expect(mechanicSave(page)).toBeVisible();
 await page.getByRole('button',{name:'Cancel',exact:true}).click();
 await expect(page.getByText(SAVED_MECHANIC)).toHaveCount(0);

 await page.getByRole('tab',{name:'Board',exact:true}).click();
 await page.getByRole('button',{name:'Toggle Board panel',exact:true}).click();
 const check=page.getByRole('region',{name:'Board check'});
 await check.getByRole('button',{name:'Check board',exact:true}).click();
 await expect(check.getByRole('status')).toContainText('Board connected:');
 await check.scrollIntoViewIfNeeded();
 await review(page,'board-check');

 await page.getByRole('tab',{name:'Battle',exact:true}).click();
 await page.getByLabel('Import battle setup',{exact:true}).setInputFiles({name:'relay.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(battleExample()))});
 const deploy=page.getByRole('button',{name:/^Deploy ·/});
 if(await deploy.isVisible())await deploy.click();
 await page.getByText(/^Deployment readiness ·/).click();
 await check.getByRole('button',{name:'Check board',exact:true}).click();
 await expect(check.getByRole('status')).toContainText('Board connected:');
 expect(errors).toEqual([]);
});
