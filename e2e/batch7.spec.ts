import {openGameSystem,returnToBattleRules} from './panels';
import {writeFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';
import {battleExample} from '../src/simulation/battleExample';
import type {BattleRuntime} from '../src/simulation/battleRuntimeTypes';

for(const direction of ['highest','lowest'] as const)test(`initiative ${direction} authors, orders and resumes on the existing board`,async({page:p})=>{
 if(direction==='lowest')await p.setViewportSize({width:1024,height:900});
 const setup=battleExample(),errors:string[]=[];
 setup.units.forEach((u,i)=>{u.stats.move=[9,3,6,3][i];});
 writeFileSync('verification/batch7-example-setup.json',JSON.stringify(setup,null,2));
 p.on('pageerror',e=>errors.push(e.message));await p.goto('/');
 await p.getByRole('tab',{name:'Battle',exact:true}).click();
 await p.getByLabel('Import battle setup',{exact:true}).setInputFiles({name:'initiative.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(setup))});if(await p.getByRole('button',{name:'Review rules',exact:true}).isVisible())await p.getByRole('button',{name:'Review rules',exact:true}).click();await openGameSystem(p,setup.content);
 await p.getByRole('combobox',{name:'Turn structure',exact:true}).selectOption('initiative-unit');
 await returnToBattleRules(p);await expect(p.getByRole('button',{name:'Start battle',exact:true})).toBeDisabled();await openGameSystem(p);
 await p.getByRole('button',{name:'Configure initiative',exact:true}).click();
 const dialog=p.getByRole('dialog',{name:'Initiative ordering'});await expect(dialog).toBeVisible();expect((await dialog.boundingBox())!.width).toBeGreaterThan(700);
 await expect(dialog.getByRole('button',{name:'Save initiative',exact:true})).toBeDisabled();
 await p.getByLabel('Initiative stat',{exact:true}).selectOption('move');
 await p.getByLabel('Initiative direction',{exact:true}).selectOption(direction);
 await p.screenshot({path:`verification/batch7-editor-${direction}.png`});
 await p.getByRole('button',{name:'Save initiative',exact:true}).click();await expect(dialog).toHaveCount(0);
 await returnToBattleRules(p);await p.getByRole('button',{name:'Start battle',exact:true}).click();
 const save=async()=>{await p.getByRole('button',{name:'Save',exact:true}).click();return p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!) as BattleRuntime);};
 const initial=await save();expect(initial.rules.turnMode).toBe('initiative-unit');expect(initial.initiative).toBeTruthy();
 const order=initial.initiative!.order;expect(order).toHaveLength(4);
 const scores=order.map(id=>initial.initiative!.scores[id]);expect(scores).toEqual(direction==='highest'?[9,6,3,3]:[3,3,6,9]);
 await expect(p.getByRole('region',{name:'Initiative queue'})).toBeVisible();
 // Inspecting another unit must not permit it to activate out of sequence.
 await p.getByLabel('Active unit',{exact:true}).selectOption(order[1]);await expect(p.getByRole('button',{name:'Activate unit',exact:true})).toBeDisabled();
 await p.getByRole('region',{name:'Initiative queue'}).getByRole('row').filter({hasText:'Next'}).getByRole('button').click();
 await p.getByRole('button',{name:'Activate unit',exact:true}).click();
 const activated=await save();expect(activated.activation?.unitIds).toEqual([order[0]]);expect(activated.actions[order[0]]).toBe(2);
 await p.getByRole('button',{name:'Pause',exact:true}).click();const paused=await save();
 await p.reload();await p.getByRole('tab',{name:'Battle',exact:true}).click();await p.getByText('Demos and saved battles',{exact:true}).click();await p.getByRole('button',{name:'Load saved battle',exact:true}).click();expect(await save()).toEqual(paused);
 await p.getByRole('button',{name:'Resume',exact:true}).click();await p.getByRole('button',{name:'End activation',exact:true}).click();
 for(const id of order.slice(1)){
  await p.getByLabel('Active unit',{exact:true}).selectOption(id);await p.getByRole('button',{name:'Activate unit',exact:true}).click();await p.getByRole('button',{name:'End activation',exact:true}).click();
 }
 const round2=await save();expect(round2.round).toBe(2);expect(round2.activation?.completed).toEqual([]);expect(round2.setup.board).toEqual(initial.setup.board);
 await p.getByRole('region',{name:'Initiative queue'}).scrollIntoViewIfNeeded();await p.screenshot({path:`verification/batch7-queue-${direction}.png`});
 expect(errors).toEqual([]);
});
