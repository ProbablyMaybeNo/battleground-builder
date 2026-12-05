import {test,expect} from '@playwright/test';

test('field guide keeps reference help separate from the start here walkthrough',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Help',exact:true}).click();
 const guide=page.getByRole('dialog',{name:'Build your first board'});
 await expect(guide).toBeVisible();
 await expect(guide.getByRole('heading',{name:'Build your first board'})).toBeVisible();
 await guide.getByRole('tab',{name:'Guide reference'}).click();
 await expect(guide.getByText('From board to battle')).toBeVisible();
 await guide.getByRole('tab',{name:'Start here'}).click();
 await expect(guide.getByText('FIRST FIVE MINUTES')).toBeVisible();
 await guide.getByRole('tab',{name:'Guide reference'}).click();
 await expect(guide.getByText('A reliable checkpoint')).toBeVisible();
 await guide.locator('summary').filter({hasText:'Library and mechanics'}).click();
 await expect(guide.getByText('A complete library pass')).toBeVisible();
 await guide.locator('summary').filter({hasText:'Shortcuts, terms, and troubleshooting'}).click();
 await expect(guide.getByText('AP · Action points')).toBeVisible();
 await expect(guide.getByText('Troubleshooting checklist')).toBeVisible();
 await guide.locator('summary').filter({hasText:'Build, camera, and snapping'}).click();
 await guide.getByRole('button',{name:'Open Structures'}).click();
 await expect(page.locator('#workspace-panel-structures')).toBeVisible();
});
