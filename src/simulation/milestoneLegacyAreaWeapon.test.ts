import {describe,expect,it} from 'vitest';
import {battleExample} from './battleExample';
import {defaultBattleRules,executeBattleAction,startBattle,validateBattleRuntime} from './battleRuntime';
import type {BattleCheckResolver} from './battleRuntimeTypes';

const resolver:BattleCheckResolver=async request=>({schema:'nexus.check_run',version:1,engine:{name:'area-test',version:'1',source_hash:'manual'},seed:request.seed,initial_state:{score:6,successes:1},commands:[],events:[],final_state:{score:6,successes:1},result:{rolls:request.manualRolls??[6],kept:request.manualRolls??[6],score:6,success:true,margin:2,audit:{}},board_hash:'board',board_counts:{structures:0,elements:0,markers:0}});

describe('Batch 17 legacy area weapon execution',()=>{
 for(const shape of ['circle','cone','line'] as const)it(`executes a ${shape} weapon against every intersected enemy and spends once`,async()=>{
  const setup=battleExample(),rules=defaultBattleRules(setup);rules.healthStatId='health';rules.actionsPerUnit=4;rules.reactions=undefined;
  setup.content.equipment=[...(setup.content.equipment??[]),{id:'area-gun',name:`${shape} projector`,kind:'weapon',slot:'',slotCost:0,cost:1,requiredTags:[],statModifiers:{},notes:'',weapon:{check:rules.attack,rangeBands:[{name:'all',min:0,max:20,modifier:0}],damage:1,penetration:0,ammunition:2,targetShape:shape,areaSize:shape==='circle'?3:8,...(shape==='cone'?{coneAngle:60}:{}),...(shape==='line'?{lineWidth:1}:{})}}];
  for(const profile of setup.content.profiles)profile.loadout=[{equipmentId:'area-gun',quantity:1}];for(const candidate of setup.units)candidate.profileSnapshot.loadout=[{equipmentId:'area-gun',quantity:1}];
  let runtime=startBattle(setup,rules,41);const actor=runtime.setup.units.find(unit=>unit.teamId===runtime.teamOrder[runtime.turnIndex])!,enemies=runtime.setup.units.filter(unit=>unit.teamId!==actor.teamId);actor.position={x:2,y:2,z:0};enemies[0].position={x:6,y:2,z:0};enemies[1].position={x:7,y:2,z:0};const ap=runtime.actions[actor.id],health=enemies.map(enemy=>enemy.stats.health);
  runtime=await executeBattleAction(runtime,{type:'attack',actorId:actor.id,targetId:enemies[0].id,mode:'ranged',weaponId:'area-gun',manualRolls:[6]},resolver);
  expect(runtime.actions[actor.id]).toBe(ap-1);expect(runtime.ammunition[`${actor.id}:area-gun`]).toBe(1);
  expect(enemies.map(enemy=>runtime.setup.units.find(unit=>unit.id===enemy.id)!.stats.health)).toEqual(health.map(value=>value-1));
  expect(runtime.events.at(-1)?.details.join(' ')).toMatch(/template.*affects.*shared once/i);
  expect(validateBattleRuntime(JSON.parse(JSON.stringify(runtime)))).toEqual(runtime);
 });
});

