import {test,expect} from '@playwright/test';
import {sampleBoard} from '../src/domain/model';
test('mechanics save, repeat, reload and export on the original board',async({page:p})=>{
 const board=sampleBoard();const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(b=>{if(!sessionStorage.getItem('nexus.board.draft.v1'))sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(b));},board);
 await p.goto('/');await p.getByRole('button',{name:'Toggle Mechanics panel',exact:true}).click();
 await p.locator('.mechanics-utilities > summary').click();await p.getByRole('button',{name:'Check current board',exact:true}).click();await expect(p.locator('p[role=status]')).toContainText('Board connected: 8 structures, 6 elements, 1 board objects');
 await p.getByRole('button',{name:'New mechanic',exact:true}).click();
 await p.getByLabel('Mechanic name',{exact:true}).fill('Designer check');await p.getByLabel('Mechanic name',{exact:true}).press('Tab');
 await p.getByLabel('Die sides',{exact:true}).fill('20');await p.getByLabel('Die sides',{exact:true}).press('Tab');
 await p.getByLabel('Fixed bonus or penalty',{exact:true}).fill('-2');await p.getByLabel('Fixed bonus or penalty',{exact:true}).press('Tab');
 await p.getByRole('button',{name:'Save mechanic in this browser',exact:true}).click();await expect(p.locator('p[role=status]')).toHaveText('Mechanic saved in this browser only.');
 const row=p.locator('.mechanic-library-row').filter({hasText:'Designer check'});await row.getByRole('button',{name:'Test',exact:true}).click();await p.getByRole('button',{name:'Try one roll',exact:true}).click();const modalResult=p.getByRole('dialog').getByRole('region',{name:'Check result'});await expect(modalResult).toBeVisible();const first=await modalResult.innerText();await p.getByRole('button',{name:'Repeat saved test',exact:true}).click();await expect(p.locator('p[role=status]')).toContainText('original board and seed');expect(await modalResult.innerText()).toBe(first);
 await p.getByRole('button',{name:'Close Test mechanic'}).click();const result=p.getByRole('region',{name:'Check result'});await p.getByRole('button',{name:'Repeat saved test',exact:true}).click();await expect(p.locator('p[role=status]')).toContainText('original board and seed');await expect(result).toContainText('Designer check');
 const download=p.waitForEvent('download');await p.getByRole('button',{name:'Export test run',exact:true}).click();expect((await download).suggestedFilename()).toMatch(/json$/);
 await p.reload();await p.getByRole('button',{name:'Toggle Mechanics panel',exact:true}).click();const reloaded=p.locator('.mechanic-library-row').filter({hasText:'Designer check'});await reloaded.getByRole('button',{name:'Test',exact:true}).click();await p.getByRole('button',{name:'Try one roll',exact:true}).click();await expect(p.getByRole('dialog')).toContainText('Designer check');
 expect(await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!))).toEqual(board);
 await p.screenshot({path:'verification/mechanics-foundation.png'});expect(errors).toEqual([]);
});
test('pool and opposed controls remain usable at compact desktop width',async({page:p})=>{
 await p.setViewportSize({width:1024,height:800});await p.goto('/');await p.getByRole('button',{name:'Toggle Mechanics panel',exact:true}).click();await p.getByRole('button',{name:'New mechanic',exact:true}).click();
 await p.getByLabel('Combine dice').selectOption('count_successes');await expect(p.getByLabel('Goal',{exact:true})).toBeDisabled();
 await p.getByLabel('Each die succeeds at').fill('1');await p.getByLabel('Each die succeeds at').press('Tab');
 await p.getByRole('navigation',{name:'Mechanic views'}).getByRole('button',{name:'Test',exact:true}).click();await p.getByRole('button',{name:'Try one roll',exact:true}).click();await expect(p.getByRole('region',{name:'Check result'})).toContainText('SUCCESS');
 await p.getByRole('navigation',{name:'Mechanic views'}).getByRole('button',{name:'Definition',exact:true}).click();await p.getByLabel('Combine dice').selectOption('sum');await p.getByLabel('Goal',{exact:true}).selectOption('opposed');
 await p.getByLabel('Fixed bonus or penalty',{exact:true}).fill('100');await p.getByLabel('Fixed bonus or penalty',{exact:true}).press('Tab');
 await p.getByRole('navigation',{name:'Mechanic views'}).getByRole('button',{name:'Test',exact:true}).click();await p.getByRole('button',{name:'Try one roll',exact:true}).click();await expect(p.getByRole('region',{name:'Check result'})).toContainText('Opponent score');
 expect(await p.locator('.side-panel .panel-content').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
 await p.getByRole('region',{name:'Check result'}).scrollIntoViewIfNeeded();await p.screenshot({path:'verification/mechanics-1024.png'});
});

test('duplicated mechanic saves independently of its original',async({page:p})=>{
 await p.goto('/');await p.getByRole('button',{name:'Toggle Mechanics panel'}).click();await p.getByRole('button',{name:'New mechanic',exact:true}).click();
 const fill=async(label:string,value:string)=>{await p.getByLabel(label,{exact:true}).fill(value);await p.getByLabel(label,{exact:true}).press('Tab');};
 await fill('Mechanic name','Accuracy');await fill('Fixed bonus or penalty','2');
 await p.getByRole('button',{name:'Save mechanic in this browser',exact:true}).click();await expect(p.locator('p[role=status]')).toHaveText('Mechanic saved in this browser only.');
 await p.locator('.mechanic-library-row').filter({has:p.getByText('Accuracy',{exact:true})}).getByRole('button',{name:'Edit',exact:true}).click();await p.getByRole('button',{name:'Duplicate mechanic',exact:true}).click();await expect(p.getByLabel('Mechanic name')).toHaveValue('Accuracy copy');
 await fill('Fixed bonus or penalty','5');await p.getByRole('button',{name:'Save mechanic in this browser',exact:true}).click();await expect(p.locator('p[role=status]')).toHaveText('Mechanic saved in this browser only.');
 await p.reload();await p.getByRole('button',{name:'Toggle Mechanics panel'}).click();
 await p.locator('.mechanic-library-row').filter({has:p.getByText('Accuracy',{exact:true})}).getByRole('button',{name:'Edit',exact:true}).click();await expect(p.getByLabel('Fixed bonus or penalty',{exact:true})).toHaveValue('2');await p.getByRole('button',{name:'Close Edit mechanic'}).click();
 await p.locator('.mechanic-library-row').filter({hasText:'Accuracy copy'}).getByRole('button',{name:'Edit',exact:true}).click();await expect(p.getByLabel('Fixed bonus or penalty',{exact:true})).toHaveValue('5');
});

test('explains seeded testing and reports exact one-die odds in plain language',async({page:p})=>{
 await p.goto('/');await p.getByRole('button',{name:'Toggle Mechanics panel'}).click();await p.getByRole('button',{name:'New mechanic',exact:true}).click();
 const views=p.getByRole('navigation',{name:'Mechanic views'});await expect(views.getByRole('button')).toHaveText(['Definition','Test']);
 await expect(p.getByRole('region',{name:'Modifiers'}).getByLabel('Modifier type')).toBeVisible();await expect(p.locator('details.advanced-mechanics-options > summary')).toContainText('Other advanced options');
 const fill=async(label:string,value:string)=>{await p.getByLabel(label,{exact:true}).fill(value);await p.getByLabel(label,{exact:true}).press('Tab');};
 await fill('Die sides','20');await fill('Target number','15');
 await views.getByRole('button',{name:'Test',exact:true}).click();
 await expect(p.getByLabel('Current rule summary')).toContainText('exact chance 30.0%');
 await expect(p.getByRole('button',{name:'Try one roll'})).toBeVisible();
 await p.getByRole('button',{name:'Estimate success chance',exact:true}).click();
 const distribution=p.getByRole('status',{name:'Dice distribution result'});await expect(distribution).toContainText('Exact chance for this simple one-die check: 30.0%.');
 await expect(distribution).toContainText('Average score (expected result)');await expect(distribution).toContainText('Most common score (mode)');await expect(distribution).toContainText('Typical score spread');
});

test('natural last-face success changes exact odds and advanced rules remain under Definition',async({page:p})=>{
 await p.goto('/');await p.getByRole('button',{name:'Toggle Mechanics panel'}).click();await p.getByRole('button',{name:'New mechanic',exact:true}).click();
 const fill=async(label:string,value:string)=>{await p.getByLabel(label,{exact:true}).fill(value);await p.getByLabel(label,{exact:true}).press('Tab');};
 await fill('Die sides','20');await fill('Target number','21');
 await p.getByRole('switch',{name:'Last face (20) automatically succeeds'}).click();
 await p.getByRole('navigation',{name:'Mechanic views'}).getByRole('button',{name:'Test',exact:true}).click();await p.getByRole('button',{name:'Estimate success chance',exact:true}).click();
 await expect(p.getByRole('status',{name:'Dice distribution result'})).toContainText('Exact chance for this simple one-die check: 5.0%.');
});

test('custom modifier bundles can alter a check and explain whether they applied',async({page:p})=>{
 await p.goto('/');await p.getByRole('button',{name:'Toggle Mechanics panel'}).click();await p.getByRole('button',{name:'New mechanic',exact:true}).click();
 await p.getByLabel('Modifier type').selectOption('blank');await p.getByRole('button',{name:'Add modifier',exact:true}).click();
 await p.getByLabel('Modifier 1 name').fill('Field-tested bonus');await p.getByLabel('Modifier 1 name').press('Tab');
 await p.getByLabel('Amount to add').fill('2');await p.getByLabel('Amount to add').press('Tab');
 await p.getByRole('navigation',{name:'Mechanic views'}).getByRole('button',{name:'Test',exact:true}).click();await p.getByRole('button',{name:'Try one roll',exact:true}).click();
 const result=p.getByRole('region',{name:'Check result'});await expect(result).toContainText('MODIFIER STATUS');await expect(result).toContainText('Field-tested bonus');await expect(result).toContainText('Applied');
});
