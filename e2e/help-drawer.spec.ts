import {expect,test} from '@playwright/test';
import {GUIDE_DIALOG,closeFieldGuide,openFieldGuide} from './panels';

/** The Field guide is a non-modal Help drawer: the workspace behind it stays usable. */

test('opens on Start here as a named, non-modal dialog and takes focus',async({page})=>{
 await page.goto('/');
 const drawer=await openFieldGuide(page);
 await expect(drawer).toHaveAttribute('role','dialog');
 await expect(drawer).toHaveAttribute('aria-modal','false');
 await expect(page.getByRole('dialog',{name:'Build your first board'})).toBeVisible();
 await expect(drawer.getByRole('tab',{name:'Start here'})).toHaveAttribute('aria-selected','true');
 await expect(drawer.getByText('FIRST FIVE MINUTES')).toBeVisible();
 await expect(drawer).toBeFocused();
 // Reopening starts on Start here again.
 await drawer.getByRole('tab',{name:'Guide reference'}).click();
 await closeFieldGuide(page);
 await expect(page.getByRole('button',{name:'Help',exact:true})).toBeFocused();
 await openFieldGuide(page);
 await expect(drawer.getByRole('tab',{name:'Start here'})).toHaveAttribute('aria-selected','true');
});

test('leaves the workspace interactive and closes from its own controls',async({page})=>{
 await page.goto('/');
 await openFieldGuide(page);
 await page.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();
 await expect(page.locator('.side-panel :is(.panel-content, .lib-body)')).toBeVisible();
 await expect(page.locator(GUIDE_DIALOG)).toBeVisible();
 await page.getByRole('button',{name:'Close Field guide',exact:true}).click();
 await expect(page.locator(GUIDE_DIALOG)).toHaveCount(0);
 await openFieldGuide(page);
 await page.getByRole('button',{name:'Back to workspace',exact:true}).click();
 await expect(page.locator(GUIDE_DIALOG)).toHaveCount(0);
});

test('linked pages open their workspace and close the drawer',async({page})=>{
 await page.goto('/');
 const drawer=await openFieldGuide(page);
 await drawer.getByRole('button',{name:'Open Simulate'}).click();
 await expect(page).toHaveURL(/#simulate$/);
 await expect(drawer).toHaveCount(0);
 await openFieldGuide(page);
 await drawer.getByRole('tab',{name:'Guide reference'}).click();
 await drawer.locator('summary').filter({hasText:'Save and recover'}).click();
 await drawer.getByRole('button',{name:'Open Data'}).first().click();
 await expect(page.getByRole('button',{name:'Download full backup'})).toBeVisible();
});

test('stays open across a reload and fits a short window',async({page})=>{
 await page.setViewportSize({width:1024,height:700});
 await page.goto('/');
 await openFieldGuide(page);
 await page.reload();
 const drawer=page.locator(GUIDE_DIALOG);
 await expect(drawer).toBeVisible();
 expect((await drawer.boundingBox())!.height).toBeLessThanOrEqual(700);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
});
