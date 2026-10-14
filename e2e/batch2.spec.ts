import {test,expect,type Page,type Locator} from '@playwright/test';
import {batch1Library} from './batch1Fixture';
import {sampleBoard} from '../src/domain/model';
async function reveal(p:Page,locator:Locator){if(await locator.isVisible())return locator;const nav=p.getByRole('navigation',{name:'Mechanic views'});await nav.getByRole('button',{name:'Definition',exact:true}).click();if(await locator.isVisible())return locator;const summary=p.locator('details.advanced-mechanics-options > summary');if(await summary.isVisible()){const open=await summary.evaluate(el=>el.parentElement?.hasAttribute('open')??false);if(!open)await summary.click();if(await locator.isVisible())return locator;}await nav.getByRole('button',{name:'Test',exact:true}).click();return locator;}


test('Batch 2 authored critical rule is repeatable, saved, and isolated from the board',async({page:p})=>{
 const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));const board=sampleBoard();
 await p.addInitScript(b=>sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(b)),board);
 await p.goto('/');await p.getByRole('button',{name:'Toggle Library panel'}).click();
 await p.getByLabel('Import content JSON').setInputFiles({name:'library.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(batch1Library()))});
 await expect(p.getByText('Validated and imported content library.')).toBeVisible();
 await p.getByRole('button',{name:'Toggle Mechanics panel'}).click();await p.getByRole('button',{name:'New mechanic',exact:true}).click();
 const fill=async(label:string,value:string)=>{await (await reveal(p,p.getByLabel(label,{exact:true}))).fill(value);await (await reveal(p,p.getByLabel(label,{exact:true}))).press('Tab');};
 await fill('Mechanic name','Critical sandbox');await fill('Dice count','3');
 await (await reveal(p,p.getByRole('switch',{name:/Show advanced controls/}))).check();
 await (await reveal(p,p.getByLabel('Custom numeric faces enabled',{exact:true}))).check();await fill('Custom numeric faces (comma separated)','6, 6');
 await (await reveal(p,p.getByLabel('Keep/drop mode',{exact:true}))).selectOption('keep_highest');await fill('Keep/drop count','2');
 await p.locator('.advanced-editor > details > summary').filter({hasText:'Critical classification'}).click();await (await reveal(p,p.getByLabel('Critical enabled',{exact:true}))).check();
 await p.locator('.advanced-editor > details > summary').filter({hasText:'Outcome rules'}).click();await p.getByRole('button',{name:'Add outcome rule',exact:true}).click();
 await fill('Rule 1 name','Spend and mark');await (await reveal(p,p.getByLabel('Rule 1 trigger'))).selectOption('critical');
 await p.getByRole('button',{name:'Add cost',exact:true}).click();await fill('Cost 1 amount','1');
 await p.getByRole('button',{name:'Add effect',exact:true}).click();await (await reveal(p,p.getByLabel('Rule 1 effect 1 target'))).selectOption('target');await (await reveal(p,p.getByLabel('Rule 1 effect 1 operation'))).selectOption('status');await fill('Effect 1 status name','Marked');
 await (await reveal(p,p.getByLabel('Effect 1 unlimited duration'))).uncheck();await fill('Effect 1 duration','2');
 await p.locator('.advanced-editor > details > summary').filter({hasText:'Sandbox state'}).click();await fill('Actor Aim','2');await fill('Elapsed ticks','1');
 await p.getByRole('button',{name:'Save mechanic in this browser',exact:true}).click();await expect(p.getByText('Mechanic saved in this browser only.',{exact:true})).toBeVisible();
 await p.locator('.mechanic-library-row').filter({hasText:'Critical sandbox'}).getByRole('button',{name:'Test',exact:true}).click();await (await reveal(p,p.getByRole('button',{name:'Try one roll',exact:true}))).click();const result=p.getByRole('dialog').getByRole('region',{name:'Check result'});
 await expect(result).toContainText('SUCCESS · 12');await expect(result).toContainText('Spend and mark');await expect(result).toContainText('Applied');await expect(result).toContainText('Marked');
 const first=await result.innerText();await p.getByRole('navigation',{name:'Mechanic views'}).getByRole('button',{name:'Definition',exact:true}).click();await p.locator('details.advanced-mechanics-options > summary').click();await p.locator('.advanced-editor > details > summary').filter({hasText:'Sandbox state'}).click();await fill('Actor Aim','0');await fill('Elapsed ticks','20');await p.getByRole('navigation',{name:'Mechanic views'}).getByRole('button',{name:'Test',exact:true}).click();await p.getByRole('button',{name:'Repeat saved test',exact:true}).click();await expect(p.locator('p[role=status]')).toContainText('original board and seed');expect(await result.innerText()).toBe(first);await p.getByRole('button',{name:'Close Test mechanic'}).click();
 await p.getByRole('button',{name:'Repeat saved test',exact:true}).click();await expect(p.getByText('Test complete · repeated with the original board and seed.')).toBeVisible();
 await p.reload();await p.getByRole('button',{name:'Toggle Mechanics panel'}).click();await p.locator('.mechanic-library-row').filter({hasText:'Critical sandbox'}).getByRole('button',{name:'Edit',exact:true}).click();await reveal(p,p.getByLabel('Custom numeric faces (comma separated)'));await expect(p.getByLabel('Custom numeric faces (comma separated)')).toHaveValue('6, 6');
 expect(await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!))).toEqual(board);expect(errors).toEqual([]);
 await p.setViewportSize({width:1024,height:800});await p.locator('.side-panel .panel-content').scrollIntoViewIfNeeded();expect(await p.locator('.side-panel .panel-content').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);await p.screenshot({path:'verification/batch2-rules.png'});
});

test('Batch 2 distributions and bounded explosion errors are visible',async({page:p})=>{
 await p.goto('/');await p.getByRole('button',{name:'Toggle Mechanics panel'}).click();await p.getByRole('button',{name:'New mechanic',exact:true}).click();await (await reveal(p,p.getByRole('switch',{name:/Show advanced controls/}))).check();
 await (await reveal(p,p.getByRole('button',{name:'Estimate success chance',exact:true}))).click();await expect(p.getByLabel('Dice distribution result')).toContainText('1000');
 await (await reveal(p,p.getByLabel('Custom numeric faces enabled',{exact:true}))).check();await (await reveal(p,p.getByLabel('Custom numeric faces (comma separated)'))).fill('6, 6');await (await reveal(p,p.getByLabel('Custom numeric faces (comma separated)'))).press('Tab');
 await (await reveal(p,p.getByLabel('Advanced explode enabled',{exact:true}))).check();await (await reveal(p,p.getByRole('button',{name:'Try one roll',exact:true}))).click();await expect(p.getByRole('alert')).toContainText(/limit/i);
});

test('Batch 2 source values and invalid opponent drafts recover correctly',async({page:p})=>{
 const library=batch1Library();library.profiles[1].stats={aim:7};
 await p.goto('/');await p.getByRole('button',{name:'Toggle Library panel'}).click();
 await p.getByLabel('Import content JSON').setInputFiles({name:'library.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(library))});
 await expect(p.getByText('Validated and imported content library.')).toBeVisible();await p.getByRole('button',{name:'Toggle Mechanics panel'}).click();await p.getByRole('button',{name:'New mechanic',exact:true}).click();
 await (await reveal(p,p.getByRole('switch',{name:/Show advanced controls/}))).check();await p.locator('.advanced-editor > details > summary').filter({hasText:'Sandbox state'}).click();
 await expect(p.getByLabel('Actor Aim',{exact:true})).toHaveValue('3');await expect(p.getByLabel('Target Aim',{exact:true})).toHaveValue('7');
 await p.getByRole('navigation',{name:'Mechanic views'}).getByRole('button',{name:'Definition',exact:true}).click();await p.getByRole('region',{name:'Modifiers'}).getByLabel('Modifier type').selectOption('unit_stat');await p.getByRole('region',{name:'Modifiers'}).getByRole('button',{name:'Add modifier'}).click();await (await reveal(p,p.getByLabel('Acting unit for check'))).selectOption('profile:crawler');await expect(await reveal(p,p.getByLabel('Actor Aim',{exact:true}))).toHaveValue('7');await p.getByRole('button',{name:'Remove unit stat modifier 1'}).click();
 await (await reveal(p,p.getByLabel('Goal',{exact:true}))).selectOption('opposed');await p.locator('.advanced-editor > details > summary').filter({hasText:'Advanced opponent dice'}).click();await (await reveal(p,p.getByLabel('Advanced opponent dice enabled',{exact:true}))).check();
 const opponent=p.locator('.advanced-editor > details').filter({has:p.locator('summary').filter({hasText:'Advanced opponent dice'})});
 await opponent.getByLabel('Custom numeric faces enabled',{exact:true}).check();const faces=opponent.getByLabel('Custom numeric faces (comma separated)');await faces.fill('bad, 6');await faces.press('Tab');
 await expect(p.getByRole('button',{name:'Save mechanic in this browser',exact:true})).toBeDisabled();
 await (await reveal(p,p.getByLabel('Advanced opponent dice enabled',{exact:true}))).uncheck();await expect(p.getByRole('button',{name:'Save mechanic in this browser',exact:true})).toBeEnabled();
 await (await reveal(p,p.getByLabel('Advanced opponent dice enabled',{exact:true}))).check();await opponent.getByLabel('Custom numeric faces enabled',{exact:true}).check();await faces.fill('bad, 6');await faces.press('Tab');
 await (await reveal(p,p.getByLabel('Goal',{exact:true}))).selectOption('>=');await expect(p.getByRole('button',{name:'Save mechanic in this browser',exact:true})).toBeEnabled();
 await p.getByRole('button',{name:'Save mechanic in this browser',exact:true}).click();await expect(p.getByText('Mechanic saved in this browser only.',{exact:true})).toBeVisible();await p.locator('.mechanic-library-row').filter({hasText:'My check'}).getByRole('button',{name:'Test',exact:true}).click();await (await reveal(p,p.getByRole('button',{name:'Try one roll',exact:true}))).click();await expect(p.getByRole('dialog').getByRole('region',{name:'Check result'})).toBeVisible();await expect(p.getByRole('alert')).toHaveCount(0);
});
