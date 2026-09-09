import {describe,expect,it} from 'vitest';
import {battleExample} from './battleExample';
import {defaultBattleRules,executeBattleAction,startBattle} from './battleRuntime';
import type {BattleCheckResolver,BattleRuntime} from './battleRuntimeTypes';
import {defaultMilestoneConfiguration,validateMilestoneConfiguration} from './milestoneDefinitions';
import {enumerateAuthoredActionCandidates} from './milestoneRuntime';

const resolver:BattleCheckResolver=async request=>({schema:'nexus.check_run',version:1,engine:{name:'completion',version:'1',source_hash:'manual'},seed:request.seed,initial_state:{score:5,successes:1},commands:[],events:[],final_state:{score:5,successes:1},result:{rolls:request.manualRolls??[5],kept:request.manualRolls??[5],score:5,success:true,margin:2,audit:{}},board_hash:'board',board_counts:{structures:0,elements:0,markers:0}});
function fixture():BattleRuntime{const setup=battleExample(),rules=defaultBattleRules(setup);rules.healthStatId='health';rules.armorStatId='armor';rules.milestone=defaultMilestoneConfiguration(setup,rules.attack,rules.hacking);return startBattle(setup,rules,31);}
function pair(runtime:BattleRuntime){const actor=runtime.setup.units.find(unit=>unit.teamId===runtime.teamOrder[runtime.turnIndex])!,target=runtime.setup.units.find(unit=>unit.teamId!==actor.teamId)!;return {actor,target};}

describe('Batches 11-18 completion gaps',()=>{
 it('enumerates stable legal and unavailable action candidates for future automation',()=>{const runtime=fixture(),{actor}=pair(runtime),candidates=enumerateAuthoredActionCandidates(runtime,actor.id),keys=candidates.map(candidate=>`${candidate.actionId}|${candidate.targetId??candidate.terrainId??''}`);expect(candidates.some(candidate=>candidate.actionId==='support'&&candidate.targetId===actor.id&&candidate.availability.available)).toBe(true);expect(candidates.some(candidate=>candidate.actionId==='attack-template'&&candidate.targetId&&candidate.targetId!==actor.id)).toBe(true);expect(keys).toEqual([...keys].sort());});

 it.each([
  ['mode','slide'],['offBoard','teleport'],['collision','bounce'],
 ])('rejects an unsupported forced-movement %s policy',key=>{const runtime=fixture(),config=structuredClone(runtime.milestone!.configuration),rule=config.forcedMovement[0] as unknown as Record<string,unknown>;rule[key]='invalid';expect(()=>validateMilestoneConfiguration(config)).toThrow(/Forced movement rule is invalid/);});

 it('applies fixed damage and armor policy authored on a sequence step',async()=>{let runtime=fixture();const {actor,target}=pair(runtime),definition=runtime.milestone!.configuration.sequences[0];definition.entryStepId='injury';const step=definition.steps.find(candidate=>candidate.id==='injury')!;step.manualDiceCount=0;step.bindings=[];step.damage={source:'fixed',fixedAmount:2,armor:'ignore',penetration:{kind:'fixed',amount:0}};target.stats[runtime.rules.armorStatId!]=10;const before=target.stats.health;runtime=await executeBattleAction(runtime,{type:'sequenceStart',actorId:actor.id,sequenceId:definition.id,targetId:target.id},resolver);runtime=await executeBattleAction(runtime,{type:'sequenceResolve',actorId:actor.id,outcome:'success',score:0,margin:0},resolver);expect(runtime.setup.units.find(unit=>unit.id===target.id)!.stats.health).toBe(before-2);expect(runtime.events.at(-1)?.details.join(' ')).toMatch(/fixed damage after armor 0 and authored penetration 0/);});

 it('applies entered damage with penetration bound from a prior sequence value',async()=>{let runtime=fixture();const {actor,target}=pair(runtime),definition=runtime.milestone!.configuration.sequences[0];definition.entryStepId='injury';const step=definition.steps.find(candidate=>candidate.id==='injury')!;step.manualDiceCount=0;step.bindings=[{source:'margin',key:'penetration'}];step.damage={source:'rolled',armor:'target-stat',penetration:{kind:'value',key:'penetration'}};target.stats[runtime.rules.armorStatId!]=2;const before=target.stats.health;runtime=await executeBattleAction(runtime,{type:'sequenceStart',actorId:actor.id,sequenceId:definition.id,targetId:target.id},resolver);runtime=await executeBattleAction(runtime,{type:'sequenceResolve',actorId:actor.id,outcome:'success',score:0,margin:1,damage:2},resolver);expect(runtime.setup.units.find(unit=>unit.id===target.id)!.stats.health).toBe(before-1);expect(runtime.events.at(-1)?.details.join(' ')).toMatch(/rolled damage after armor 2 and authored penetration 1/);});

 it('requires entered damage when the authored step uses rolled damage',async()=>{let runtime=fixture();const {actor,target}=pair(runtime),definition=runtime.milestone!.configuration.sequences[0];definition.entryStepId='injury';const step=definition.steps.find(candidate=>candidate.id==='injury')!;step.manualDiceCount=0;step.damage={source:'rolled',armor:'ignore',penetration:{kind:'fixed',amount:0}};runtime=await executeBattleAction(runtime,{type:'sequenceStart',actorId:actor.id,sequenceId:definition.id,targetId:target.id},resolver);await expect(executeBattleAction(runtime,{type:'sequenceResolve',actorId:actor.id,outcome:'success',score:0,margin:0},resolver)).rejects.toThrow(/requires an authored rolled damage value/);});
});


