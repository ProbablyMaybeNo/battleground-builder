import {mkdirSync} from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import {expect,test,type Page} from '@playwright/test';
import {emptyBoard} from '../src/domain/model';
import {createDefaultLibrary} from '../src/simulation/content';
import {serializeBattleSetup, setupFromTeams} from '../src/simulation/deployment';
import {battleExample} from '../src/simulation/battleExample';
import {leaveSetup,openLoad,setupStep} from './panels';

const SHOTS='verification/m4';
const SIZES=[[1440,900],[1280,800]] as const;

function library(teams=2){
 const value=createDefaultLibrary();
 value.stats=[{id:'health',name:'Health',min:0,max:10}];
 value.profiles=[{id:'trooper',name:'Trooper',stats:{health:3},baseDiameter:1,silhouette:1.4,color:'#68e8ee'}];
 value.teams=['Alpha','Bravo','Recon'].slice(0,teams).map(name=>({id:name.toLowerCase(),name:`${name} squad`,units:[{profileId:'trooper',quantity:3}]}));
 return value;
}

const errors:string[]=[];
test.beforeEach(async({page})=>{
 errors.length=0;page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(board=>{if(!sessionStorage.getItem('nexus.board.draft.v1'))sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(board));},emptyBoard(18,18));
});
test.afterEach(()=>{expect(errors).toEqual([]);});

const battleTab=(page:Page)=>page.getByRole('tab',{name:'Battle',exact:true});
const button=(page:Page,name:string|RegExp)=>page.getByRole('button',{name,exact:typeof name==='string'});
const steps=(page:Page)=>page.getByRole('navigation',{name:'Setup steps'});
const reason=(page:Page)=>page.locator('#battle-footer-reason');
const chips=(page:Page,team:string)=>page.getByRole('group',{name:`${team} roster`}).getByRole('button');

async function seed(page:Page,teams=2){
 await page.goto('/');
 await page.getByRole('tab',{name:'Library',exact:true}).click();
 await page.getByLabel('Import library file').setInputFiles({name:'library.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(library(teams)))});
 await expect(page.getByText('Library file checked and imported.')).toBeVisible();
 await battleTab(page).click();
}

async function begin(page:Page){
 await button(page,/^New battle/).click();
 await button(page,'Next: Deploy').click();
 await expect(page).toHaveURL(/#battle\/setup\/deploy$/);
}

/** The screen position of a board point, read from the live camera once the canvas has stopped resizing. */
async function boardPoint(page:Page,x:number,y:number){
 let previous='';
 await expect.poll(async()=>{const size=JSON.stringify(await page.locator('.board-canvas canvas').boundingBox());const same=size===previous;previous=size;return same;}).toBe(true);
 return page.evaluate(async([x,y])=>{
  const {_roots}=await import('/node_modules/.vite/deps/@react-three_fiber.js' as string);
  const canvas=document.querySelector('.board-canvas canvas') as HTMLCanvasElement;
  const {camera}=_roots.get(canvas).store.getState();
  camera.updateMatrixWorld(true);
  const point=camera.position.clone().set(x,0,y).project(camera),box=canvas.getBoundingClientRect();
  return {x:box.x+(point.x+1)/2*box.width,y:box.y+(1-point.y)/2*box.height};
 },[x,y]);
}
const SPOTS=[[6.5,7.5],[8.5,7.5],[10.5,7.5],[6.5,10.5],[8.5,10.5],[10.5,10.5]] as const;
async function place(page:Page,spot:readonly[number,number]){
 const point=await boardPoint(page,spot[0],spot[1]);
 await page.mouse.move(point.x,point.y);
 await expect(page.getByTestId('unit-placement-preview')).toContainText('CLICK TO DEPLOY');
 await page.mouse.click(point.x,point.y);
}

const noOverflow=(page:Page)=>page.locator('.battle-page .panel-content').evaluate(node=>node.scrollHeight<=node.clientHeight+1&&node.scrollWidth<=node.clientWidth+1);
const nestedScrolls=(page:Page)=>page.locator('.battle-page').evaluate(root=>{
 const scrolls=(node:Element)=>/(auto|scroll)/.test(getComputedStyle(node).overflowY)&&node.scrollHeight>node.clientHeight+1;
 return [...root.querySelectorAll('*')].filter(node=>{if(!scrolls(node))return false;for(let parent=node.parentElement;parent&&parent!==root;parent=parent.parentElement)if(scrolls(parent))return true;return false;}).length;
});

async function review(page:Page,name:string){
 mkdirSync(SHOTS,{recursive:true});
 for(const [width,height] of SIZES){
  await page.setViewportSize({width,height});
  await page.screenshot({path:`${SHOTS}/${name}-${width}x${height}.png`,animations:'disabled'});
  const result=await new AxeBuilder({page}).include('.battle-page').withRules(['color-contrast']).analyze();
  expect(result.violations,`${name} at ${width}`).toEqual([]);
 }
 await page.setViewportSize({width:1440,height:900});
}

test('Battle home offers New battle and Load or simulate; teams are never silently preselected beyond a pair',async({page})=>{
 await seed(page,3);
 await expect(button(page,/^New battle/)).toBeVisible();
 await expect(button(page,/^Load or simulate/)).toBeVisible();
 await expect(page.getByRole('region',{name:'Resume'})).toHaveCount(0);
 await review(page,'home');
 await button(page,/^New battle/).click();
 await expect(page).toHaveURL(/#battle\/setup\/teams$/);
 const cards=page.locator('.team-card');
 await expect(cards).toHaveCount(3);
 for(let index=0;index<3;index++)await expect(cards.nth(index)).toHaveAttribute('aria-pressed','false');
 await expect(button(page,'Next: Deploy')).toBeDisabled();
 await expect(reason(page)).toContainText('Select at least one team');
 await cards.nth(0).click();await cards.nth(1).click();
 await expect(cards.nth(0)).toContainText('✓');await expect(cards.nth(0)).toContainText('Selected');
 await expect(cards.nth(2)).toContainText('Not selected');
 expect(await cards.nth(0).evaluate(node=>getComputedStyle(node).backgroundColor)).not.toBe(await cards.nth(2).evaluate(node=>getComputedStyle(node).backgroundColor));
 await expect(page.locator('.setup-count')).toContainText('2 teams selected · Alpha squad, Bravo squad');
 await expect(steps(page).getByRole('button')).toHaveCount(4);
 await expect(steps(page).getByRole('button',{name:/^Deploy/})).toBeDisabled();
 await review(page,'teams');
});

test('with exactly two teams both are preselected and the screen says so',async({page})=>{
 await seed(page);
 await button(page,/^New battle/).click();
 await expect(page.locator('.team-card[aria-pressed=true]')).toHaveCount(2);
 await expect(page.locator('.setup-count')).toContainText('Both teams selected for you');
});

test('six models take six board clicks after the first chip, with no nested scrolls',async({page})=>{
 await seed(page);await begin(page);
 await expect(page.locator('.status-mode')).toHaveText('NORMAL');
 await chips(page,'Alpha squad').first().click();
 await expect(page.locator('.status-mode')).toHaveText('INSERT');
 let clicks=0;
 for(const spot of SPOTS){await place(page,spot);clicks+=1;await expect(page.locator('.unit-chip[data-placed]')).toHaveCount(clicks);}
 expect(clicks).toBeLessThanOrEqual(6);
 await expect(reason(page)).toContainText('All 6 models placed');
 await expect(page.locator('.status-notice')).toContainText('Every model is on the board');
 await expect(page.locator('.status-mode')).toHaveText('NORMAL');
 expect(await nestedScrolls(page)).toBe(0);
 await review(page,'deploy');
});

test('Esc stops placing and the status stays correct',async({page})=>{
 await seed(page);await begin(page);
 const first=chips(page,'Alpha squad').first();
 await first.click();
 await place(page,SPOTS[0]);
 await expect(chips(page,'Alpha squad').nth(1)).toHaveAttribute('aria-pressed','true');
 await page.keyboard.press('Escape');
 await expect(page.locator('.unit-chip[aria-pressed=true]')).toHaveCount(0);
 await expect(page.locator('.status-notice')).toContainText('Placement off');
 await expect(page.locator('.status-mode')).toHaveText('NORMAL');
 await expect(page.locator('.app')).toHaveAttribute('data-workspace','battle');
 await expect(reason(page)).toContainText('1 of 6 models placed · Place Trooper ×5');
});

test('steps keep their list, link back, hold no load controls, and Review explains and fixes a disabled Start',async({page})=>{
 await seed(page);await begin(page);
 const foreign=page.locator('.battle-page').getByRole('button',{name:/import|demo|load/i});
 for(const name of ['Teams','Deploy','Rules','Review & start'] as const){
  await setupStep(page,name).click();
  await expect(steps(page)).toBeVisible();
  await expect(setupStep(page,name)).toHaveAttribute('aria-current','step');
  expect(await foreign.evaluateAll(nodes=>nodes.map(node=>node.outerHTML.slice(0,200)))).toEqual([]);
 }
 await page.setViewportSize({width:1280,height:800});
 const start=button(page,'Start battle');
 await expect(start).toBeInViewport();await expect(start).toBeDisabled();
 await expect(reason(page)).toContainText('Start is disabled: 0 of 6 models placed');
 await expect(reason(page)).toBeInViewport();
 await review(page,'review-blocked');
 await page.getByRole('region',{name:'Deployment readiness'}).getByRole('button',{name:'Fix in Deploy'}).first().click();
 await expect(page).toHaveURL(/#battle\/setup\/deploy$/);
 await page.goBack();
 await expect(setupStep(page,'Review & start')).toHaveAttribute('aria-current','step');
 await button(page,'Back: Rules').click();
 await expect(page).toHaveURL(/#battle\/setup\/rules$/);
});

test('Rules fits 1280×800, marks every value, and overrides apply to this battle only',async({page})=>{
 await page.goto('/');
 const example=battleExample();
 await openLoad(page,'files');
 await page.getByLabel('Import battle setup',{exact:true}).setInputFiles({name:'relay.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(example))});
 await expect(page).toHaveURL(/#battle\/setup\/review$/);
 await setupStep(page,'Rules').click();
 await page.setViewportSize({width:1280,height:800});
 const rows=page.locator('.rule-row');
 expect(await rows.count()).toBeGreaterThanOrEqual(12);
 for(const row of await rows.all())await expect(row).toContainText(/from game system|Override/);
 expect(await noOverflow(page)).toBe(true);
 await review(page,'rules');
 await button(page,'Override Move allowance for this battle').click();
 await page.getByLabel('Move allowance',{exact:true}).fill('3');
 await expect(page.locator('.rule-row[data-override]')).toContainText('Override');
 await setupStep(page,'Review & start').click();
 await expect(page.getByRole('region',{name:'Summary'})).toContainText('1 for this battle');
 await review(page,'review-ready');
 await button(page,'Start battle').click();
 await expect(page.getByRole('region',{name:'Combat controls',exact:true})).toBeVisible();
 await button(page,'Save').click();
 const stored=await page.evaluate(()=>({runtime:JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!),system:localStorage.getItem('nexus.game-system.v1')}));
 expect(stored.runtime.rules.moveAllowance).toBe(3);
 expect(stored.system).toBeNull();
});

test('a kept setup resumes on the right step after reload and is listed with the saved setups',async({page})=>{
 await seed(page);
 await button(page,/^New battle/).click();
 await page.getByLabel('Battle name').fill('Kept trial');
 await button(page,'Next: Deploy').click();
 await page.getByText('Setup files',{exact:true}).click();
 await button(page,'Save setup in this tab').click();
 await leaveSetup(page);
 await page.reload();
 await battleTab(page).click();
 await expect(page.getByRole('region',{name:'Resume'})).toContainText('Kept trial');
 await button(page,'Resume current setup').click();
 await expect(page).toHaveURL(/#battle\/setup\/deploy$/);
 await openLoad(page,'saved');
 await expect(page.getByLabel('Saved setup in this tab',{exact:true})).toContainText('Kept trial');
 await page.getByLabel('Saved setup in this tab',{exact:true}).selectOption({label:'Kept trial'});
 await button(page,'Restore saved setup').click();
 await expect(page).toHaveURL(/#battle\/setup\/deploy$/);
 // A step link with nothing open falls back to Battle home.
 await leaveSetup(page);await page.reload();
 await page.evaluate(()=>{location.hash='battle/setup/review';});
 await expect(page).toHaveURL(/#battle$/);
});

test('every load and simulate feature is on the Load or simulate page',async({page})=>{
 await page.goto('/');await battleTab(page).click();
 await button(page,/^Load or simulate/).click();
 await expect(page).toHaveURL(/#battle\/load\/demos$/);
 const tab=(name:string)=>page.getByRole('tab',{name,exact:true});
 await expect(button(page,'Run demo battle')).toBeVisible();
 await expect(button(page,/^Load /)).toHaveCount(3);
 await review(page,'load-demos');
 await tab('Saved battles & setups').click();
 for(const name of ['Load saved battle','Save portable battle','Load portable battle','Recover previous portable save','Recover previous quick save','Restore saved setup'])await expect(button(page,name)).toBeVisible();
 await tab('Import / export').click();
 for(const name of ['Import battle','Import setup file','Import Settlements battle file','Export saved setup','Export current setup','Export portable battle','Export scenario starting state'])await expect(button(page,name).first()).toBeVisible();
 await review(page,'load-files');
 await tab('Simulation batches').click();
 await expect(page.getByRole('region',{name:'Simulation batches',exact:true})).toBeVisible();
 await tab('Experiments').click();
 await expect(page.getByText('Create an experiment',{exact:true})).toBeVisible();
 await page.goBack();
 await expect(page).toHaveURL(/#battle\/load\/batches$/);
 await tab('Demos & reference').click();
 await button(page,'Run demo battle').click();
 await expect(page.getByRole('region',{name:'Combat controls',exact:true})).toBeVisible();
 await expect(page).toHaveURL(/#battle$/);
});

test('an imported setup keeps its name and rosters when this Library is empty', async ({page}) => {
  const setup=setupFromTeams(emptyBoard(18,18),library(),['alpha','bravo']);
  await page.goto('/');
  await openLoad(page,'files');
  await page.getByLabel('Import battle setup',{exact:true}).setInputFiles({
    name:'portable-setup.json',
    mimeType:'application/json',
    buffer:Buffer.from(serializeBattleSetup({...setup,name:'Portable skirmish'})),
  });
  await expect(page).toHaveURL(/#battle\/setup\/deploy$/);
  await button(page,'Back: Teams').click();
  await expect(steps(page).getByRole('button',{name:/^Teams/})).toContainText('2 teams');
  await expect(page.getByRole('status').filter({hasText:'2 teams selected'})).toContainText('Alpha squad, Bravo squad');
  await expect(page.getByText('Portable skirmish',{exact:true})).toBeVisible();
  await button(page,'Next: Deploy').click();
  await expect(page).toHaveURL(/#battle\/setup\/deploy$/);
});
