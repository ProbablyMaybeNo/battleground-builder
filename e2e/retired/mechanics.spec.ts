import {test,expect} from '@playwright/test';
import {sampleBoard} from '../src/domain/model';
import {checkResult,liveResult,mechanicRow,newMechanic,saveMechanic} from './panels';
test('mechanics save, repeat, reload and export on the original board',async({page:p})=>{
 const board=sampleBoard();const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(b=>{if(!sessionStorage.getItem('nexus.board.draft.v1'))sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(b));},board);
 await p.goto('/');await p.getByRole('tab',{name:'Mechanics',exact:true}).click();
 await expect(p.getByRole('button',{name:/Check (current )?board/})).toHaveCount(0);
 await p.getByRole('tab',{name:'Board',exact:true}).click();await p.getByRole('button',{name:'Toggle Board panel',exact:true}).click();await p.getByRole('button',{name:'Check board',exact:true}).click();await expect(p.getByRole('region',{name:'Board check'}).getByRole('status')).toContainText('Board connected: 8 structures, 6 elements, 1 board objects');
 await p.getByRole('tab',{name:'Mechanics',exact:true}).click();
 await p.getByRole('button',{name:'New mechanic',exact:true}).click();
 await p.getByLabel('Mechanic name',{exact:true}).fill('Designer check');await p.getByLabel('Mechanic name',{exact:true}).press('Tab');
 await p.getByLabel('Die sides',{exact:true}).fill('20');await p.getByLabel('Die sides',{exact:true}).press('Tab');
 await p.getByLabel('Fixed bonus or penalty',{exact:true}).fill('-2');await p.getByLabel('Fixed bonus or penalty',{exact:true}).press('Tab');
 await saveMechanic(p);
 const result=checkResult(p);await p.getByRole('button',{name:'Try one roll',exact:true}).click();await expect(result).toBeVisible();const first=await result.innerText();
 await p.getByRole('button',{name:'Repeat saved test',exact:true}).click();await expect(p.getByText(/original board and seed/)).toBeVisible();expect(await result.innerText()).toBe(first);
 await expect(result).toContainText('Designer check');
 const download=p.waitForEvent('download');await p.getByRole('button',{name:'Export test run',exact:true}).click();expect((await download).suggestedFilename()).toMatch(/json$/);
 await p.reload();await p.getByRole('tab',{name:'Mechanics',exact:true}).click();await expect(mechanicRow(p,'Designer check')).toBeVisible();await expect(p.getByLabel('Mechanic name',{exact:true})).toHaveValue('Designer check');await p.getByRole('button',{name:'Try one roll',exact:true}).click();await expect(result).toContainText('Designer check');
 expect(await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!))).toEqual(board);
 await p.screenshot({path:'verification/mechanics-foundation.png'});expect(errors).toEqual([]);
});
test('pool and opposed controls remain usable at compact desktop width',async({page:p})=>{
 await p.setViewportSize({width:1024,height:800});await p.goto('/');await newMechanic(p);
 await p.getByLabel('Combine dice').selectOption('count_successes');await expect(p.getByLabel('Goal',{exact:true})).toBeDisabled();
 await p.getByLabel('Each die succeeds at').fill('1');await p.getByLabel('Each die succeeds at').press('Tab');
 await p.getByRole('button',{name:'Try one roll',exact:true}).click();await expect(checkResult(p)).toContainText('SUCCESS');
 await p.getByLabel('Combine dice').selectOption('sum');await p.getByLabel('Goal',{exact:true}).selectOption('opposed');
 await p.getByLabel('Fixed bonus or penalty',{exact:true}).fill('100');await p.getByLabel('Fixed bonus or penalty',{exact:true}).press('Tab');
 await p.getByRole('button',{name:'Try one roll',exact:true}).click();await expect(checkResult(p)).toContainText('Opponent score');
 expect(await p.locator('.side-panel :is(.panel-content, .lib-body)').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
 await p.getByRole('region',{name:'Check result'}).scrollIntoViewIfNeeded();await p.screenshot({path:'verification/mechanics-1024.png'});
});

test('duplicated mechanic saves independently of its original',async({page:p})=>{
 await p.goto('/');await newMechanic(p);
 const fill=async(label:string,value:string)=>{await p.getByLabel(label,{exact:true}).fill(value);await p.getByLabel(label,{exact:true}).press('Tab');};
 await fill('Mechanic name','Accuracy');await fill('Fixed bonus or penalty','2');await saveMechanic(p);
 await p.getByRole('button',{name:'Duplicate',exact:true}).click();await expect(p.getByLabel('Mechanic name',{exact:true})).toHaveValue('Accuracy copy');
 await fill('Fixed bonus or penalty','5');await saveMechanic(p);
 await p.reload();await p.getByRole('tab',{name:'Mechanics',exact:true}).click();
 await mechanicRow(p,'Accuracy').click();await expect(p.getByLabel('Fixed bonus or penalty',{exact:true})).toHaveValue('2');
 await mechanicRow(p,'Accuracy copy').click();await expect(p.getByLabel('Fixed bonus or penalty',{exact:true})).toHaveValue('5');
});

test('explains seeded testing and reports exact one-die odds in plain language',async({page:p})=>{
 await p.goto('/');await newMechanic(p);
 await expect(p.getByRole('region',{name:'Modifiers'}).getByLabel('Modifier type')).toBeVisible();await expect(p.locator('details.advanced-mechanics-options > summary')).toContainText('Other advanced options');
 const fill=async(label:string,value:string)=>{await p.getByLabel(label,{exact:true}).fill(value);await p.getByLabel(label,{exact:true}).press('Tab');};
 await fill('Die sides','20');await fill('Target number','15');
 await expect(p.getByRole('group',{name:'Success chance'})).toContainText('30.0%');
 await expect(p.getByRole('button',{name:'Try one roll'})).toBeVisible();
 await p.getByRole('button',{name:'Estimate success chance',exact:true}).click();
 const distribution=p.getByRole('status',{name:'Dice distribution result'});await expect(distribution).toContainText('Exact chance for this simple one-die check: 30.0%.');
 await expect(distribution).toContainText('Average score (expected result)');await expect(distribution).toContainText('Most common score (mode)');await expect(distribution).toContainText('Typical score spread');
});

test('natural last-face success changes exact odds',async({page:p})=>{
 await p.goto('/');await newMechanic(p);
 const fill=async(label:string,value:string)=>{await p.getByLabel(label,{exact:true}).fill(value);await p.getByLabel(label,{exact:true}).press('Tab');};
 await fill('Die sides','20');await fill('Target number','21');
 await p.getByRole('switch',{name:'Last face (20) automatically succeeds'}).click();
 await expect(p.getByRole('group',{name:'Success chance'})).toContainText('5.0%');
 await liveResult(p).getByRole('button',{name:'Estimate success chance',exact:true}).click();
 await expect(p.getByRole('status',{name:'Dice distribution result'})).toContainText('Exact chance for this simple one-die check: 5.0%.');
});

test('custom modifier bundles can alter a check and explain whether they applied',async({page:p})=>{
 await p.goto('/');await newMechanic(p);
 await p.getByLabel('Modifier type').selectOption('blank');await p.getByRole('button',{name:'Add modifier',exact:true}).click();
 await p.getByLabel('Modifier 1 name').fill('Field-tested bonus');await p.getByLabel('Modifier 1 name').press('Tab');
 await p.getByLabel('Amount to add').fill('2');await p.getByLabel('Amount to add').press('Tab');
 await p.getByRole('button',{name:'Try one roll',exact:true}).click();
 const result=checkResult(p);await expect(result).toContainText('MODIFIER STATUS');await expect(result).toContainText('Field-tested bonus');await expect(result).toContainText('Applied');
});
