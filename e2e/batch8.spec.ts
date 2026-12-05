import {openGameSystem,returnToBattleRules} from './panels';
import {test,expect} from '@playwright/test';
import {battleExample} from '../src/simulation/battleExample';
import type {BattleRuntime} from '../src/simulation/battleRuntimeTypes';
for(const exitName of ['Back to board editor','Return to board editing'])test(`reaction survives ${exitName} and saved reload`,async({page:p})=>{
 const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('/');
 await p.getByRole('tab',{name:'Battle',exact:true}).click();
 const setup=battleExample();
 await p.getByLabel('Import battle setup',{exact:true}).setInputFiles({name:'reactions.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(setup))});if(await p.getByRole('button',{name:'Review rules',exact:true}).isVisible())await p.getByRole('button',{name:'Review rules',exact:true}).click();await openGameSystem(p,setup.content);
 await p.getByRole('button',{name:'Configure reactions',exact:true}).click();
 const dialog=p.getByRole('dialog',{name:'Reaction rules'});await expect(dialog).toBeVisible();
 expect((await dialog.boundingBox())!.width).toBeLessThanOrEqual(500);
 await p.getByText('After being attacked',{exact:true}).click();await p.getByText('After enemy movement',{exact:true}).click();
 await p.getByRole('button',{name:'Save reactions',exact:true}).click();
 await returnToBattleRules(p);await p.getByRole('button',{name:'Start battle',exact:true}).click();
 const save=async()=>{await p.getByRole('button',{name:'Save',exact:true}).click();return p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!) as BattleRuntime);};
 const initial=await save(),first=initial.setup.units.find(u=>u.teamId===initial.teamOrder[0])!,enemy=initial.setup.units.find(u=>u.teamId!==first.teamId)!;
 await p.getByLabel('Active unit',{exact:true}).selectOption(first.id);await p.getByLabel('Target',{exact:true}).selectOption(enemy.id);
 await p.locator('summary').filter({hasText:'Manual dice entry'}).click();await p.getByLabel('Rolls',{exact:true}).fill('6');
 await p.getByRole('button',{name:'Ranged attack',exact:true}).click();
 const region=p.getByRole('region',{name:'Pending reaction'});await expect(region).toBeInViewport();
 await expect(p.getByRole('button',{name:'End turn',exact:true})).toBeDisabled();
 const pending=await save();expect(pending.reaction?.eligible).toEqual([enemy.id]);
 if(exitName==='Return to board editing')await p.getByRole('tab',{name:'Board',exact:true}).click();
 const exit=p.getByRole('button',{name:exitName,exact:true});if(exitName==='Back to board editor')await expect(exit).toBeInViewport();await exit.click();
 await expect(exit).toHaveCount(0);await p.getByRole('tab',{name:'Battle',exact:true}).click();
 // Leaving a live battle clears the in-memory runtime by design (D3/D4), so the
 // route back is the saved battle. What matters for the gate is that the pending
 // reaction survives the round trip, not which control reopens it.
 await p.getByText('Demos and saved battles',{exact:true}).click();
 await p.getByRole('button',{name:'Load saved battle',exact:true}).click();
 await p.getByRole('button',{name:'Resume',exact:true}).click();await expect(region).toBeVisible();
 await p.getByRole('button',{name:'Pause',exact:true}).click();const paused=await save();
 await p.reload();await p.getByRole('tab',{name:'Battle',exact:true}).click();await p.getByText('Demos and saved battles',{exact:true}).click();await p.getByRole('button',{name:'Load saved battle',exact:true}).click();expect(await save()).toEqual(paused);
 await p.getByRole('button',{name:'Resume',exact:true}).click();
 await p.getByText('Reaction manual dice',{exact:true}).click();await p.getByLabel('Reaction rolls',{exact:true}).fill('6');
 await p.screenshot({path:'verification/batch8-reaction.png'});
 await p.getByRole('button',{name:'Return fire',exact:true}).click();await expect(region).toHaveCount(0);
 const resolved=await save();expect(resolved.reactionsUsed?.[enemy.id]).toBe(1);expect(resolved.actions).toEqual(pending.actions);expect(resolved.setup.units.find(u=>u.id===first.id)!.stats.health).toBeLessThan(pending.setup.units.find(u=>u.id===first.id)!.stats.health);
 expect(errors).toEqual([]);
});

test('deployment return button exits directly and preserves setup for resume',async({page:p})=>{
 await p.goto('/');await p.getByRole('tab',{name:'Battle',exact:true}).click();
 await p.getByLabel('Import battle setup',{exact:true}).setInputFiles({name:'setup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(battleExample()))});if(await p.getByRole('button',{name:'Review rules',exact:true}).isVisible())await p.getByRole('button',{name:'Review rules',exact:true}).click();
 const floating=p.getByRole('button',{name:'Return to board editing',exact:true});await expect(floating).toHaveCount(0);
 await p.getByRole('tab',{name:'Board',exact:true}).click();await expect(floating).toBeInViewport();
 await p.screenshot({path:'verification/board-floating-exit.png'});await floating.click();
 await expect(p.getByTitle('Select (V)',{exact:true})).toBeEnabled();
 await p.getByRole('tab',{name:'Battle',exact:true}).click();
 await p.getByRole('button',{name:'Resume current setup',exact:true}).click();
 await p.getByRole('button',{name:'Review rules',exact:true}).click();
 await expect(p.getByRole('button',{name:'Start battle',exact:true})).toBeVisible();
});

/**
 * Regression: leaving a live battle clears the in-memory runtime, so before
 * this was fixed an unsaved battle was discarded while the notice said it was
 * paused. Nothing was written to storage and no route back existed.
 */
test('leaving a live battle without saving keeps it, and says where it went',async({page:p})=>{
 await p.goto('/');
 await p.getByRole('tab',{name:'Battle',exact:true}).click();
 await p.getByLabel('Import battle setup',{exact:true}).setInputFiles({name:'unsaved.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(battleExample()))});
 if(await p.getByRole('button',{name:'Review rules',exact:true}).isVisible())await p.getByRole('button',{name:'Review rules',exact:true}).click();
 await p.getByRole('button',{name:'Start battle',exact:true}).click();

 // Deliberately never press Save.
 expect(await p.evaluate(()=>localStorage.getItem('nexus.battle.runtime.v1'))).toBeNull();

 await p.getByRole('button',{name:'Back to board editor',exact:true}).click();

 const stored=await p.evaluate(()=>localStorage.getItem('nexus.battle.runtime.v1'));
 expect(stored,'an unsaved live battle must not be discarded on exit').not.toBeNull();
 await expect(p.locator('.status-notice')).toContainText(/Saved battle ready/i);

 // And it must actually load back.
 await p.getByRole('tab',{name:'Battle',exact:true}).click();
 await p.getByText('Demos and saved battles',{exact:true}).click();
 await p.getByRole('button',{name:'Load saved battle',exact:true}).click();
 await expect(p.getByRole('button',{name:'Resume',exact:true})).toBeVisible();
});
