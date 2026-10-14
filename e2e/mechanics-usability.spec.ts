import {expect,test} from '@playwright/test';

test('modifier starters are visible in Definition and test results lead the Test view',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Toggle Mechanics panel'}).click();
 await page.getByRole('button',{name:'New mechanic',exact:true}).click();
 await expect(page.getByRole('region',{name:'Modifiers'})).toBeVisible();
 await expect(page.getByLabel('Fixed bonus or penalty')).toBeVisible();
 await page.getByLabel('Mechanic name').fill('Design check');
 await page.getByLabel('Die sides').fill('20');await page.getByLabel('Die sides').press('Tab');
 await page.getByLabel('Target number').fill('15');await page.getByLabel('Target number').press('Tab');
 await expect(page.getByLabel('Current rule summary')).toContainText('exact chance 30.0%');
 await page.getByLabel('Modifier type').selectOption('roll_penalty');
 await page.getByRole('button',{name:'Add modifier'}).click();
 await expect(page.getByLabel('Modifier 1 name')).toHaveValue('Roll penalty');
 await page.screenshot({path:'verification/mechanics-definition-usability.png'});
 await page.getByRole('navigation',{name:'Mechanic views'}).getByRole('button',{name:'Test'}).click();
 await expect(page.getByRole('button',{name:'Try one roll'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Estimate success chance'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Try one roll'}).evaluate(element=>element.compareDocumentPosition(document.querySelector('.mechanic-test-settings'))&Node.DOCUMENT_POSITION_FOLLOWING)).toBeTruthy();
 await page.getByRole('button',{name:'Try one roll'}).click();
 await expect(page.getByRole('region',{name:'Check result'})).toBeVisible();
 await expect(page.getByRole('dialog').locator('p[role="status"]')).toContainText('Test complete');
 await page.getByRole('button',{name:'Estimate success chance'}).click();
 await expect(page.getByRole('status',{name:'Dice distribution result'})).toBeVisible();
});

test('Library stat handoff preserves an unfinished mechanic',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Toggle Mechanics panel'}).click();
 await page.getByRole('button',{name:'New mechanic',exact:true}).click();
 await page.getByLabel('Mechanic name').fill('Cover check draft');
 await page.getByLabel('Modifier type').selectOption('blank');
 await page.getByRole('button',{name:'Add modifier',exact:true}).click();
 await expect(page.getByRole('button',{name:'Add stat condition'})).toBeDisabled();
 await page.getByRole('button',{name:'Create a stat in Library'}).click();
 await expect(page.getByRole('heading',{name:'Game library'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Return to mechanic draft'})).toBeVisible();
 await page.getByRole('button',{name:'New Stat'}).click();
 await page.getByLabel('Stat name').fill('Cover');
 await page.getByRole('dialog',{name:'New Stat'}).getByRole('button',{name:'Save'}).click();
 await page.getByRole('button',{name:'Return to mechanic draft'}).click();
 await expect(page.getByLabel('Mechanic name')).toHaveValue('Cover check draft');
 await expect(page.getByLabel('Modifier 1 name')).toHaveValue('New modifier');
 await expect(page.getByRole('button',{name:'Add stat condition'})).toBeEnabled();
});
