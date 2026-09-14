import {test,expect} from '@playwright/test';
import {battleExample} from '../src/simulation/battleExample';
import type {BattleRuntime} from '../src/simulation/battleRuntimeTypes';

async function start(page:import('@playwright/test').Page){
 await page.goto('/');
 await page.getByRole('button',{name:'Toggle Battle panel'}).click();
 await page.getByLabel('Import battle setup',{exact:true}).setInputFiles({name:'milestone-board.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(battleExample()))});if(await page.getByRole('button',{name:'Review rules',exact:true}).isVisible())await page.getByRole('button',{name:'Review rules',exact:true}).click();
 await page.getByRole('button',{name:'Start battle',exact:true}).click();
 await page.getByRole('button',{name:'Save',exact:true}).click();
 return page.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!) as BattleRuntime);
}

async function save(page:import('@playwright/test').Page){
 await page.getByRole('button',{name:'Save',exact:true}).click();
 return page.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!) as BattleRuntime);
}

test('previews an authored area on the board with the exact affected models',async({page})=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));const runtime=await start(page),actor=runtime.setup.units.find(unit=>unit.teamId===runtime.teamOrder[runtime.turnIndex])!,target=runtime.setup.units.find(unit=>unit.teamId!==actor.teamId)!;
 await page.getByLabel('Active unit',{exact:true}).selectOption(actor.id);
 await page.getByLabel('Target',{exact:true}).selectOption(target.id);
 await page.getByLabel('Authored action',{exact:true}).selectOption('suppressive-fire');
 await page.getByLabel('Authored action target',{exact:true}).selectOption(`unit:${target.id}`);
 const preview=page.getByRole('region',{name:'Area preview'});await expect(preview).toContainText('CIRCLE');await expect(preview).toContainText(target.profileSnapshot.name);
 await page.getByRole('button',{name:'Show template on board',exact:true}).click();
 await page.screenshot({path:'verification/batch11-18-area-board.png'});
 expect(errors).toEqual([]);
});

test('previews, interrupts, saves and resumes an authored flight path',async({page})=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));let runtime=await start(page),actor=runtime.setup.units.find(unit=>unit.teamId===runtime.teamOrder[runtime.turnIndex])!,destination={x:actor.position!.x+1,y:actor.position!.y,z:actor.position!.z};
 await page.getByLabel('Active unit',{exact:true}).selectOption(actor.id);
 await page.getByLabel('Destination X',{exact:true}).fill(String(destination.x));await page.getByLabel('Destination X',{exact:true}).press('Enter');
 await page.locator('summary').filter({hasText:'Advanced and forced movement'}).click();
 await page.getByLabel('Movement mode',{exact:true}).selectOption('flight');
 await expect(page.getByRole('region',{name:'Movement preview'})).toContainText('landing valid');
 await page.getByRole('button',{name:'Show path on board',exact:true}).click();await page.screenshot({path:'verification/batch11-18-movement-board.png'});
 await page.getByRole('button',{name:'Commit Flight',exact:true}).click();await expect(page.getByRole('region',{name:'Pending interrupt'})).toBeVisible();runtime=await save(page);expect(runtime.milestone?.pendingMove?.destination).toEqual(destination);
 while(runtime.milestone?.pendingInterrupt){const responder=runtime.milestone.pendingInterrupt.responders[runtime.milestone.pendingInterrupt.index];await page.getByLabel('Active unit',{exact:true}).selectOption(responder);await page.getByRole('button',{name:'Pass',exact:true}).click();runtime=await save(page);}
 expect(runtime.setup.units.find(unit=>unit.id===actor.id)?.position).toEqual(destination);expect(runtime.events.at(-1)?.details.join(' ')).toMatch(/saved path point/);
 await page.getByRole('button',{name:'Pause',exact:true}).click();const paused=await save(page);await page.reload();await page.getByRole('button',{name:'Toggle Battle panel'}).click();await page.getByText('Demos and saved battles',{exact:true}).click();await page.getByRole('button',{name:'Load saved battle',exact:true}).click();expect(await save(page)).toEqual(paused);expect(errors).toEqual([]);
});

test('previews and executes an existing circle weapon through the original attack controls',async({page})=>{
 const setup=battleExample();setup.content.equipment=[...(setup.content.equipment??[]),{id:'browser-blast',name:'Browser blast',kind:'weapon' as const,slot:'',slotCost:0,cost:1,requiredTags:[],statModifiers:{},notes:'',weapon:{check:null,rangeBands:[{name:'all',min:0,max:20,modifier:0}],damage:1,penetration:0,ammunition:2,targetShape:'circle' as const,areaSize:3}}];for(const profile of setup.content.profiles)profile.loadout=[{equipmentId:'browser-blast',quantity:1}];for(const unit of setup.units)unit.profileSnapshot.loadout=[{equipmentId:'browser-blast',quantity:1}];const teams=setup.teamIds;setup.units.filter(unit=>unit.teamId===teams[0]).forEach((unit,index)=>unit.position={x:2+index,y:2,z:0});setup.units.filter(unit=>unit.teamId===teams[1]).forEach((unit,index)=>unit.position={x:6+index,y:2,z:0});
 await page.goto('/');await page.getByRole('button',{name:'Toggle Battle panel'}).click();await page.getByLabel('Import battle setup',{exact:true}).setInputFiles({name:'area-weapon.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(setup))});if(await page.getByRole('button',{name:'Review rules',exact:true}).isVisible())await page.getByRole('button',{name:'Review rules',exact:true}).click();await page.getByRole('button',{name:'Start battle',exact:true}).click();let runtime=await save(page),actor=runtime.setup.units.find(unit=>unit.teamId===runtime.teamOrder[runtime.turnIndex])!,enemies=runtime.setup.units.filter(unit=>unit.teamId!==actor.teamId),health=enemies.map(unit=>unit.stats.health);
 await page.getByLabel('Active unit',{exact:true}).selectOption(actor.id);await page.getByLabel('Target',{exact:true}).selectOption(enemies[0].id);await page.getByLabel('Weapon',{exact:true}).selectOption('browser-blast');const preview=page.getByRole('region',{name:'Legacy area weapon preview'});await expect(preview).toContainText('CIRCLE');await expect(preview).toContainText(enemies[1].profileSnapshot.name);await page.getByRole('button',{name:'Show weapon template on board',exact:true}).click();await page.screenshot({path:'verification/batch11-18-legacy-area-board.png'});await page.locator('summary').filter({hasText:'Manual dice entry'}).click();await page.getByLabel('Rolls',{exact:true}).fill('6');await page.getByLabel('Rolls',{exact:true}).press('Enter');await page.getByRole('button',{name:/Ranged attack/}).click();runtime=await save(page);expect(enemies.map(unit=>runtime.setup.units.find(candidate=>candidate.id===unit.id)!.stats.health)).toEqual(health.map(value=>value-1));expect(runtime.ammunition[`${actor.id}:browser-blast`]).toBe(1);
});

