import {test,expect} from '@playwright/test';
import {battleExample} from '../src/simulation/battleExample';
import {startBattle,defaultBattleRules} from '../src/simulation/battleRuntime';
import type {BattleRuntime} from '../src/simulation/battleRuntimeTypes';

test('authored live effects and status duration survive battle save and turns',async({page:p})=>{
 const setup=battleExample(),rules=defaultBattleRules(setup);rules.damage=0;rules.attack.advanced={rules:[{id:'hit',name:'Drain and focus',trigger:'success',priority:0,stacking:'stack',conditions:[],costs:[],effects:[{target:'target',operation:'add',key:'health',value:-1,duration:null},{target:'actor',operation:'status',key:'focused',value:1,duration:2}]}]};
 const runtime=startBattle(setup,rules,42);await p.goto('/');await p.getByRole('button',{name:'Toggle Battle panel'}).click();await p.getByLabel('Import battle',{exact:true}).setInputFiles({name:'effects.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(runtime))});
 await p.getByLabel('Target',{exact:true}).selectOption(setup.units[2].id);await p.locator('summary').filter({hasText:'Manual dice entry'}).click();await p.getByRole('textbox',{name:'Rolls',exact:true}).fill('6');await p.getByRole('textbox',{name:'Rolls',exact:true}).press('Tab');await p.getByRole('button',{name:'Ranged attack',exact:true}).click();await expect(p.getByText('Drain and focus: applied.',{exact:true}).first()).toBeVisible();await p.getByRole('button',{name:'Save',exact:true}).click();
 let saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!));expect(saved.setup.units[2].stats.health).toBe(2);expect(saved.statuses[setup.units[0].id].focused).toEqual({value:1,remaining:2});
 await p.getByRole('button',{name:'End turn',exact:true}).click();await p.getByRole('button',{name:'Save',exact:true}).click();saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!));expect(saved.statuses[setup.units[0].id].focused.remaining).toBe(1);
 await p.reload();await p.getByRole('button',{name:'Toggle Battle panel'}).click();await p.getByText('Demos and saved battles',{exact:true}).click();await p.getByRole('button',{name:'Load saved battle',exact:true}).click();await p.getByRole('button',{name:'End turn',exact:true}).click();await p.getByRole('button',{name:'End turn',exact:true}).click();await p.getByRole('button',{name:'Save',exact:true}).click();saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!));expect(saved.statuses[setup.units[0].id]).toBeUndefined();
});

test('play both teams through hacking, attacks, pause/save/resume and elimination victory',async({page:p})=>{
 const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('/');await p.getByRole('button',{name:'Toggle Battle panel'}).click();
 // Keep this scripted regression on its original four-scout fixture; the public demo is tested separately.
 const setup=battleExample(),rules={...defaultBattleRules(setup),armorStatId:'armor',movementStatId:'move',objectiveId:'demo-objective'};
 await p.getByLabel('Import battle',{exact:true}).setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(startBattle(setup,rules,42)))});
 const save=async()=>{await p.getByRole('button',{name:'Save',exact:true}).click();return p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!) as BattleRuntime);};
 const initial=await save();const editorBackup=await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.editor-backup.v1')!));const cyan=initial.setup.units.filter(u=>u.teamId==='cyan'),amber=initial.setup.units.filter(u=>u.teamId==='amber');expect(initial.teamOrder[0]).toBe('cyan');
 const manual=async(v:string)=>{const input=p.getByRole('textbox',{name:'Rolls',exact:true});if(!await input.isVisible())await p.locator('summary').filter({hasText:'Manual dice entry'}).click();await input.fill(v);await input.press('Tab');};
 await manual('6');await p.locator('summary').filter({hasText:'Terrain and objective'}).click();await p.getByLabel('Terrain',{exact:true}).selectOption('demo-terminal');await p.getByRole('button',{name:'Hack',exact:true}).click();await expect(p.getByText('Terminal hacked and marked used.',{exact:true}).first()).toBeVisible();
 const shoot=async(actor:string,target:string,roll='6')=>{await p.getByLabel('Active unit',{exact:true}).selectOption(actor);await p.getByLabel('Target',{exact:true}).selectOption(target);await manual(roll);await p.getByRole('button',{name:'Ranged attack',exact:true}).click();await expect(p.getByRole('button',{name:'Save',exact:true})).toBeEnabled();};
 await shoot(cyan[1].id,amber[0].id);await shoot(cyan[1].id,amber[0].id);
 await p.getByRole('button',{name:'Pause',exact:true}).click();const paused=await save();expect(paused.status).toBe('paused');expect(paused.setup.units.find(u=>u.id===amber[0].id)?.stats.health).toBe(1);expect(paused.setup.spatial?.states['demo-terminal'].used).toBe(true);
 await p.reload();await p.getByRole('button',{name:'Toggle Battle panel'}).click();await p.getByText('Demos and saved battles',{exact:true}).click();await p.getByRole('button',{name:'Load saved battle',exact:true}).click();expect(await save()).toEqual(paused);await p.getByRole('button',{name:'Resume',exact:true}).click();
 await p.getByRole('button',{name:'End turn',exact:true}).click();await shoot(amber[0].id,cyan[0].id,'1');await p.getByRole('button',{name:'End turn',exact:true}).click();
 await shoot(cyan[0].id,amber[0].id);await shoot(cyan[1].id,amber[1].id);await shoot(cyan[1].id,amber[1].id);await p.getByRole('button',{name:'End turn',exact:true}).click();
 await shoot(amber[1].id,cyan[0].id,'1');await p.getByRole('button',{name:'End turn',exact:true}).click();await shoot(cyan[0].id,amber[1].id);
 const finished=await save();expect(finished.status).toBe('finished');expect(finished.winner).toBe('cyan');expect(finished.eliminated).toHaveLength(2);expect(finished.events.filter(e=>e.check).every(e=>e.check?.manual?.length===1)).toBe(true);expect(finished.setup.board).toEqual(initial.setup.board);
 await p.screenshot({path:'verification/batch4-victory.png'});await p.getByRole('button',{name:'Back to board editor',exact:true}).click();await expect(p.getByTitle('Build (B)',{exact:true})).toBeEnabled();expect(await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!))).toEqual(editorBackup);expect(errors).toEqual([]);
});

test('configured objective victory, legal movement and invalid manual input are usable at compact width',async({page:p})=>{
 const setup=battleExample();setup.units[2].position={x:15,y:2,z:0};setup.units[3].position={x:15,y:4,z:0};const rules=defaultBattleRules(setup);rules.objectiveId='demo-objective';rules.objectivePoints=1;const runtime=startBattle(setup,rules,42);
 await p.setViewportSize({width:1024,height:768});await p.goto('/');await p.getByRole('button',{name:'Toggle Battle panel'}).click();await p.getByLabel('Import battle',{exact:true}).setInputFiles({name:'objective.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(runtime))});
 for(const [label,value] of [['Destination X','6'],['Destination Y','9']]){await p.getByLabel(label,{exact:true}).fill(value);await p.getByLabel(label,{exact:true}).press('Tab');}
 await p.getByRole('button',{name:'Preview move',exact:true}).click();await expect(p.getByRole('button',{name:'Commit move',exact:true})).toBeEnabled();await p.getByRole('button',{name:'Commit move',exact:true}).click();
 await p.locator('summary').filter({hasText:'Manual dice entry'}).click();await p.getByRole('textbox',{name:'Rolls',exact:true}).fill('abc');await p.getByRole('textbox',{name:'Rolls',exact:true}).press('Tab');await p.getByLabel('Target',{exact:true}).selectOption(setup.units[2].id);await p.getByRole('button',{name:'Ranged attack',exact:true}).click();await expect(p.getByText(/Manual rolls must/)).toBeVisible();
 await p.locator('summary').filter({hasText:'Terrain and objective'}).click();await p.getByRole('button',{name:'Capture',exact:true}).click();await p.getByRole('button',{name:'Save',exact:true}).click();const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!));expect(saved.status).toBe('finished');expect(saved.scores.cyan).toBe(1);expect(saved.setup.units[0].position).toEqual({x:6,y:9,z:0});
 await p.screenshot({path:'verification/batch4-objective-compact.png'});
});
