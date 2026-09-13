import {describe,expect,it,vi} from 'vitest';
import {battleExample} from './battleExample';
import {defaultBattleRules,executeBattleAction,startBattle,validateBattleRuntime} from './battleRuntime';
import type {BattleCheckResolver,BattleRuntime} from './battleRuntimeTypes';
import {defaultPhase2Configuration,type EnvironmentModifier,type HazardDefinition,type TerrainLink} from './phase2Completion';
import {defaultMilestoneConfiguration} from './milestoneDefinitions';
import {advanceTerrainBoundary,afterScenarioAction,executeTerrainLinks} from './scenarioTerrain';
import {scenarioPathEffects} from './scenarioSpatial';
import {previewMovement,positionErrors} from './movement';
import {previewAdvancedMovement} from './advancedMovement';
import {queryVisibility} from './visibility';
import {makeStructure} from '../domain/model';

const resolver=vi.fn<BattleCheckResolver>(async request=>({schema:'nexus.check_run',version:1,engine:{name:'scenario-test',version:'1',source_hash:'manual'},seed:request.seed,initial_state:{score:0,successes:0},commands:[],events:[],final_state:{score:0,successes:0},result:{rolls:request.manualRolls??[8],kept:request.manualRolls??[8],score:8+request.mechanic.modifier,success:true,margin:1,audit:{}},board_hash:'board',board_counts:{structures:0,elements:0,markers:0}}));
const restore=(runtime:BattleRuntime)=>validateBattleRuntime(JSON.parse(JSON.stringify(runtime)));
const weather=(patch:Partial<EnvironmentModifier>={}):EnvironmentModifier=>({id:'weather',name:'Storm',tags:['weather'],boundary:'round-start',duration:1,movementCostAdd:1,sightRangeMultiplier:0.5,checkModifier:-2,enabled:true,...patch});
const hazard=(patch:Partial<HazardDefinition>={}):HazardDefinition=>({id:'fire',name:'Fire',markerId:'hazard-zone',damage:1,movementCost:2,priority:1,stacking:'highest',trigger:'enter',...patch});
function fixture(milestone=false){
  const setup=battleExample(),rules=defaultBattleRules(setup);rules.actionsPerUnit=8;rules.moveAllowance=20;rules.objectivePoints=100;
  setup.board.markers.push({id:'hazard-zone',name:'Hazard zone',type:'poi',x:6,y:6,w:1,d:2,color:'#ff0000',notes:''});
  rules.phase2=defaultPhase2Configuration(setup);rules.phase2.victory.threshold=100;
  if(milestone)rules.milestone=defaultMilestoneConfiguration(setup,rules.attack,rules.hacking);
  return {setup,rules,config:rules.phase2,actor:setup.units[0],target:setup.units[2]};
}
const end=(runtime:BattleRuntime)=>executeBattleAction(runtime,{type:'endTurn'},resolver);
const move=(runtime:BattleRuntime,x:number,y=7)=>executeBattleAction(runtime,{type:'move',actorId:runtime.setup.units[0].id,destination:{x,y,z:0}},resolver);
const hack=(runtime:BattleRuntime)=>executeBattleAction(runtime,{type:'hack',actorId:runtime.setup.units[0].id,terrainId:'demo-terminal',manualRolls:[8]},resolver);

describe('environment execution and persistence',()=>{
  it.each(['battle-start','round-start'] as const)('applies %s modifiers for one round then expires without changing base stats',async boundary=>{
    const {setup,rules,config,actor,target}=fixture();config.environment=[weather({boundary})];const source=structuredClone(setup);
    let runtime=startBattle(setup,rules,42);
    expect(runtime.phase2!.environment.weather).toMatchObject({enabled:true,remaining:1,started:true});
    const preview=previewMovement(runtime.setup,runtime.setup.spatial!,actor.id,{x:9,y:7,z:0});expect(preview.cost).toBeCloseTo(8);
    expect(queryVisibility(runtime.setup,runtime.setup.spatial!,actor.id,target.id,{range:8,origin:'base',target:'silhouette'}).inRange).toBe(false);
    resolver.mockClear();runtime=await hack(runtime);expect(resolver.mock.calls[0][0].mechanic.modifier).toBe(rules.hacking.modifier-2);
    expect(runtime.rules.hacking).toEqual(rules.hacking);
    runtime=await end(await end(restore(runtime)));expect(runtime.round).toBe(2);
    expect(runtime.phase2!.environment.weather.enabled).toBe(false);
    expect(previewMovement(runtime.setup,runtime.setup.spatial!,actor.id,{x:9,y:7,z:0}).cost).toBeCloseTo(4);
    expect(queryVisibility(runtime.setup,runtime.setup.spatial!,actor.id,target.id,{range:8,origin:'base',target:'silhouette'}).inRange).toBe(true);
    expect(setup).toEqual(source);
    expect(restore(runtime)).toEqual(runtime);
  });
  it('ticks team-turn intervals once and leaves zero-duration and disabled effects inactive',async()=>{
    const {setup,rules,config}=fixture();config.environment=[weather({boundary:'team-turn-start'}),weather({id:'zero',duration:0}),weather({id:'disabled',enabled:false})];
    let runtime=startBattle(setup,rules,42);expect(runtime.phase2!.environment.weather.enabled).toBe(true);
    expect(runtime.phase2!.environment.zero.enabled).toBe(false);expect(runtime.phase2!.environment.disabled.enabled).toBe(false);
    const once=restore(runtime);expect(advanceTerrainBoundary(once,'team-turn-start','round:1:team:cyan')).toEqual(once);
    runtime=await end(runtime);expect(runtime.phase2!.environment.weather.enabled).toBe(false);
  });
  it('rejects moves and advanced movement that exceed the adjusted budget without spending AP',async()=>{
    const {setup,rules,config,actor}=fixture(true);config.environment=[weather({movementCostAdd:10})];
    rules.moveAllowance=2;const runtime=startBattle(setup,rules,42),before=structuredClone(runtime);
    await expect(move(runtime,6)).rejects.toThrow(/budget/);
    const rule=runtime.milestone!.configuration.movement.find(rule=>rule.id==='jump')!;
    expect(previewAdvancedMovement(runtime.setup,runtime.setup.spatial!,actor.id,{x:9,y:7,z:0},rule).legal).toBe(false);
    await expect(executeBattleAction(runtime,{type:'advancedMove',actorId:actor.id,ruleId:'jump',destination:{x:9,y:7,z:0}},resolver)).rejects.toThrow(/budget/);
    expect(runtime).toEqual(before);
  });
  it('enforces reduced legacy attack range before rolling or spending',async()=>{
    const {setup,rules,config,actor,target}=fixture();rules.rangedRange=8;config.environment=[weather()];
    const runtime=startBattle(setup,rules,42);resolver.mockClear();
    await expect(executeBattleAction(runtime,{type:'attack',actorId:actor.id,targetId:target.id,mode:'ranged',manualRolls:[8]},resolver)).rejects.toThrow(/range/);
    expect(resolver).not.toHaveBeenCalled();expect(runtime.actions[actor.id]).toBe(8);
  });
  it('rejects forged derived spatial modifiers on import',()=>{
    const {setup,rules,config}=fixture();config.environment=[weather()];const runtime=startBattle(setup,rules,42);
    runtime.setup.spatial!.scenario!.movementCostAdd=0;expect(()=>restore(runtime)).toThrow(/do not match/);
  });
});

describe('hazard paths, overlap and boundaries',()=>{
  it('charges path costs and applies crossing damage/status once, even when ending outside a thin zone',async()=>{
    const {setup,rules,config,actor}=fixture(true);config.hazards=[hazard({statusId:'suppression'})];
    const initial=startBattle(setup,rules,42),before=structuredClone(initial);
    expect(previewMovement(initial.setup,initial.setup.spatial!,actor.id,{x:9,y:7,z:0}).cost).toBeCloseTo(6);
    const moved=await move(initial,9);expect(moved.setup.units[0].stats.health).toBe(2);
    expect(moved.milestone!.injuries[actor.id].health).toBe(2);
    expect(moved.milestone!.statuses.statuses.some(status=>status.definitionRef.id==='suppression'&&status.affectedUnitId===actor.id)).toBe(true);
    const saved=restore(moved);afterScenarioAction(before,saved,{type:'move',actorId:actor.id,destination:{x:9,y:7,z:0}});expect(saved).toEqual(moved);
    expect(initial).toEqual(before);
  });
  it('does not retrigger while remaining inside, but triggers again after leaving and returning',async()=>{
    const {setup,rules,config}=fixture();config.hazards=[hazard({damage:0})];setup.board.markers.find(marker=>marker.id==='hazard-zone')!.w=3;
    let runtime=await move(startBattle(setup,rules,42),7);
    const count=()=>runtime.phase2!.events.filter(event=>event.type==='hazard').length;
    expect(count()).toBe(1);runtime=await move(runtime,8);expect(count()).toBe(1);
    runtime=await move(runtime,10);expect(count()).toBe(1);runtime=await move(runtime,8);expect(count()).toBe(2);
  });
  it('combines one highest-priority hazard with all additive hazards, independently for each trigger',async()=>{
    const {setup,rules,config}=fixture();setup.units[0].stats.health=15;
    config.hazards=[hazard({id:'low',damage:8,priority:0}),hazard({id:'high',damage:2,priority:3}),hazard({id:'add',damage:1,stacking:'additive',priority:2}),hazard({id:'end',damage:4,priority:100,trigger:'end-activation'})];
    let runtime=await move(startBattle(setup,rules,42),6.5);expect(runtime.setup.units[0].stats.health).toBe(12);
    runtime=await end(runtime);expect(runtime.setup.units[0].stats.health).toBe(8);
  });
  it('applies round-start damage at round 1 and once after each full round',async()=>{
    const {setup,rules,config}=fixture();setup.units[0].position={x:6.5,y:7,z:0};config.hazards=[hazard({trigger:'round-start'})];
    let runtime=startBattle(setup,rules,42);expect(runtime.setup.units[0].stats.health).toBe(2);
    expect(advanceTerrainBoundary(restore(runtime),'round-start','round:1')).toEqual(runtime);
    runtime=await end(await end(runtime));expect(runtime.setup.units[0].stats.health).toBe(1);
  });
  it('uses grid search costs to find a legal route around an expensive hazard',async()=>{
    const {setup,rules,config,actor}=fixture();setup.spatial!.mode='grid';config.hazards=[hazard({movementCost:100})];rules.moveAllowance=9;
    const runtime=startBattle(setup,rules,42),preview=previewMovement(runtime.setup,{...runtime.setup.spatial!,budget:9},actor.id,{x:9,y:7,z:0});
    expect(preview.legal).toBe(true);expect(scenarioPathEffects(setup.board,runtime.setup.spatial!,preview.path).entered).not.toContain('fire');
    const moved=await move(runtime,9);expect(moved.setup.units[0].stats.health).toBe(3);
  });
  it('applies hazards only when interrupted advanced movement actually resumes',async()=>{
    const {setup,rules,config,actor}=fixture(true);config.hazards=[hazard()];
    const initial=startBattle(setup,rules,42);
    let runtime=await executeBattleAction(initial,{type:'advancedMove',actorId:actor.id,ruleId:'jump',destination:{x:8,y:7,z:0},manualRolls:[8]},resolver);
    expect(runtime.milestone!.pendingMove).toBeTruthy();expect(runtime.setup.units[0].stats.health).toBe(3);
    runtime=restore(runtime);
    while(runtime.milestone!.pendingInterrupt){const window=runtime.milestone!.pendingInterrupt;runtime=await executeBattleAction(runtime,{type:'interruptChoice',actorId:window.responders[window.index],choice:'pass'},resolver);}
    expect(runtime.setup.units[0].position).toEqual({x:8,y:7,z:0});expect(runtime.setup.units[0].stats.health).toBe(2);
    expect(runtime.phase2!.events.filter(event=>event.type==='hazard')).toHaveLength(1);
  });
  it('applies forced-movement crossings to the target without charging voluntary movement costs',async()=>{
    const {setup,rules,config,actor,target}=fixture(true);target.position={x:7,y:7,z:0};setup.board.markers.find(marker=>marker.id==='hazard-zone')!.x=8;
    config.hazards=[hazard()];config.environment=[weather({movementCostAdd:10})];
    const runtime=await executeBattleAction(startBattle(setup,rules,42),{type:'forcedMove',actorId:actor.id,targetId:target.id,ruleId:'push'},resolver);
    expect(runtime.setup.units[2].position).toEqual({x:9,y:7,z:0});expect(runtime.setup.units[2].stats.health).toBe(2);expect(runtime.actions[actor.id]).toBe(7);
  });
  it('clears a reaction triggered by a unit eliminated in its movement hazard',async()=>{
    const {setup,rules,config,actor}=fixture();rules.reactions={afterMove:true,afterAttack:false,perUnitPerRound:1};config.hazards=[hazard({damage:3})];
    const runtime=await move(startBattle(setup,rules,42),9);
    expect(runtime.eliminated).toContain(actor.id);expect(runtime.reaction).toBeUndefined();expect(restore(runtime)).toEqual(runtime);
  });
  it('does not apply a ground hazard to an elevated crossing',()=>{
    const {setup,rules,config}=fixture();config.hazards=[hazard()];const runtime=startBattle(setup,rules,42);
    expect(scenarioPathEffects(setup.board,runtime.setup.spatial!,[{x:5,y:7,z:2},{x:9,y:7,z:2}])).toEqual({cost:0,entered:[]});
  });
  it('eliminates a model once when a hazard and dangerous terrain overlap',async()=>{
    const {setup,rules,config}=fixture();config.hazards=[hazard({damage:5})];setup.spatial!.profiles.poi.dangerous=true;
    const runtime=await move(startBattle(setup,rules,42),6.5);
    expect(runtime.setup.units[0].position).toBeNull();expect(runtime.eliminated.filter(id=>id===setup.units[0].id)).toHaveLength(1);expect(restore(runtime)).toEqual(runtime);
  });
});

describe('linked terrain execution',()=>{
  it('enforces actor tags, remaining uses and extra AP, with immutable source definitions',async()=>{
    const {setup,rules,config,actor}=fixture();for(const unit of setup.units)if(unit.profileSnapshot.id===actor.profileSnapshot.id)unit.profileSnapshot.tags=['engineer'];setup.content.profiles.find(profile=>profile.id===actor.profileSnapshot.id)!.tags=['engineer'];const link=config.terrainLinks[0];link.requiredTags=['engineer'];link.cost=2;link.uses=1;
    const source=structuredClone(config);let runtime=await hack(startBattle(setup,rules,42));
    expect(runtime.actions[actor.id]).toBe(5);expect(runtime.phase2!.linkUses![link.id]).toBe(1);expect(runtime.setup.spatial!.states['demo-door'].open).toBe(true);
    runtime=restore(runtime);executeTerrainLinks(runtime,'demo-terminal','hack',true,actor.id);expect(runtime.actions[actor.id]).toBe(5);expect(runtime.phase2!.linkUses![link.id]).toBe(1);
    expect(config).toEqual(source);
  });
  it.each(['tags','cost','uses','failed'] as const)('skips a link with unmet %s without charging its cost',async reason=>{
    const {setup,rules,config,actor}=fixture();const link=config.terrainLinks[0];link.cost=2;
    if(reason==='tags')link.requiredTags=['engineer'];if(reason==='cost')rules.actionsPerUnit=2;if(reason==='uses')link.uses=0;
    const fail:BattleCheckResolver=async request=>{const result=await resolver(request);return {...result,result:{...result.result,success:false}};};
    const runtime=await executeBattleAction(startBattle(setup,rules,42),{type:'hack',actorId:actor.id,terrainId:'demo-terminal'},reason==='failed'?fail:resolver);
    expect(runtime.setup.spatial!.states['demo-door']?.open).not.toBe(true);expect(runtime.actions[actor.id]).toBe(rules.actionsPerUnit-1);
    expect(runtime.phase2!.events.some(event=>event.details.some(detail=>detail.includes('skipped')))).toBe(true);
  });
  it('updates ownership, enabled state and hazard activation from an interaction',async()=>{
    const {setup,rules,config,actor}=fixture();config.hazards=[hazard()];config.terrainLinks=[{id:'control',name:'Control panel',sourceId:'demo-terminal',targetId:'demo-door',trigger:'interact',effects:[{type:'ownership',targetId:'demo-terminal',ownerId:'cyan'},{type:'enable',targetId:'demo-door',enabled:false},{type:'hazard',targetId:'fire',enabled:false}]}];
    const runtime=await executeBattleAction(startBattle(setup,rules,42),{type:'interact',actorId:actor.id,terrainId:'demo-terminal',operation:'use'},resolver);
    expect(runtime.setup.spatial!.states['demo-terminal'].ownerId).toBe('cyan');expect(runtime.setup.spatial!.states['demo-door'].enabled).toBe(false);
    expect(runtime.phase2!.hazardEnabled.fire).toBe(false);expect(runtime.setup.spatial!.scenario!.hazards).toHaveLength(0);expect(restore(runtime)).toEqual(runtime);
  });
  it.each(['legacy','authored'] as const)('rejects opposing ownership for %s interactions before spending',async mode=>{
    const {setup,rules,actor}=fixture(true);setup.spatial!.states['demo-terminal']={ownerId:'amber'};
    const definition=structuredClone(rules.milestone!.system.actions.find(action=>action.id==='suppressive-fire')!);definition.id='panel';definition.tags=['interact'];definition.effects=[];definition.eligibility={targets:['terrain']};rules.milestone!.system.actions.push(definition);
    const runtime=startBattle(setup,rules,42),original=structuredClone(runtime);
    await expect(executeBattleAction(runtime,mode==='legacy'?{type:'interact',actorId:actor.id,terrainId:'demo-terminal',operation:'use'}:{type:'authored',actorId:actor.id,actionId:'panel',terrainId:'demo-terminal'},resolver)).rejects.toThrow(/controlled by another team/);expect(runtime).toEqual(original);
  });
  it('runs support-loss links only on an actual loss and bounds cyclic propagation',async()=>{
    const {setup,rules,config}=fixture();config.terrainLinks=[{id:'start',name:'Break door',sourceId:'demo-terminal',targetId:'demo-door',trigger:'hack',effects:[{type:'durability',targetId:'demo-door',delta:-1}]},{id:'loss',name:'Disable panel',sourceId:'demo-door',targetId:'demo-terminal',trigger:'support-loss',effects:[{type:'enable',targetId:'demo-terminal',enabled:false}]},{id:'cycle',name:'Cycle',sourceId:'demo-terminal',targetId:'demo-door',trigger:'support-loss',effects:[{type:'enable',targetId:'demo-door',enabled:false}]}];
    const runtime=await hack(startBattle(setup,rules,42));expect(runtime.phase2!.linkUses).toEqual({start:1,loss:1,cycle:1});expect(runtime.setup.spatial!.states['demo-door'].destroyed).toBe(true);
    const simple=fixture();simple.config.terrainLinks.push(config.terrainLinks[1]);const opened=await hack(startBattle(simple.setup,simple.rules,42));expect(opened.phase2!.linkUses?.loss).toBeUndefined();
  });
  it('rejects a linked collapse under a model atomically',async()=>{
    const {setup,rules,config}=fixture();const platform=makeStructure(setup.board,'platform',{x:4,y:8,w:3,d:3});platform.height=2;setup.board.structures.push(platform);setup.units[1].position={x:5,y:9,z:2};
    config.terrainLinks[0].effects=[{type:'state',targetId:platform.id,patch:{destroyed:true}}];const runtime=startBattle(setup,rules,42),original=structuredClone(runtime);
    await expect(hack(runtime)).rejects.toThrow(/Move units clear/);expect(runtime).toEqual(original);expect(positionErrors(runtime.setup,runtime.setup.spatial!,setup.units[1].id,setup.units[1].position!)).toEqual([]);
  });
  it('executes round-start terrain links once per boundary',async()=>{
    const {setup,rules,config}=fixture();config.terrainLinks=[{id:'round',name:'Round door',sourceId:'demo-terminal',targetId:'demo-door',trigger:'round-start',uses:2,effects:[{type:'state',targetId:'demo-door',patch:{open:true}}]}];
    let runtime=startBattle(setup,rules,42);expect(runtime.phase2!.linkUses!.round).toBe(1);runtime=await end(await end(restore(runtime)));expect(runtime.phase2!.linkUses!.round).toBe(2);
  });
  it('runs a tagged authored terrain check after a saved interrupt, exactly once',async()=>{
    const {setup,rules,config,actor}=fixture(true);const definition=structuredClone(rules.milestone!.system.actions.find(action=>action.id==='suppressive-fire')!);
    definition.id='remote-hack';definition.name='Remote hack';definition.tags=['hack','attack'];definition.eligibility={targets:['terrain']};definition.effects=[];definition.checkRef={collection:'mechanic',id:'hacking',version:1};rules.milestone!.system.actions.push(definition);
    let runtime=startBattle(setup,rules,42);runtime=await executeBattleAction(runtime,{type:'authored',actorId:actor.id,actionId:definition.id,terrainId:'demo-terminal',manualRolls:[8]},resolver);
    expect(runtime.milestone!.pendingAction).toBeTruthy();expect(runtime.setup.spatial!.states['demo-door']?.open).not.toBe(true);
    runtime=restore(runtime);while(runtime.milestone!.pendingInterrupt){const window=runtime.milestone!.pendingInterrupt;runtime=await executeBattleAction(runtime,{type:'interruptChoice',actorId:window.responders[window.index],choice:'pass'},resolver);}
    expect(runtime.setup.spatial!.states['demo-door'].open).toBe(true);expect(runtime.phase2!.linkUses![config.terrainLinks[0].id]).toBe(1);
  });
});

describe('terrain package validation',()=>{
  it.each(['target','hazard-target','duplicate','patch','tags','boundary-cost','negative-weather','sight-product','unknown-status','too-many','too-many-effects'] as const)('rejects %s before replacing valid state',kind=>{
    const {setup,rules,config}=fixture();const link=config.terrainLinks[0];
    if(kind==='target')link.effects=[{type:'enable',targetId:'missing',enabled:true}];
    if(kind==='hazard-target')link.effects=[{type:'hazard',targetId:'missing',enabled:true}];
    if(kind==='duplicate')config.terrainLinks.push(structuredClone(link));
    if(kind==='patch')link.effects=[{type:'state',targetId:'demo-door',patch:{hazardEnabled:true}}];
    if(kind==='tags')link.requiredTags=[''];
    if(kind==='boundary-cost'){link.trigger='round-start';link.cost=1;}
    if(kind==='negative-weather')config.environment=[weather({movementCostAdd:-1})];
    if(kind==='sight-product')config.environment=[weather({sightRangeMultiplier:1e8})];
    if(kind==='unknown-status')config.hazards=[hazard({statusId:'missing'})];
    if(kind==='too-many-effects')link.effects=Array.from({length:65},()=>({type:'enable',targetId:'demo-door',enabled:true}));
    if(kind==='too-many')config.terrainLinks=Array.from({length:65},(_,index)=>({...link,id:String(index)} satisfies TerrainLink));
    const original=structuredClone(setup);expect(()=>startBattle(setup,rules,42)).toThrow();expect(setup).toEqual(original);
  });
});
