import {describe,expect,it} from 'vitest';
import {makeStructure} from '../domain/model';
import {battleExample} from './battleExample';
import {defaultBattleRules,executeBattleAction,startBattle,validateBattleRuntime} from './battleRuntime';
import type {BattleCheckResolver,BattleRuntime} from './battleRuntimeTypes';
import {defaultMilestoneConfiguration,type MilestoneConfiguration} from './milestoneDefinitions';
import {defaultSpatialConfig} from './spatialGeometry';

const resolverCalls:{count:number}={count:0};
const resolver:BattleCheckResolver=async request=>{
 resolverCalls.count+=1;
 const rolls=request.manualRolls??[6];
 return {schema:'nexus.check_run',version:1,engine:{name:'extended-acceptance',version:'1',source_hash:'manual'},seed:request.seed,initial_state:{score:6,successes:1},commands:[],events:[],final_state:{score:6,successes:1},result:{rolls,kept:rolls,score:6,success:true,margin:2,audit:{}},board_hash:'board',board_counts:{structures:0,elements:0,markers:0}};
};

function fixture(adjust?:(setup:ReturnType<typeof battleExample>,rules:ReturnType<typeof defaultBattleRules>,configuration:MilestoneConfiguration)=>void):BattleRuntime{
 const setup=battleExample(),rules=defaultBattleRules(setup);
 rules.healthStatId='health'; rules.armorStatId='armor'; rules.actionsPerUnit=4;
 const configuration=defaultMilestoneConfiguration(setup,rules.attack,rules.hacking);
 adjust?.(setup,rules,configuration);
 rules.milestone=configuration;
 return startBattle(setup,rules,17);
}

function pair(runtime:BattleRuntime){
 const actor=runtime.setup.units.find(unit=>unit.teamId===runtime.teamOrder[runtime.turnIndex])!;
 const target=runtime.setup.units.find(unit=>unit.teamId!==actor.teamId)!;
 return {actor,target};
}

function saved(runtime:BattleRuntime):BattleRuntime{
 return validateBattleRuntime(JSON.parse(JSON.stringify(runtime)));
}

function teamPool(runtime:BattleRuntime,teamId:string){
 return Object.values(runtime.milestone!.resources.pools).find(pool=>pool.scope==='team'&&pool.ownerId===teamId)!;
}

describe('Extended Batches 11-18 battle integration',()=>{
 it('pauses a before-resolution authored action, saves, passes, resumes, and pays its cost once',async()=>{
  let runtime=fixture();
  const {actor,target}=pair(runtime),apBefore=runtime.actions[actor.id],pool=teamPool(runtime,actor.teamId),poolBefore=pool.balance;
  runtime=await executeBattleAction(runtime,{type:'authored',actorId:actor.id,actionId:'suppressive-fire',targetId:target.id,manualRolls:[6]},resolver);
  expect(runtime.actions[actor.id]).toBe(apBefore);
  expect(runtime.milestone?.pendingAction?.actionId).toBe('suppressive-fire');
  expect(pool.balance).toBe(poolBefore);
  runtime=saved(runtime);
  expect(runtime.milestone?.pendingInterrupt).toBeTruthy();
  while(runtime.milestone?.pendingInterrupt){
   const responder=runtime.milestone.pendingInterrupt.responders[runtime.milestone.pendingInterrupt.index];
   runtime=await executeBattleAction(runtime,{type:'interruptChoice',actorId:responder,choice:'pass'},resolver);
  }
  expect(runtime.milestone?.pendingAction).toBeNull();
  expect(runtime.actions[actor.id]).toBe(apBefore-2);
  expect(teamPool(runtime,actor.teamId).balance).toBe(poolBefore-1);
  expect(runtime.events.at(-1)?.details.join(' ')).toMatch(/revalidated and resumed/);
  expect(saved(runtime)).toEqual(runtime);
 });

 it('enforces a status action restriction and preserves it through a save',async()=>{
  let runtime=fixture((_setup,_rules,configuration)=>{
   configuration.interrupts=[];
   const support=configuration.system.actions.find(action=>action.id==='support')!;
   support.effects=[{effectRef:{collection:'status',id:'stun',version:1},when:'always',target:'target'}];
  });
  const {actor}=pair(runtime);
  runtime=await executeBattleAction(runtime,{type:'authored',actorId:actor.id,actionId:'support',targetId:actor.id},resolver);
  expect(runtime.milestone?.statuses.statuses.some(status=>status.affectedUnitId===actor.id&&status.definitionRef.id==='stun')).toBe(true);
  const restored=saved(runtime);
  await expect(executeBattleAction(restored,{type:'authored',actorId:actor.id,actionId:'support',targetId:actor.id},resolver)).rejects.toThrow(/Stunned units cannot take actions/);
  expect(saved(restored)).toEqual(restored);
 });

 it('applies an action-cost modifier, ticks the status at the boundary, and round-trips the saved state',async()=>{
  let runtime=fixture((_setup,_rules,configuration)=>{
   configuration.interrupts=[];
   const suppression=configuration.system.statuses.find(status=>status.id==='suppression')!;
   suppression.duration={count:1,boundary:'end-team-turn'};
   const support=configuration.system.actions.find(action=>action.id==='support')!;
   support.effects=[{effectRef:{collection:'status',id:'suppression',version:1},when:'always',target:'target'}];
  });
  const {actor}=pair(runtime);
  runtime=await executeBattleAction(runtime,{type:'authored',actorId:actor.id,actionId:'support',targetId:actor.id},resolver);
  const apBeforeMove=runtime.actions[actor.id];
  runtime=await executeBattleAction(runtime,{type:'move',actorId:actor.id,destination:{x:actor.position!.x+1,y:actor.position!.y,z:actor.position!.z}},resolver);
  expect(runtime.actions[actor.id]).toBe(apBeforeMove-2);
  const restored=saved(runtime);
  expect(restored.milestone?.statuses.statuses.some(status=>status.affectedUnitId===actor.id&&status.definitionRef.id==='suppression')).toBe(true);
  runtime=await executeBattleAction(restored,{type:'endTurn'},resolver);
  expect(runtime.milestone?.statuses.statuses.some(status=>status.affectedUnitId===actor.id&&status.definitionRef.id==='suppression')).toBe(false);
  expect(saved(runtime)).toEqual(runtime);
 });

 it('applies sequence injury damage to the selected target once and rejects duplicate resolution',async()=>{
  let runtime=fixture((_setup,rules)=>{rules.armorStatId=null;});
  const {actor,target}=pair(runtime);
  runtime=await executeBattleAction(runtime,{type:'sequenceStart',actorId:actor.id,sequenceId:'attack-defense-injury',targetId:target.id},resolver);
  runtime=await executeBattleAction(runtime,{type:'sequenceDice',actorId:actor.id,rolls:[6]},resolver);
  runtime=await executeBattleAction(runtime,{type:'sequenceResolve',actorId:actor.id,outcome:'critical',score:6,margin:2},resolver);
  expect(runtime.milestone?.sequence?.currentStepId).toBe('injury');
  runtime=await executeBattleAction(runtime,{type:'sequenceDice',actorId:actor.id,rolls:[5]},resolver);
  runtime=await executeBattleAction(runtime,{type:'sequenceResolve',actorId:actor.id,outcome:'success',score:5,margin:1,damage:2},resolver);
  expect(runtime.milestone?.sequence?.status).toBe('complete');
  expect(runtime.milestone?.injuries[target.id].health).toBe(1);
  expect(runtime.setup.units.find(unit=>unit.id===target.id)?.stats.health).toBe(1);
  await expect(executeBattleAction(runtime,{type:'sequenceResolve',actorId:actor.id,outcome:'success',score:5,margin:1,damage:2},resolver)).rejects.toThrow(/sequence/i);
  expect(runtime.milestone?.injuries[target.id].health).toBe(1);
  expect(saved(runtime)).toEqual(runtime);
 });

 it('handles grant, drain, transfer, rest recovery, and stable effect ids idempotently',async()=>{
  let runtime=fixture((_setup,_rules,configuration)=>{configuration.interrupts=[];});
  const {actor}=pair(runtime),sourceId=`command:${actor.teamId}`,destinationTeam=runtime.teamOrder.find(team=>team!==actor.teamId)!;
  const destinationId=`command:${destinationTeam}`;
  const grant={type:'resourceEffect' as const,actorId:actor.id,effect:{id:'grant-once',type:'grant' as const,target:{kind:'shared' as const,poolId:sourceId},amount:2,bound:'clamp' as const}};
  const grantInput=saved(runtime);
  runtime=await executeBattleAction(grantInput,grant,resolver);
  const grantReplay=await executeBattleAction(grantInput,grant,resolver);
  expect(teamPool(runtime,actor.teamId).balance).toBe(5);
  expect(teamPool(grantReplay,actor.teamId).balance).toBe(5);
  const drain={type:'resourceEffect' as const,actorId:actor.id,effect:{id:'drain-once',type:'drain' as const,target:{kind:'shared' as const,poolId:sourceId},amount:4,bound:'clamp' as const}};
  runtime=await executeBattleAction(runtime,drain,resolver);
  expect(teamPool(runtime,actor.teamId).balance).toBe(1);
  const transfer={type:'resourceEffect' as const,actorId:actor.id,effect:{id:'transfer-once',type:'transfer' as const,source:{kind:'shared' as const,poolId:sourceId},target:{kind:'shared' as const,poolId:destinationId},amount:1,bound:'reject' as const,allowCrossOwner:true}};
  const transferred=await executeBattleAction(runtime,transfer,resolver);
  const replay=await executeBattleAction(runtime,transfer,resolver);
  expect(teamPool(transferred,actor.teamId).balance).toBe(0);
  expect(teamPool(transferred,destinationTeam).balance).toBeGreaterThan(teamPool(runtime,destinationTeam).balance);
  expect(replay.milestone?.resources.pools[sourceId].balance).toBe(transferred.milestone?.resources.pools[sourceId].balance);
  let recoveryRuntime=fixture((_setup,_rules,configuration)=>{configuration.interrupts=[];});
  const recoveryActor=pair(recoveryRuntime).actor,recoveryPool=teamPool(recoveryRuntime,recoveryActor.teamId);
  recoveryRuntime=await executeBattleAction(recoveryRuntime,{type:'resourceEffect',actorId:recoveryActor.id,effect:{id:'empty-for-rest',type:'drain',target:{kind:'shared',poolId:recoveryPool.id},amount:99,bound:'clamp'}},resolver);
  const restInput=saved(recoveryRuntime);
  const recovered=await executeBattleAction(restInput,{type:'recover',actorId:recoveryActor.id},resolver);
  const recoveredReplay=await executeBattleAction(restInput,{type:'recover',actorId:recoveryActor.id},resolver);
  expect(recovered.milestone?.resources.pools[recoveryPool.id].balance).toBe(2);
  expect(recoveredReplay.milestone?.resources.pools[recoveryPool.id].balance).toBe(2);
  expect(saved(recovered)).toEqual(recovered);
 });

 it('uses one shared area check, applies falloff once per target, and pays once across continuation',async()=>{
  resolverCalls.count=0;
  let runtime=fixture((_setup,_rules,configuration)=>{
   configuration.interrupts=[];
   configuration.areas['suppressive-fire'].checks='shared';
  });
  const {actor,target}=pair(runtime),second=runtime.setup.units.find(unit=>unit.teamId===target.teamId&&unit.id!==target.id)!;
  const apBefore=runtime.actions[actor.id],poolBefore=teamPool(runtime,actor.teamId).balance;
  runtime=await executeBattleAction(runtime,{type:'authored',actorId:actor.id,actionId:'suppressive-fire',targetId:target.id,manualRolls:[6]},resolver);
  expect(runtime.milestone?.pendingArea?.targetIds).toEqual([target.id,second.id]);
  expect(runtime.actions[actor.id]).toBe(apBefore-2);
  expect(teamPool(runtime,actor.teamId).balance).toBe(poolBefore-1);
  const firstHealth=runtime.setup.units.find(unit=>unit.id===target.id)!.stats.health;
  runtime=await executeBattleAction(saved(runtime),{type:'continueArea',actorId:actor.id,manualRolls:[6]},resolver);
  expect(runtime.milestone?.pendingArea).toBeNull();
  expect(resolverCalls.count).toBe(1);
  expect(runtime.actions[actor.id]).toBe(apBefore-2);
  expect(teamPool(runtime,actor.teamId).balance).toBe(poolBefore-1);
  expect(firstHealth).toBe(2);
  expect(runtime.setup.units.find(unit=>unit.id===second.id)!.stats.health).toBe(2.5);
  expect(saved(runtime)).toEqual(runtime);
 });

 it('accepts legal forced movement and rejects blocked, off-board, and falling cases correctly',async()=>{
  let runtime=fixture();
  let {actor,target}=pair(runtime);
  const legalStart={...target.position!};
  runtime=await executeBattleAction(runtime,{type:'forcedMove',actorId:actor.id,targetId:target.id,ruleId:'push'},resolver);
  expect(runtime.setup.units.find(unit=>unit.id===target.id)?.position).toEqual({x:legalStart.x+Math.sign(legalStart.x-actor.position!.x)*2,y:legalStart.y,z:legalStart.z});
  expect(runtime.actions[actor.id]).toBe(3);

  runtime=fixture(setup=>{
   setup.board.structures=[]; setup.board.elements=[];
   const obstacle=makeStructure(setup.board,'obstacle',{x:11,y:12,w:2,d:2});
   setup.board.structures.push(obstacle); setup.spatial=defaultSpatialConfig(setup.board);
   const cyan=setup.units.filter(unit=>unit.teamId==='cyan'),amber=setup.units.filter(unit=>unit.teamId==='amber');
   amber[0].position={x:5,y:13,z:0}; amber[1].position={x:5,y:16,z:0}; cyan[0].position={x:10,y:13,z:0}; cyan[1].position={x:10,y:16,z:0};
  });
  ({actor,target}=pair(runtime));
  await expect(executeBattleAction(runtime,{type:'forcedMove',actorId:actor.id,targetId:target.id,ruleId:'push'},resolver)).rejects.toThrow(/blocked|overlap|destination|edge/i);

  runtime=fixture((_setup,_rules,configuration)=>{configuration.forcedMovement[0].distance=10;configuration.forcedMovement[0].offBoard='stop';});
  ({actor,target}=pair(runtime));
  await expect(executeBattleAction(runtime,{type:'forcedMove',actorId:actor.id,targetId:target.id,ruleId:'push'},resolver)).rejects.toThrow(/board edge|outside/i);

  runtime=fixture((setup,_rules,configuration)=>{
   const platform=makeStructure(setup.board,'platform',{x:8,y:4,w:4,d:3});
   setup.board.structures.push(platform); setup.spatial=defaultSpatialConfig(setup.board);
   const cyan=setup.units.filter(unit=>unit.teamId==='cyan'),amber=setup.units.filter(unit=>unit.teamId==='amber');
   amber[0].position={x:5,y:5,z:0}; amber[1].position={x:5,y:9,z:0}; cyan[0].position={x:9,y:5,z:1}; cyan[1].position={x:9,y:9,z:0};
   configuration.forcedMovement[0].distance=4; configuration.forcedMovement[0].collision='fall';
  });
  ({actor,target}=pair(runtime));
  const fallHealth=runtime.setup.units.find(unit=>unit.id===target.id)!.stats.health;
  runtime=await executeBattleAction(runtime,{type:'forcedMove',actorId:actor.id,targetId:target.id,ruleId:'push'},resolver);
  expect(runtime.setup.units.find(unit=>unit.id===target.id)?.position).toEqual({x:13,y:5,z:0});
  expect(runtime.setup.units.find(unit=>unit.id===target.id)?.stats.health).toBe(fallHealth-1);
  expect(runtime.events.at(-1)?.details.join(' ')).toMatch(/falling/);
  expect(saved(runtime)).toEqual(runtime);
 });

 it('routes built-in templates through status restrictions',async()=>{
  let runtime=fixture((_setup,_rules,configuration)=>{
   configuration.interrupts=[];
   const support=configuration.system.actions.find(action=>action.id==='support')!;
   support.effects=[{effectRef:{collection:'status',id:'stun',version:1},when:'always',target:'target'}];
  });
  const {actor}=pair(runtime);
  runtime=await executeBattleAction(runtime,{type:'authored',actorId:actor.id,actionId:'support',targetId:actor.id},resolver);
  await expect(executeBattleAction(runtime,{type:'move',actorId:actor.id,destination:{x:actor.position!.x+1,y:actor.position!.y,z:actor.position!.z}},resolver)).rejects.toThrow(/Stunned units cannot take actions/);
  expect(saved(runtime)).toEqual(runtime);
 });

 it('consumes reaction weapon ammunition, resumes a saved path, and uses the authored movement check',async()=>{
  resolverCalls.count=0;
  let runtime=fixture((_setup,_rules,configuration)=>{
   configuration.interrupts=configuration.interrupts.filter(rule=>rule.point==='movement-path');
   configuration.movement.find(rule=>rule.id==='jump')!.checkRef={collection:'mechanic',id:'hacking',version:1};
  });
  const {actor}=pair(runtime),destination={x:actor.position!.x+1,y:actor.position!.y,z:actor.position!.z};
  runtime=await executeBattleAction(runtime,{type:'advancedMove',actorId:actor.id,ruleId:'jump',destination,manualRolls:[6]},resolver);
  expect(runtime.milestone?.pendingMove?.manualRolls).toEqual([6]);
  const responder=runtime.milestone!.pendingInterrupt!.responders[0],rifle=Object.values(runtime.milestone!.equipment.instances).find(item=>item.ownerUnitId===responder&&item.templateSnapshot.id==='service-rifle')!;
  const ammunitionBefore=rifle.magazine;
  runtime=await executeBattleAction(saved(runtime),{type:'interruptChoice',actorId:responder,choice:'react',manualRolls:[1]},resolver);
  expect(runtime.milestone!.equipment.instances[rifle.id].magazine).toBe((ammunitionBefore??1)-1);
  while(runtime.milestone?.pendingInterrupt){const next=runtime.milestone.pendingInterrupt.responders[runtime.milestone.pendingInterrupt.index];runtime=await executeBattleAction(runtime,{type:'interruptChoice',actorId:next,choice:'pass'},resolver);}
  expect(runtime.setup.units.find(unit=>unit.id===actor.id)?.position).toEqual(destination);
  expect(resolverCalls.count).toBe(2);
  expect(runtime.events.at(-1)?.details.join(' ')).toMatch(/saved manual dice were used once/);
  expect(saved(runtime)).toEqual(runtime);
 });
});
