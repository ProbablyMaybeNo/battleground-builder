import {expect,test,type Page} from '@playwright/test';
import {libraryEdit,libraryMenu,librarySave} from './panels';

const library=(page:Page)=>page.getByRole('complementary',{name:'Game library'});
const category=(page:Page,name:string)=>page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:new RegExp(`^${name}`)});
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const prompt=(page:Page)=>page.getByRole('dialog',{name:/^Save changes to /});

async function openExamples(page:Page){
 await page.goto('/');await page.getByRole('tab',{name:'Library',exact:true}).click();
 await expect(library(page).getByText('Loading library…')).toHaveCount(0);
 await libraryMenu(page,'Add example content');
 await expect(library(page).getByText(/Example content ready/)).toBeVisible();
}

test('M2-02: Escape in a dirty editor shows a prompt that stays, and repeated Escape keeps the draft',async({page})=>{
 await openExamples(page);
 for(const [list,entry,label] of [['Units','Alpha Scout','Profile name'],['Stats','Health','Stat name'],['Teams','Team Alpha','Team name'],['Equipment','Field kit','Item name']]){
  await category(page,list).click();await libraryEdit(page,entry);
  const name=page.getByLabel(label,{exact:true});
  await name.fill(`${entry} draft`);
  for(const from of ['field','save']){
   await (from==='field'?name:librarySave(page)).focus();
   await page.keyboard.press('Escape');
   // The prompt used to open and close within the same key press.
   await page.waitForTimeout(500);
   await expect(prompt(page)).toBeVisible();
   await expect(prompt(page).getByRole('button')).toHaveText(['Save','Discard','Keep editing']);
   // A second Escape dismisses the prompt, which is the same as Keep editing.
   await page.keyboard.press('Escape');
   await expect(prompt(page)).toHaveCount(0);
   await expect(name).toHaveValue(`${entry} draft`);
  }
  await name.focus();
  for(let press=0;press<6;press++){await page.keyboard.press('Escape');await expect(name).toHaveValue(`${entry} draft`);}
  if(await prompt(page).isVisible())await page.keyboard.press('Escape');
  await expect(library(page).locator('.lib-unsaved')).toBeVisible();
  // Every choice stays reachable by keyboard.
  await name.focus();await page.keyboard.press('Escape');
  await prompt(page).getByRole('button',{name:'Discard'}).focus();await page.keyboard.press('Enter');
  await expect(page.locator('.app')).toHaveAttribute('data-workspace','board');
  await page.getByRole('tab',{name:'Library',exact:true}).click();
  await category(page,list).click();
  await expect(page.getByRole('group',{name:`${list} in this library`}).getByRole('button',{name:entry,exact:true})).toBeVisible();
 }
});
