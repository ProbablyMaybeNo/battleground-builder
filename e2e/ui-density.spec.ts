import {libraryMenu,openGameSystem,returnToBattleRules} from './panels';
import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {panelToggle} from './panels';

const openPanel=async(page:any,name:string)=>panelToggle(page,name).click();
const seed=async(page:any)=>{await page.goto('/');await openPanel(page,'Library');await libraryMenu(page,'Add example content');await page.getByRole('group',{name:'Stats in this library'}).getByRole('button',{name:'Health',exact:true}).click();await expect(page.getByRole('button',{name:'Edit Health',exact:true})).toBeVisible();await page.locator('summary').filter({hasText:'Test content'}).click();};

test('compact library preserves CRUD, search, draft focus and responsive readability',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await seed(page);
 const row=page.locator('.compact-library-row').filter({has:page.getByRole('button',{name:'Health',exact:true})});
 await expect(row).toContainText('0–20');expect((await row.boundingBox())!.height).toBeLessThanOrEqual(42);
 await page.getByRole('button',{name:'New Stat',exact:true}).click();await page.getByLabel('Stat name',{exact:true}).fill('Compact test stat');await page.getByRole('button',{name:'Save',exact:true}).click();
 await expect(page.getByRole('button',{name:'Edit Compact test stat',exact:true})).toBeVisible();
 await page.getByLabel('Search library',{exact:true}).fill('Compact');await page.getByLabel('Search library',{exact:true}).press('Tab');
 await expect(page.locator('.dense-library:not([hidden]) .compact-library-row')).toHaveCount(1);
 await page.getByRole('button',{name:'Teams 2',exact:true}).click();await page.getByRole('button',{name:'Stats 4',exact:true}).click();await expect(page.getByLabel('Search library')).toHaveValue('Compact');
 await page.getByRole('button',{name:'Edit Compact test stat',exact:true}).click();await expect(page.getByRole('dialog')).toHaveJSProperty('open',true);
 expect((await page.getByRole('dialog').boundingBox())!.height).toBeLessThan(500);
 await page.getByLabel('Maximum',{exact:true}).fill('15');await page.getByRole('button',{name:'Save',exact:true}).click();await expect(page.locator('.dense-library:not([hidden])')).toContainText('0–15');
 await page.reload();await openPanel(page,'Library');await page.getByRole('button',{name:'Edit Compact test stat',exact:true}).click();await expect(page.getByLabel('Maximum',{exact:true})).toHaveValue('15');await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'Edit Compact test stat',exact:true})).toBeFocused();
 await page.getByRole('button',{name:'Delete Compact test stat',exact:true}).click();await expect(page.getByRole('alert')).toContainText('Remove those references first');
 await page.getByRole('button',{name:'Factions 2',exact:true}).click();await page.getByRole('button',{name:'New Faction',exact:true}).click();await page.getByLabel('Faction name',{exact:true}).fill('Disposable');await page.getByRole('button',{name:'Save',exact:true}).click();await page.getByRole('button',{name:'Delete Disposable',exact:true}).click();await expect(page.getByRole('button',{name:'Delete Disposable',exact:true})).toHaveCount(0);
 for(const viewport of [{width:1440,height:900},{width:1024,height:720},{width:768,height:480},{width:720,height:450}]){
  await page.setViewportSize(viewport);await page.getByRole('button',{name:'Teams 2',exact:true}).click();await page.getByRole('button',{name:'Edit Team Alpha',exact:true}).click();
  expect(await page.locator('.authoring-body').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
  await expect(page.getByLabel('Team profile 1')).toBeVisible();await page.keyboard.press('Escape');
 }
 const result=await new AxeBuilder({page}).include('.side-panel').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();expect(result.violations).toEqual([]);expect(errors).toEqual([]);
});

test('separate mechanic and battle views keep drafts and distinct rule editor identities',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await seed(page);await openPanel(page,'Mechanics');await page.getByRole('button',{name:'New mechanic',exact:true}).click();await page.getByLabel('Mechanic name',{exact:true}).fill('View draft');await page.locator('details.advanced-mechanics-options > summary').click();await page.getByRole('switch',{name:/Show advanced controls/}).check();await page.getByRole('navigation',{name:'Mechanic views'}).getByRole('button',{name:'Test',exact:true}).click();await page.locator('.mechanic-test-settings > summary').click();await page.getByLabel('Random seed').fill('27');await page.getByRole('button',{name:'Definition',exact:true}).click();await expect(page.getByLabel('Mechanic name')).toHaveValue('View draft');await page.getByRole('button',{name:'Save mechanic in this browser',exact:true}).click();
 await openPanel(page,'Battle');await page.getByRole('button',{name:'Begin setup',exact:true}).click();await page.getByRole('button',{name:'Review rules',exact:true}).click();await openGameSystem(page);
 await page.getByRole('combobox',{name:'Turn structure',exact:true}).selectOption('initiative-unit');await expect(page.getByRole('button',{name:'Configure initiative',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Configure action economy',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Author actions, effects and advanced rules',exact:true}).click();
 await page.getByRole('button',{name:'resources',exact:true}).click();await page.getByRole('button',{name:'Recovery',exact:true}).click();await page.getByRole('button',{name:'movement',exact:true}).click();await page.getByRole('button',{name:'Forced movement',exact:true}).click();
 await page.keyboard.press('Escape');await returnToBattleRules(page);await page.getByRole('button',{name:'Back to board editor',exact:true}).click();expect(errors).toEqual([]);
});
