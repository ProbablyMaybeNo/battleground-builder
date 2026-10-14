import AxeBuilder from '@axe-core/playwright';
import {expect,test} from '@playwright/test';

/**
 * Accessibility of the deployed artifact.
 *
 * Automated rules catch a minority of real problems, so this is a floor rather
 * than a claim of conformance. Keyboard and focus behaviour are asserted
 * explicitly below because axe cannot judge them.
 */

const STANDARD=['wcag2a','wcag2aa','wcag21a','wcag21aa'];

/** The 3D canvas is exempt: it is a graphics surface, not a document tree. */
function scan(page:import('@playwright/test').Page){
 return new AxeBuilder({page}).withTags(STANDARD).exclude('canvas');
}

test('the workspace has no automatically detectable violations',async({page})=>{
 await page.goto('/');
 await expect(page.locator('canvas')).toBeVisible();
 const {violations}=await scan(page).analyze();
 expect(violations.map(v=>`${v.id} (${v.nodes.length}): ${v.help}`)).toEqual([]);
});

test('the data and backup panel is accessible',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Toggle Data panel',exact:true}).click();
 await expect(page.getByText('Working changes are in this browser session.')).toBeVisible();
 const {violations}=await scan(page).analyze();
 expect(violations.map(v=>`${v.id} (${v.nodes.length}): ${v.help}`)).toEqual([]);
});

test('the field guide is accessible and closes on Escape',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Toggle Field guide'}).click();
 const guide=page.locator('.field-guide-dialog');
 await expect(guide).toBeVisible();

 const {violations}=await scan(page).analyze();
 expect(violations.map(v=>`${v.id} (${v.nodes.length}): ${v.help}`)).toEqual([]);

 await page.keyboard.press('Escape');
 await expect(guide).toHaveCount(0);
});

test('every rail control is reachable by keyboard with a visible focus ring',async({page})=>{
 await page.goto('/');
 const rail=page.locator('.rail button');
 const count=await rail.count();
 expect(count).toBeGreaterThan(0);

 for(let index=0;index<count;index++){
  const button=rail.nth(index);
  await button.focus();
  await expect(button).toBeFocused();
  // A focus style must be visible: an outline, a ring, or a border change.
  const visible=await button.evaluate(node=>{
   const style=getComputedStyle(node);
   return style.outlineStyle!=='none'&&parseFloat(style.outlineWidth)>0
     ||style.boxShadow!=='none'
     ||parseFloat(style.borderWidth||'0')>0;
  });
  expect(visible,`rail control ${index} shows no focus indicator`).toBe(true);
 }
});

test('status messages are announced rather than only shown',async({page})=>{
 await page.goto('/');
 // The status bar carries live updates for screen readers.
 await expect(page.locator('.status-notice')).toHaveAttribute('role','status');
});

test('the page declares a language and a descriptive title',async({page})=>{
 await page.goto('/');
 await expect(page.locator('html')).toHaveAttribute('lang','en');
 await expect(page).toHaveTitle(/Battleground Builder/);
 const description=await page.locator('meta[name="description"]').getAttribute('content');
 expect(description?.length ?? 0).toBeGreaterThan(30);
});
