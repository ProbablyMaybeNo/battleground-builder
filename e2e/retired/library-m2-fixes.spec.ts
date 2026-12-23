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
   await expect(from==='field'?name:librarySave(page)).toBeFocused();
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

test('M2-03: narrowing a stat range below a used value says what changed and still blocks Save',async({page})=>{
 await openExamples(page);
 await category(page,'Units').click();await libraryEdit(page,'Alpha Scout');
 await page.getByLabel('Health',{exact:true}).fill('15');await librarySave(page).click();
 await expect(button(page,'Edit Alpha Scout')).toBeVisible();
 await category(page,'Stats').click();await libraryEdit(page,'Health');
 const maximum=page.getByLabel('Maximum',{exact:true});
 await maximum.fill('15');await librarySave(page).click();
 await button(page,'Edit Health').click();
 await maximum.fill('6');await maximum.blur();
 const note=library(page).locator('.lib-clamped');
 await expect(note).toHaveText('! Changed from 15 to 6.');
 await expect(maximum).toHaveAccessibleDescription(/Changed from 15 to 6\..*Alpha Scout has 15, which is outside this range\./);
 await expect(library(page).getByText('✗ Alpha Scout has 15, which is outside this range. Change that unit first.')).toBeVisible();
 await librarySave(page).click();
 await expect(library(page).getByText(/1 problem to fix/)).toBeVisible();
 await expect(maximum).toBeFocused();
 await maximum.fill('15');
 await expect(note).toHaveCount(0);
 // Raising the minimum past a used value is noted on that field.
 const minimum=page.getByLabel('Minimum',{exact:true});
 await minimum.fill('5');await minimum.blur();
 await expect(note).toHaveText('! Changed from 0 to 5.');
});

test('M2-04: both roster quantity messages give the range 1 to 10000',async({page})=>{
 await openExamples(page);
 await category(page,'Teams').click();await libraryEdit(page,'Team Alpha');
 const quantity=page.getByLabel('Quantity 1',{exact:true});
 await quantity.fill('1.5');await librarySave(page).click();
 await expect(library(page).getByText('✗ Enter a whole number from 1 to 10000.')).toBeVisible();
 await quantity.fill('0');await quantity.blur();
 await expect(quantity).toHaveValue('1');
 await expect(library(page).getByText('Changed from 0 to 1. Allowed range is 1 to 10000.')).toBeVisible();
 await expect(library(page)).not.toContainText('0 to 10000');
});
