import {test,expect} from 'vitest';
import {referenceBattle} from './referenceBattles';
import {executeBattleAction,validateBattleRuntime} from './battleRuntime';
import {activationCandidates} from './battleActivations';
import {createPhase2Bundle,parsePhase2Bundle,REFERENCE_SYSTEMS,REMOVED_REFERENCE_BATTLE_MESSAGE,removedReferencePointer} from './phase2Completion';
import {referenceMechanics} from './mechanics';
import type {BattleAction,BattleCheckResolver,BattleRuntime} from './battleRuntimeTypes';
const resolver:BattleCheckResolver=async r=>({schema:'nexus.check_run',version:1,engine:{name:'reference',version:'1',source_hash:'test'},seed:r.seed,initial_state:{score:0,successes:0},commands:[],events:[],final_state:{score:0,successes:0},result:{rolls:r.manualRolls??[6],kept:r.manualRolls??[6],score:6,success:true,margin:1,audit:{}},board_hash:'board',board_counts:{structures:0,elements:0,markers:0}});
const saved=(r:BattleRuntime)=>parsePhase2Bundle(JSON.stringify(createPhase2Bundle(r.setup,r.phase2!.configuration,r))).runtime!;
for(const kind of ['summed-roll-over','success-pool'] as const)test(`complete ${kind} with reserves, terrain, movement interruptions and objective victory`,async()=>{
 let r=referenceBattle(kind);const actor=r.setup.units[0].id;
 const act=async(action:BattleAction)=>{r=await executeBattleAction(r,action,resolver);r=saved(r);};
 const nextActivation=async()=>{if(r.rules.turnMode==='team')return;const candidates=activationCandidates(r);await act({type:'activate',actorId:candidates[0]});};
 for(let i=0;i<8&&r.teamOrder[r.turnIndex]!=='cyan';i++){await nextActivation();await act({type:'endTurn'});}
 await act({type:'reserveDeploy',unitId:r.setup.units[1].id,zoneId:'entry',position:{x:2,y:2,z:0}});
 if(r.rules.turnMode!=='team')await act({type:'activate',actorId:actor});
 await act({type:'hack',actorId:actor,terrainId:'demo-terminal',manualRolls:kind==='summed-roll-over'?[6,6]:[6,6,6,6,6]});expect(r.setup.spatial!.states['demo-door'].open).toBe(true);
 await act({type:'move',actorId:actor,destination:{x:6,y:7,z:0}});
 await act({type:'advancedMove',actorId:actor,ruleId:'jump',destination:{x:9,y:7,z:0},manualRolls:kind==='summed-roll-over'?[6,6]:[6,6,6,6,6]});
 for(let i=0;i<20&&r.milestone!.pendingInterrupt;i++){const window=r.milestone!.pendingInterrupt;await act({type:'interruptChoice',actorId:window.responders[window.index],choice:'pass'});}
 expect(r.setup.units[0].position).toEqual({x:9,y:7,z:0});expect(r.setup.units[0].stats.health).toBe(2);
 if(kind!=='summed-roll-over'){
  await act({type:'objectiveInteract',actorId:actor,objectiveId:'demo-objective',operation:'pickup'});
  if(r.phase2!.pendingObjective)await act({type:'objectiveInteract',actorId:actor,objectiveId:'demo-objective',operation:'pickup',manualRolls:[6,6,6,6,6]});
  await act({type:'move',actorId:actor,destination:{x:9,y:4,z:0}});
  await act({type:'move',actorId:actor,destination:{x:3,y:4,z:0}});
  await act({type:'move',actorId:actor,destination:{x:3,y:7,z:0}});
  await act({type:'objectiveInteract',actorId:actor,objectiveId:'demo-objective',operation:'deliver',manualRolls:kind==='success-pool'?[6,6,6,6,6]:undefined});
 }else{
  await act({type:'objectiveInteract',actorId:actor,objectiveId:'demo-objective',operation:'hold'});
  for(let i=0;i<8&&r.status==='playing';i++){if(r.rules.turnMode!=='team'&&!r.activation?.unitIds.length)await nextActivation();await act({type:'endTurn'});}
 }
 expect(r.status).toBe('finished');expect(r.winner).toBe('cyan');expect(r.phase2!.reserves[r.setup.units[1].id].arrived).toBe(true);expect(validateBattleRuntime(r)).toEqual(r);
});

test('reference battles list is summed roll-over and success pool',()=>{
 expect(Object.keys(REFERENCE_SYSTEMS)).toEqual(['summed-roll-over','success-pool']);
 expect(Object.values(REFERENCE_SYSTEMS).map(system=>system.name)).toEqual(['Summed roll-over','Success pool']);
 expect(referenceMechanics().map(mechanic=>mechanic.name)).toEqual(['Summed roll-over','Success-counting pool','Opposed check','Roll-under check']);
});

test('asking for the removed opposed roll-under demo fails clearly',()=>{
 expect(()=>referenceBattle('opposed-roll-under' as never)).toThrow(REMOVED_REFERENCE_BATTLE_MESSAGE);
 expect(()=>validateBattleRuntime({kind:'opposed-roll-under'})).toThrow(REMOVED_REFERENCE_BATTLE_MESSAGE);
 expect(()=>parsePhase2Bundle(JSON.stringify({schema:'nexus.phase2_bundle',name:'Opposed roll-under'}))).toThrow(REMOVED_REFERENCE_BATTLE_MESSAGE);
 expect(removedReferencePointer({referenceKind:'reference-opposed-roll-under'})).toBe(true);
});

test('a full snapshot from the removed demo still loads',()=>{
 const runtime=referenceBattle('success-pool');
 runtime.setup.board.name='Opposed roll-under';
 runtime.phase2!.configuration.name='Opposed roll-under';
 runtime.rules.phase2!.name='Opposed roll-under';
 runtime.milestone!.configuration.name='Opposed roll-under';
 runtime.rules.milestone!.name='Opposed roll-under';
 runtime.rules.attack=structuredClone(referenceMechanics()[2]);
 expect(removedReferencePointer(runtime)).toBe(false);
 expect(validateBattleRuntime(JSON.parse(JSON.stringify(runtime))).setup.board.name).toBe('Opposed roll-under');
 const bundle=createPhase2Bundle(runtime.setup,runtime.phase2!.configuration,runtime,runtime.milestone!.configuration,runtime.rules);
 expect(removedReferencePointer(bundle)).toBe(false);
 expect(parsePhase2Bundle(JSON.stringify(bundle)).setup.board.name).toBe('Opposed roll-under');
});
