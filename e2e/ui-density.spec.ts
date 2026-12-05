import {libraryEdit,libraryMenu,librarySave,openGameSystem,returnToBattleRules} from './panels';
import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {panelToggle} from './panels';

const openPanel=async(page:any,name:string)=>panelToggle(page,name).click();
const seed=async(page:any)=>{await page.goto('/');await openPanel(page,'Library');await libraryMenu(page,'Add example content');await page.getByRole('group',{name:'Stats in this library'}).getByRole('button',{name:'Health',exact:true}).click();await expect(page.getByRole('button',{name:'Edit Health',exact:true})).toBeVisible();};

test('compact library preserves CRUD, search, draft focus and responsive readability',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await seed(page);
 const category=(name:string)=>page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name,exact:true});
 const rows=page.locator('.lib-list .ui-list-row');
 const row=page.locator('.lib-list').getByRole('button',{name:'Health',exact:true});
 // M2 rows are two lines at a 52px design height, and never shorter than a 44px target.
 await expect(row).toContainText('0–20');const height=(await row.boundingBox())!.height;expect(height).toBeGreaterThanOrEqual(44);expect(height).toBeLessThanOrEqual(52.5);
 await page.getByRole('button',{name:'New stat',exact:true}).click();await page.getByLabel('Stat name',{exact:true}).fill('Compact test stat');await librarySave(page).click();
 await expect(page.getByRole('button',{name:'Edit Compact test stat',exact:true})).toBeVisible();
 await page.getByLabel('Search library',{exact:true}).fill('Compact');await page.getByLabel('Search library',{exact:true}).press('Tab');
 await expect(rows).toHaveCount(1);
 await category('Teams 2').click();await category('Stats 4').click();await expect(page.getByLabel('Search library')).toHaveValue('Compact');
 await libraryEdit(page,'Compact test stat');await expect(page.locator('dialog:modal')).toHaveCount(0);
 expect((await page.locator('.lib-editor').boundingBox())!.height).toBeLessThan(500);
 await page.getByLabel('Maximum',{exact:true}).fill('15');await librarySave(page).click();await expect(page.locator('.lib-list')).toContainText('0–15');
 await page.reload();await openPanel(page,'Library');
 const edit=page.getByRole('button',{name:'Edit Compact test stat',exact:true});
 await edit.click();await expect(page.getByLabel('Maximum',{exact:true})).toHaveValue('15');
 await page.getByRole('button',{name:'Cancel',exact:true}).press('Enter');await expect(edit).toBeFocused();
 await page.getByRole('button',{name:'Delete Compact test stat',exact:true}).click();await expect(page.getByRole('alert')).toContainText('Remove those references first');
 await category('Factions 2').click();await page.getByRole('button',{name:'New faction',exact:true}).click();await page.getByLabel('Faction name',{exact:true}).fill('Disposable');await librarySave(page).click();await page.getByRole('button',{name:'Delete Disposable',exact:true}).click();await page.getByRole('dialog',{name:'Delete Disposable?'}).getByRole('button',{name:'Delete faction',exact:true}).click();await expect(page.getByRole('button',{name:'Delete Disposable',exact:true})).toHaveCount(0);await expect(rows.filter({hasText:'Disposable'})).toHaveCount(0);
 for(const viewport of [{width:1440,height:900},{width:1024,height:720},{width:768,height:480},{width:720,height:450}]){
  await page.setViewportSize(viewport);await category('Teams 2').click();await libraryEdit(page,'Team Alpha');
  expect(await page.locator('.side-panel :is(.lib-body, .lib-body .ui-panel, .lib-scroll, .lib-footer)').evaluateAll(nodes=>nodes.filter(node=>node.scrollWidth>node.clientWidth+1).map(node=>node.className))).toEqual([]);
  await expect(page.getByLabel('Team profile 1')).toBeVisible();await page.getByRole('button',{name:'Cancel',exact:true}).click();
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
