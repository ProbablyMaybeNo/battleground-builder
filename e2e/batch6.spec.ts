import {openGameSystem,returnToBattleRules} from './panels';
import {writeFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';
import {battleExample} from '../src/simulation/battleExample';
import type {BattleRuntime} from '../src/simulation/battleRuntimeTypes';
for(const mode of ['team','alternating-unit'] as const)test(`action economy authored and resumed in ${mode}`,async({page:p})=>{
 const setup=battleExample(),errors:string[]=[];writeFileSync('verification/batch6-example-setup.json',JSON.stringify(setup,null,2));p.on('pageerror',e=>errors.push(e.message));await p.goto('/');await p.getByRole('tab',{name:'Battle',exact:true}).click();
 await p.getByLabel('Import battle setup',{exact:true}).setInputFiles({name:'economy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(setup))});if(await p.getByRole('button',{name:'Review rules',exact:true}).isVisible())await p.getByRole('button',{name:'Review rules',exact:true}).click();await openGameSystem(p,setup.content);
 await p.getByRole('combobox',{name:'Turn structure',exact:true}).selectOption(mode);await p.getByRole('button',{name:'Configure action economy',exact:true}).click();
 const dialog=p.getByRole('dialog',{name:'Action economy'});await expect(dialog).toBeVisible();expect((await dialog.boundingBox())!.width).toBeGreaterThan(700);
 await p.getByLabel('Action allowance source').selectOption('health');
 for(const label of ['Movement AP cost','Ranged attack AP cost']){await p.getByLabel(label,{exact:true}).fill('2');await p.getByLabel(label,{exact:true}).press('Tab');}
 await p.getByRole('button',{name:'Save action economy',exact:true}).click();await expect(dialog).toHaveCount(0);await returnToBattleRules(p);await p.getByRole('button',{name:'Start battle',exact:true}).click();
 const save=async()=>{await p.getByRole('button',{name:'Save',exact:true}).click();return await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!) as BattleRuntime);};
 const initial=await save(),first=initial.setup.units.find(u=>u.teamId===initial.teamOrder[0])!,enemy=initial.setup.units.find(u=>u.teamId!==first.teamId)!;
 await p.getByLabel('Active unit',{exact:true}).selectOption(first.id);if(mode!=='team')await p.getByRole('button',{name:'Activate unit',exact:true}).click();
 const granted=await save();expect(granted.actions[first.id]).toBe(3);expect(granted.actionLimits?.[first.id]).toBe(3);
 await p.getByLabel('Target',{exact:true}).selectOption(enemy.id);await p.locator('summary').filter({hasText:'Manual dice entry'}).click();await p.getByLabel('Rolls',{exact:true}).fill('6');await p.getByLabel('Rolls',{exact:true}).press('Tab');await p.getByRole('button',{name:'Ranged attack',exact:true}).click();
 await expect(p.getByRole('button',{name:'Ranged attack',exact:true})).toBeDisabled();await expect(p.getByRole('button',{name:'Preview move',exact:true})).toBeDisabled();
 await p.getByRole('button',{name:'Pause',exact:true}).click();const paused=await save();expect(paused.actions[first.id]).toBe(1);expect(paused.events.at(-1)?.details.join(' ')).toMatch(/2.*AP|AP.*2/i);
 await p.reload();await p.getByRole('tab',{name:'Battle',exact:true}).click();await p.getByText('Demos and saved battles',{exact:true}).click();await p.getByRole('button',{name:'Load saved battle',exact:true}).click();expect(await save()).toEqual(paused);await p.getByRole('button',{name:'Resume',exact:true}).click();await p.getByRole('button',{name:mode==='team'?'End turn':'End activation',exact:true}).click();
 await p.getByLabel('Active unit',{exact:true}).selectOption(enemy.id);if(mode!=='team')await p.getByRole('button',{name:'Activate unit',exact:true}).click();const refreshed=await save();expect(refreshed.actions[enemy.id]).toBe(2);expect(refreshed.actionLimits?.[enemy.id]).toBe(2);expect(refreshed.setup.board).toEqual(initial.setup.board);
 await p.locator('summary').filter({hasText:'Action costs'}).click();await p.screenshot({path:`verification/batch6-${mode}.png`,animations:'disabled'});expect(errors).toEqual([]);
});
