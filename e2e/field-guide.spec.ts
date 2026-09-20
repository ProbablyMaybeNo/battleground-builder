import {test,expect} from '@playwright/test';

test('field guide teaches the workflow and opens the related workspace panel',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Toggle Field guide'}).click();
 const guide=page.locator('#workspace-panel-help');
 await expect(guide).toBeVisible();
 await expect(guide.getByRole('heading',{name:'Build your first board'})).toBeVisible();
 await expect(guide.getByRole('tab')).toHaveCount(7);
 await guide.getByRole('tab',{name:'Build'}).click();
 await expect(guide.getByRole('heading',{name:'Build',exact:true})).toBeVisible();
 await guide.getByRole('button',{name:'Open Structures'}).click();
 await expect(page.locator('#workspace-panel-structures')).toBeVisible();
});
