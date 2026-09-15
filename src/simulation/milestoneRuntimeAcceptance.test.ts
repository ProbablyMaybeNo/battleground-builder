import {describe,expect,it} from 'vitest';
import {battleExample} from './battleExample';
import {defaultBattleRules,executeBattleAction,startBattle,validateBattleRuntime} from './battleRuntime';
import {defaultMilestoneConfiguration} from './milestoneDefinitions';
import type {BattleCheckResolver,BattleRuntime} from './battleRuntimeTypes';

const resolver:BattleCheckResolver=async request=>({schema:'nexus.check_run',version:1,engine:{name:'acceptance',version:'1',source_hash:'manual'},seed:request.seed,initial_state:{score:6,successes:1},commands:[],events:[],final_state:{score:6,successes:1},result:{rolls:request.manualRolls??[6],kept:request.manualRolls??[6],score:6,success:true,margin:2,audit:{}},board_hash:'board',board_counts:{structures:0,elements:0,markers:0}});
function fixture():BattleRuntime{const setup=battleExample(),rules=defaultBattleRules(setup);rules.healthStatId='health';rules.milestone=defaultMilestoneConfiguration(setup,rules.attack,rules.hacking);return startBattle(setup,rules,17);}
function pair(runtime:BattleRuntime){const actor=runtime.setup.units.find(u=>u.teamId===runtime.teamOrder[runtime.turnIndex])!,target=runtime.setup.units.find(u=>u.teamId!==actor.teamId)!;return {actor,target};}

describe('Batches 11-18 battle integration',()=>{
 it('freezes a package, executes a no-roll status action, explains it, and round-trips exactly',async()=>{let runtime=fixture();const {actor}=pair(runtime);runtime=await executeBattleAction(runtime,{type:'authored',actorId:actor.id,actionId:'support',targetId:actor.id},resolver);expect(runtime.milestone?.system.system.name).toBe('Manual skirmish system');expect(runtime.milestone?.statuses.statuses.some(s=>s.affectedUnitId===actor.id&&s.definitionRef.id==='shielded')).toBe(true);expect(runtime.events.at(-1)?.details.join(' ')).toMatch(/no roll required|Shielded/);expect(validateBattleRuntime(JSON.parse(JSON.stringify(runtime)))).toEqual(runtime);});
 it('runs a checked multi-target area action, charges once, preserves pending state and does not duplicate targets',async()=>{let runtime=fixture();runtime.milestone!.configuration.interrupts=[];const {actor,target}=pair(runtime),before=runtime.actions[actor.id],pool=Object.values(runtime.milestone!.resources.pools).find(p=>p.ownerId===actor.teamId)!;const poolBefore=pool.balance;runtime=await executeBattleAction(runtime,{type:'authored',actorId:actor.id,actionId:'suppressive-fire',targetId:target.id,manualRolls:[6]},resolver);expect(runtime.actions[actor.id]).toBe(before-2);expect(runtime.milestone!.resources.pools[pool.id].balance).toBe(poolBefore-1);expect(new Set(runtime.milestone?.pendingArea?.targetIds??[target.id]).size).toBe((runtime.milestone?.pendingArea?.targetIds??[target.id]).length);const saved=validateBattleRuntime(JSON.parse(JSON.stringify(runtime)));if(saved.milestone?.pendingArea){const beforeSecond=saved.actions[actor.id];runtime=await executeBattleAction(saved,{type:'continueArea',actorId:actor.id,manualRolls:[6]},resolver);expect(runtime.actions[actor.id]).toBe(beforeSecond);} });
 it('persists manual sequence dice and never rerolls resolved steps',async()=>{let runtime=fixture();const {actor}=pair(runtime);runtime=await executeBattleAction(runtime,{type:'sequenceStart',actorId:actor.id,sequenceId:'attack-defense-injury'},resolver);runtime=await executeBattleAction(runtime,{type:'sequenceDice',actorId:actor.id,rolls:[5]},resolver);runtime=await executeBattleAction(runtime,{type:'sequenceResolve',actorId:actor.id,outcome:'success',score:5,margin:1},resolver);expect(runtime.milestone?.sequence?.resolvedSteps[0].manualDice).toEqual([5]);const restored=validateBattleRuntime(JSON.parse(JSON.stringify(runtime)));expect(restored.milestone?.sequence?.currentStepId).toBe('defense');expect(restored.milestone?.sequence?.resolvedSteps).toHaveLength(1);});
 it('uses independent charged equipment, exhausts a magazine, reloads from reserve and resumes exactly',async()=>{let runtime=fixture();const {actor,target}=pair(runtime),rifle=Object.values(runtime.milestone!.equipment.instances).find(x=>x.ownerUnitId===actor.id&&x.templateSnapshot.id==='example-rifle')??Object.values(runtime.milestone!.equipment.instances).find(x=>x.ownerUnitId===actor.id&&x.templateSnapshot.kind==='weapon')!;expect(rifle).toBeTruthy();runtime=await executeBattleAction(runtime,{type:'equipmentUse',actorId:actor.id,instanceId:rifle.id,targetId:target.id},resolver);const used=runtime.milestone!.equipment.instances[rifle.id];expect(used.magazine).toBeLessThan(rifle.magazine!);const restored=validateBattleRuntime(JSON.parse(JSON.stringify(runtime)));runtime=await executeBattleAction(restored,{type:'equipmentReload',actorId:actor.id,instanceId:rifle.id},resolver);expect(runtime.milestone!.equipment.instances[rifle.id].magazine).toBeGreaterThan(used.magazine!);expect(runtime.milestone!.equipment.instances[rifle.id].reserve).toBeLessThan(used.reserve!);});
 it('pauses advanced movement for ordered reactions, then revalidates and resumes with one action cost',async()=>{let runtime=fixture();const {actor}=pair(runtime),before=runtime.actions[actor.id],destination={x:actor.position!.x+.5,y:actor.position!.y,z:actor.position!.z};runtime=await executeBattleAction(runtime,{type:'advancedMove',actorId:actor.id,ruleId:'jump',destination,manualRolls:[6]},resolver);expect(runtime.milestone?.pendingInterrupt).toBeTruthy();expect(runtime.actions[actor.id]).toBe(before);while(runtime.milestone?.pendingInterrupt){const responder=runtime.milestone.pendingInterrupt.responders[runtime.milestone.pendingInterrupt.index];runtime=await executeBattleAction(runtime,{type:'interruptChoice',actorId:responder,choice:'pass'},resolver);}expect(runtime.setup.units.find(u=>u.id===actor.id)?.position).toEqual(destination);expect(runtime.actions[actor.id]).toBe(before-1);expect(runtime.events.at(-1)?.details.join(' ')).toMatch(/revalidated and resumed/);});
 it('records morale triggers, failed morale, rally, and manual retreat as supported state',async()=>{let runtime=fixture();const {actor}=pair(runtime);runtime=await executeBattleAction(runtime,{type:'morale',actorId:actor.id,operation:'trigger-casualty'},resolver);runtime=await executeBattleAction(runtime,{type:'morale',actorId:actor.id,operation:'failure'},resolver);expect(runtime.milestone?.morale[actor.id].condition).toMatch(/shaken|routing/);if(runtime.milestone?.morale[actor.id].retreatPending)runtime=await executeBattleAction(runtime,{type:'morale',actorId:actor.id,operation:'retreat'},resolver);runtime=await executeBattleAction(runtime,{type:'morale',actorId:actor.id,operation:'rally-success'},resolver);expect(runtime.milestone?.morale[actor.id].condition).toBe('steady');});
});


it('binds starter effects to custom stat IDs and starts without an armor stat', async()=>{
 const setup=battleExample();setup.content.stats=[{id:'designer-vitality',name:'Health',min:0,max:20}];
 for(const profile of setup.content.profiles){profile.stats={'designer-vitality':3};profile.loadout=[];}
 setup.content.equipment=[];
 for(const unit of setup.units){unit.stats={'designer-vitality':3};unit.profileSnapshot=structuredClone(setup.content.profiles.find(profile=>profile.id===unit.profileId)!);}
 const rules=defaultBattleRules(setup);rules.milestone=defaultMilestoneConfiguration(setup,rules.attack,rules.hacking);
 let runtime=startBattle(setup,rules,42);expect(runtime.setup.units.every(unit=>Object.keys(unit.stats).join()==='designer-vitality')).toBe(true);
 expect(runtime.milestone!.configuration.equipment.find(item=>item.id==='example.shield')).toBeUndefined();
 expect(runtime.milestone!.configuration.system.statuses.find(item=>item.id==='burning')!.ongoing[0].statId).toBe('designer-vitality');
 const actor=runtime.setup.units[0];actor.stats['designer-vitality']=2;runtime.milestone!.injuries[actor.id].health=2;
 runtime=await executeBattleAction(runtime,{type:'authored',actorId:actor.id,actionId:'field-dress',targetId:actor.id},resolver);
 expect(runtime.setup.units[0].stats['designer-vitality']).toBe(4);
 expect(validateBattleRuntime(JSON.parse(JSON.stringify(runtime)))).toEqual(runtime);
});


it('keeps the selected objective and points target when creating a default scenario',()=>{
 const setup=battleExample(),rules=defaultBattleRules(setup);rules.objectiveId='demo-objective';rules.objectivePoints=5;rules.interactionRange=3;
 rules.milestone=defaultMilestoneConfiguration(setup,rules.attack,rules.hacking);
 const runtime=startBattle(setup,rules,42);
 expect(runtime.phase2!.configuration.victory.threshold).toBe(5);
 expect(runtime.phase2!.configuration.objectives).toMatchObject([{markerId:'demo-objective',interactionRange:3}]);
 expect(runtime.phase2!.resetSnapshot!.rules.phase2!.victory.threshold).toBe(5);
 rules.phase2=structuredClone(runtime.phase2!.configuration);rules.phase2.victory.threshold=9;
 expect(startBattle(setup,rules,42).phase2!.configuration.victory.threshold).toBe(9);
});
