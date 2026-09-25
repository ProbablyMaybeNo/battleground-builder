import {expect,test} from '@playwright/test';
import {GUIDE_BACKDROP,GUIDE_DIALOG,closeFieldGuide,openFieldGuide} from './panels';

/**
 * The Field Guide's intended behaviour as a modal dialog.
 *
 * It was a side panel until `621a0ce`. Several suites still asserted the old
 * shape, and one consequence — that the backdrop takes a rail click — was
 * previously recorded as an unexplained failure. It is not a defect: a dialog
 * with `aria-modal="true"` is supposed to take that click. These tests pin the
 * behaviour down so the question does not come back.
 */

test('opens as a modal dialog with an accessible name',async({page})=>{
 await page.goto('/');
 const dialog=await openFieldGuide(page);

 await expect(dialog).toHaveAttribute('role','dialog');
 await expect(dialog).toHaveAttribute('aria-modal','true');
 // The name comes from the visible heading, so it stays true if the copy changes.
 const labelledBy=await dialog.getAttribute('aria-labelledby');
 expect(labelledBy).toBeTruthy();
 await expect(page.locator(`#${labelledBy}`)).toBeVisible();
});

test('moves focus into the dialog when it opens',async({page})=>{
 await page.goto('/');
 await openFieldGuide(page);
 const focusedInsideDialog=await page.evaluate(sel=>{
  const dialog=document.querySelector(sel);
  return Boolean(dialog&&document.activeElement&&dialog.contains(document.activeElement));
 },GUIDE_DIALOG);
 expect(focusedInsideDialog,'focus must enter the dialog, not stay on the page behind it').toBe(true);
});

test('dismisses on Escape',async({page})=>{
 await page.goto('/');
 await openFieldGuide(page);
 await page.keyboard.press('Escape');
 await expect(page.locator(GUIDE_DIALOG)).toHaveCount(0);
});

test('dismisses when the backdrop is clicked, but not the dialog itself',async({page})=>{
 await page.goto('/');
 const dialog=await openFieldGuide(page);

 // Clicking inside must not close it.
 await dialog.click({position:{x:10,y:10}});
 await expect(dialog).toBeVisible();

 // Clicking the backdrop must.
 await page.locator(GUIDE_BACKDROP).click({position:{x:4,y:4}});
 await expect(page.locator(GUIDE_DIALOG)).toHaveCount(0);
});

test('closes from its own close control',async({page})=>{
 await page.goto('/');
 await openFieldGuide(page);
 await page.getByRole('button',{name:'Close Field guide',exact:true}).click();
 await expect(page.locator(GUIDE_DIALOG)).toHaveCount(0);
});

test('blocks interaction with the workspace behind it',async({page})=>{
 await page.goto('/');
 await openFieldGuide(page);

 // The backdrop covers the rail, so a rail button is not the click target.
 const rail=page.getByRole('button',{name:'Toggle Board panel',exact:true});
 const box=(await rail.boundingBox())!;
 const topmost=await page.evaluate(({x,y})=>{
  const element=document.elementFromPoint(x,y);
  return element?.closest('.field-guide-modal')?'modal':'workspace';
 },{x:box.x+box.width/2,y:box.y+box.height/2});
 expect(topmost,'a modal must sit above the workspace').toBe('modal');

 // And the side panel does not open behind it.
 await expect(page.locator('.side-panel')).toHaveCount(0);
});

test('the rail is usable again once the guide is dismissed',async({page})=>{
 await page.goto('/');
 await openFieldGuide(page);
 await closeFieldGuide(page);

 await page.getByRole('button',{name:'Toggle Board panel',exact:true}).click();
 await expect(page.locator('.side-panel .panel-content')).toBeVisible();
});

test('reopens cleanly after being dismissed',async({page})=>{
 await page.goto('/');
 await openFieldGuide(page);
 await closeFieldGuide(page);
 await openFieldGuide(page);
 await expect(page.locator(GUIDE_DIALOG)).toHaveCount(1);
});

test('its content scrolls within the viewport rather than stretching the page',async({page})=>{
 await page.setViewportSize({width:1024,height:700});
 await page.goto('/');
 const dialog=await openFieldGuide(page);

 const box=(await dialog.boundingBox())!;
 expect(box.height).toBeLessThanOrEqual(700);
 const horizontal=await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1);
 expect(horizontal,'the guide must not introduce horizontal page scroll').toBe(true);
});
