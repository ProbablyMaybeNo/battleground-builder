import {describe, expect, it} from 'vitest';
import {battleExample} from './battleExample';
import {defaultBattleRules, executeBattleAction, startBattle, validateBattleRuntime} from './battleRuntime';
import type {BattleCheckResolver, BattleRules, BattleRuntime} from './battleRuntimeTypes';
import {defaultPhase2Configuration, type ReserveRule} from './phase2Completion';
import {defaultMilestoneConfiguration} from './milestoneDefinitions';
import {advanceReserveBoundary, applyScenarioStartingState, reservePlacementError} from './scenarioRuntime';
import {activationCandidates} from './battleActivations';
import {makeStructure} from '../domain/model';

const resolver:BattleCheckResolver = async () => {throw Error('This scenario action should not roll dice.');};
function fixture(boundary:ReserveRule['arrivalBoundary']='manual', policy:ReserveRule['blockedArrival']='choose-entry') {
  const setup = battleExample();
  const reserve = setup.units[1]; reserve.position = null;
  setup.board.markers.push({id:'entry', name:'North entry', type:'deployment', x:1, y:1, w:3, d:3, color:'#ffffff', notes:''});
  setup.board.markers.push({id:'alternate', name:'South entry', type:'deployment', x:1, y:12, w:3, d:3, color:'#ffffff', notes:''});
  const rules = defaultBattleRules(setup);
  rules.phase2 = defaultPhase2Configuration(setup);
  rules.phase2.victory.threshold = 100;
  const scenario = rules.phase2.scenarios[0];
  scenario.reserves = [{unitIds:[reserve.id], teamId:reserve.teamId, arrivalBoundary:boundary, entryZoneIds:['entry','alternate'], capacity:1, blockedArrival:policy}];
  return {setup, rules, reserve, scenario, rule:scenario.reserves[0]};
}
const restore = (runtime:BattleRuntime) => validateBattleRuntime(JSON.parse(JSON.stringify(runtime)));
const deploy = (runtime:BattleRuntime, unitId:string, zoneId='entry', position={x:2,y:2,z:0}) => executeBattleAction(runtime,{type:'reserveDeploy',unitId,zoneId,position},resolver);

describe('scenario initialization and reset', () => {
  it.each(['team','zone','order','count','reserve-owner','duplicate-reserve','reserve-permission','preplaced','status-unit'] as const)('rejects invalid %s before mutating the source', kind => {
    const {setup,rules,scenario,rule,reserve} = fixture();
    if(kind==='team') scenario.deployment.pop();
    if(kind==='zone') scenario.deployment[0].zoneId='missing';
    if(kind==='order') scenario.deployment[1].order=scenario.deployment[0].order;
    if(kind==='count') scenario.deployment[0].minUnits=2;
    if(kind==='reserve-owner') rule.teamId='amber';
    if(kind==='duplicate-reserve') rule.unitIds.push(reserve.id);
    if(kind==='reserve-permission') scenario.deployment[0].allowReserves=false;
    if(kind==='preplaced') reserve.position={x:2,y:2,z:0};
    if(kind==='status-unit') scenario.startingStatuses=[{unitId:'missing',statusId:'stun',magnitude:1}];
    const original=structuredClone({setup,rules});
    expect(()=>startBattle(setup,rules,42)).toThrow();
    expect({setup,rules}).toEqual(original);
  });
  it('requires the full deployed base inside its assigned zone', () => {
    const {setup,rules,scenario}=fixture();
    scenario.deployment[0].zoneId='entry';setup.units[0].position={x:1.1,y:2,z:0};
    expect(()=>startBattle(setup,rules,42)).toThrow(/entirely inside/);
    setup.units[0].position={x:2,y:2,z:0};
    expect(()=>startBattle(setup,rules,42)).not.toThrow();
  });
  it('applies bounded resources and frozen status definitions once, including after reload', () => {
    const {setup,rules,scenario}=fixture();
    rules.milestone=defaultMilestoneConfiguration(setup,rules.attack,rules.hacking);
    scenario.startingResources={[`${setup.units[0].id}:move`]:4};
    scenario.startingStatuses=[{unitId:setup.units[0].id,statusId:'suppression',magnitude:2}];
    const runtime=startBattle(setup,rules,42);
    expect(runtime.setup.units[0].stats.move).toBe(4);
    expect(runtime.milestone!.resources.unitResources[setup.units[0].id].move.balance).toBe(4);
    expect(runtime.milestone!.statuses.statuses).toHaveLength(1);
    rules.milestone.system.statuses[0].name='Edited source';
    expect(JSON.stringify(runtime.milestone!.statuses)).not.toContain('Edited source');
    expect(applyScenarioStartingState(restore(runtime))).toEqual(runtime);
    expect(setup.units[0].stats.move).toBe(6);
  });
  it.each(['unknown-resource','resource-bound','unknown-status'] as const)('rejects %s at start', kind => {
    const {setup,rules,scenario}=fixture();rules.milestone=defaultMilestoneConfiguration(setup,rules.attack,rules.hacking);
    if(kind==='unknown-resource') scenario.startingResources={unknown:1};
    if(kind==='resource-bound') scenario.startingResources={[`${setup.units[0].id}:move`]:100};
    if(kind==='unknown-status') scenario.startingStatuses=[{unitId:setup.units[0].id,statusId:'missing',magnitude:1}];
    expect(()=>startBattle(setup,rules,42)).toThrow(/Starting/);
  });
  it('rebuilds an identical initial battle after actions, save/reload, pause or finish', async () => {
    const {setup,rules,reserve,scenario}=fixture();rules.milestone=defaultMilestoneConfiguration(setup,rules.attack,rules.hacking);
    scenario.startingStatuses=[{unitId:reserve.id,statusId:'suppression',magnitude:1}];
    const initial=startBattle(setup,rules,42), source=structuredClone(setup);
    let changed=await deploy(initial,reserve.id);
    changed=await executeBattleAction(changed,{type:'endTurn'},resolver);
    changed.checkIndex=31;changed.phase2!.terrain['demo-door']={open:true};
    for(const status of ['paused','finished'] as const) {
      const saved=restore({...changed,status});
      const reset=await executeBattleAction(saved,{type:'scenarioReset'},resolver);
      const expected=structuredClone(initial);expected.milestone!.system.capturedAt=reset.milestone!.system.capturedAt;
      expect(reset).toEqual(expected);
    }
    expect(setup).toEqual(source);
  });
  it('resets a default generated package without changing its identity', async () => {
    const {setup,rules}=fixture();delete rules.phase2;setup.units[1].position={x:5,y:9,z:0};
    rules.milestone=defaultMilestoneConfiguration(setup,rules.attack,rules.hacking);
    const runtime=startBattle(setup,rules,42);
    const reset=await executeBattleAction(runtime,{type:'scenarioReset'},resolver);
    runtime.milestone!.system.capturedAt=reset.milestone!.system.capturedAt;
    expect(reset).toEqual(runtime);
  });
  it('clears pending movement and interrupts on reset without resolving or paying them', async () => {
    const {setup,rules,reserve}=fixture();rules.milestone=defaultMilestoneConfiguration(setup,rules.attack,rules.hacking);
    const initial=startBattle(setup,rules,42);
    const pending=await executeBattleAction(initial,{type:'advancedMove',actorId:setup.units[0].id,ruleId:'jump',destination:{x:5.5,y:7,z:0},manualRolls:[6]},resolver);
    expect(pending.milestone!.pendingInterrupt).toBeTruthy();
    expect(pending.milestone!.pendingMove).toBeTruthy();
    await expect(deploy(pending,reserve.id)).rejects.toThrow(/pending action/);
    const reset=await executeBattleAction(restore(pending),{type:'scenarioReset'},resolver);
    const expected=structuredClone(initial);expected.milestone!.system.capturedAt=reset.milestone!.system.capturedAt;
    expect(reset).toEqual(expected);
  });
  it('applies shared pool starts and grants arriving AP from its current stat', async () => {
    const {setup,rules,reserve,scenario}=fixture();rules.actionStatId='move';rules.milestone=defaultMilestoneConfiguration(setup,rules.attack,rules.hacking);
    const baseline=startBattle(setup,rules,42),pool=Object.values(baseline.milestone!.resources.pools)[0];
    scenario.startingResources={[pool.id]:2,[`${reserve.id}:move`]:4};
    const runtime=startBattle(setup,rules,42);
    expect(runtime.milestone!.resources.pools[pool.id].balance).toBe(2);
    expect(runtime.actions[reserve.id]).toBe(0);
    const arrived=await deploy(runtime,reserve.id);
    expect(arrived.actions[reserve.id]).toBe(4);
    expect(arrived.milestone!.resources.actionPoints[reserve.id]).toBe(4);
  });
  it('honors reset policy and safely preserves older saves without a reset snapshot', async () => {
    const {setup,rules,scenario}=fixture();scenario.resettable=false;
    await expect(executeBattleAction(startBattle(setup,rules,42),{type:'scenarioReset'},resolver)).rejects.toThrow(/does not allow/);
    scenario.resettable=true;const older=startBattle(setup,rules,42);delete older.phase2!.resetSnapshot;
    expect(restore(older)).toEqual(older);
    await expect(executeBattleAction(older,{type:'scenarioReset'},resolver)).rejects.toThrow(/older battle/);
  });
});

describe('reserve timing, legal placement and persistence', () => {
  it.each(['battle-start','round-start','team-turn-start'] as const)('arrives at %s once and preserves the source', boundary => {
    const {setup,rules,reserve}=fixture(boundary);const runtime=startBattle(setup,rules,42);
    expect(runtime.phase2!.reserves[reserve.id]).toMatchObject({arrived:true,undeployed:false,available:false});
    expect(runtime.actions[reserve.id]).toBe(2);
    expect(reserve.position).toBeNull();
    const key=boundary==='battle-start'?runtime.id:boundary==='round-start'?'round:1':'round:1:team:cyan';
    expect(advanceReserveBoundary(restore(runtime),boundary,key,'cyan')).toEqual(runtime);
  });
  it('waits for the owning team boundary before arrival and denies early or wrong-team requests', async () => {
    const {setup,rules,reserve}=fixture('team-turn-start');
    let runtime=startBattle(setup,rules,9);expect(runtime.teamOrder[runtime.turnIndex]).toBe('amber');
    expect(runtime.setup.units[1].position).toBeNull();
    await expect(deploy(runtime,reserve.id)).rejects.toThrow(/active team/);
    runtime=await executeBattleAction(runtime,{type:'endTurn'},resolver);
    expect(runtime.setup.units[1].position).not.toBeNull();
    expect(runtime.actions[reserve.id]).toBe(2);
  });
  it('requires a legal permitted location and does not mutate state on invalid attempts', async () => {
    const {setup,rules,reserve}=fixture();const runtime=startBattle(setup,rules,42),before=structuredClone(runtime);
    await expect(deploy(runtime,reserve.id,'demo-objective')).rejects.toThrow(/allowed/);
    await expect(deploy(runtime,reserve.id,'entry',{x:1.1,y:2,z:0})).rejects.toThrow(/entire base/);
    await expect(deploy(runtime,reserve.id,'entry',{x:2,y:2,z:3})).rejects.toThrow();
    expect(runtime).toEqual(before);
    const next=await deploy(runtime,reserve.id,'alternate',{x:2,y:13,z:0});
    expect(next.setup.units[1].position).toEqual({x:2,y:13,z:0});
    await expect(deploy(next,reserve.id)).rejects.toThrow(/not available/);
    expect(restore(next)).toEqual(next);
  });
  it('checks collisions, capacity and platform elevation through the shared spatial engine', () => {
    const {setup,rules,reserve,rule}=fixture();setup.units[0].position={x:2,y:2,z:0};
    let runtime=startBattle(setup,rules,42);
    expect(reservePlacementError(runtime,reserve.id,'entry',{x:3,y:3,z:0})).toMatch(/capacity/);
    rule.capacity=3;runtime=startBattle(setup,rules,42);
    expect(reservePlacementError(runtime,reserve.id,'entry',{x:2,y:2,z:0})).not.toBeNull();
    const platform=makeStructure(setup.board,'platform',{x:1,y:12,w:3,d:3});platform.height=2;setup.board.structures.push(platform);
    runtime=startBattle(setup,rules,42);
    expect(reservePlacementError(runtime,reserve.id,'alternate',{x:2,y:13,z:1})).not.toBeNull();
    expect(reservePlacementError(runtime,reserve.id,'alternate',{x:2,y:13,z:2})).toBeNull();
  });
  it.each(['remain-reserve','choose-entry','eliminate'] as const)('executes blocked policy %s and survives reload', policy => {
    const {setup,rules,reserve,rule}=fixture('round-start',policy);rule.entryZoneIds=['entry'];setup.units[0].position={x:2,y:2,z:0};
    const runtime=startBattle(setup,rules,42),saved=restore(runtime);
    expect(saved.phase2!.reserves[reserve.id].undeployed).toBe(policy!=='eliminate');
    expect(saved.eliminated.includes(reserve.id)).toBe(policy==='eliminate');
    expect(saved.setup.units[1].stats.health).toBe(policy==='eliminate'?0:3);
    saved.setup.units[0].position={x:5,y:7,z:0};
    const retried=advanceReserveBoundary(saved,'round-start','round:2');
    expect(retried.phase2!.reserves[reserve.id].arrived).toBe(policy==='remain-reserve');
    if(policy==='choose-entry') expect(retried.phase2!.reserves[reserve.id].available).toBe(true);
  });
  it('falls back to another zone before applying an elimination policy', () => {
    const {setup,rules,reserve}=fixture('battle-start','eliminate');setup.units[0].position={x:2,y:2,z:0};
    const runtime=startBattle(setup,rules,42);expect(runtime.setup.units[1].position!.y).toBeGreaterThan(12);
    expect(runtime.eliminated).not.toContain(reserve.id);
  });
  it.each(['team','alternating-unit','alternating-squad','initiative-unit'] satisfies BattleRules['turnMode'][])('can advance a round with waiting reserves in %s mode', async mode => {
    const {setup,rules}=fixture();rules.turnMode=mode;rules.initiativeStatId='move';
    let runtime=startBattle(setup,rules,42);
    for(let i=0;i<8&&runtime.round===1;i++) {
      if(mode!=='team') {
        const id=activationCandidates(runtime)[0];
        if(id) runtime=await executeBattleAction(runtime,{type:'activate',actorId:id},resolver);
      }
      runtime=await executeBattleAction(runtime,{type:'endTurn'},resolver);
    }
    expect(runtime.round).toBe(2);expect(restore(runtime)).toEqual(runtime);
  });
  it('appends arriving units to a frozen initiative queue without reordering completed units', async () => {
    const {setup,rules,reserve}=fixture();rules.turnMode='initiative-unit';rules.initiativeStatId='move';setup.units[0].stats.move=9;
    let runtime=startBattle(setup,rules,42);const original=[...runtime.initiative!.order];
    runtime=await deploy(runtime,reserve.id);
    expect(runtime.initiative!.order).toEqual([...original,reserve.id]);
    expect(restore(runtime)).toEqual(runtime);
    const first=activationCandidates(runtime)[0];runtime=await executeBattleAction(runtime,{type:'activate',actorId:first},resolver);
    await expect(deploy(runtime,reserve.id)).rejects.toThrow(/active group/);
  });
  it.each(['team','alternating-unit','alternating-squad','initiative-unit'] satisfies BattleRules['turnMode'][])('offers reserve-only teams an entry turn in %s mode', async mode => {
    const {setup,rules,scenario}=fixture();rules.turnMode=mode;rules.initiativeStatId='move';
    for(const unit of setup.units) unit.position=null;
    scenario.reserves=setup.teamIds.map((teamId,index)=>({unitIds:setup.units.filter(unit=>unit.teamId===teamId).map(unit=>unit.id),teamId,arrivalBoundary:'manual',entryZoneIds:[index?'alternate':'entry'],capacity:3,blockedArrival:'choose-entry'}));
    let runtime=startBattle(setup,rules,42);
    const firstTeam=runtime.teamOrder[runtime.turnIndex];
    runtime=await executeBattleAction(runtime,{type:'endTurn'},resolver);
    expect(runtime.teamOrder[runtime.turnIndex]).not.toBe(firstTeam);
    const unit=runtime.setup.units.find(unit=>unit.teamId===runtime.teamOrder[runtime.turnIndex])!;
    runtime=await deploy(runtime,unit.id,'alternate',{x:2,y:13,z:0});
    expect(runtime.setup.units.find(candidate=>candidate.id===unit.id)!.position).not.toBeNull();
    expect(restore(runtime)).toEqual(runtime);
  });
  it('does not reactivate a completed squad when its reserve arrives', async () => {
    const {setup,rules,reserve}=fixture();rules.turnMode='alternating-squad';
    const team=setup.content.teams[0];team.squads=[{id:'patrol',name:'Patrol',coherency:null}];team.units[0].squadId='patrol';
    setup.units.filter(unit=>unit.teamId===team.id).forEach(unit=>unit.squadId='patrol');
    let runtime=startBattle(setup,rules,42);
    runtime=await executeBattleAction(runtime,{type:'activate',actorId:setup.units[0].id},resolver);
    runtime=await executeBattleAction(runtime,{type:'endTurn'},resolver);
    runtime=await executeBattleAction(runtime,{type:'activate',actorId:activationCandidates(runtime)[0]},resolver);
    runtime=await executeBattleAction(runtime,{type:'endTurn'},resolver);
    expect(runtime.teamOrder[runtime.turnIndex]).toBe(team.id);
    await expect(deploy(runtime,reserve.id)).rejects.toThrow(/squad has already activated/);
    expect(runtime.phase2!.reserves[reserve.id].undeployed).toBe(true);
    expect(restore(runtime)).toEqual(runtime);
  });
  it('preserves manual recovery of a scheduled reserve from an older save', async () => {
    const {setup,rules,reserve,rule}=fixture('battle-start');rule.entryZoneIds=['entry'];setup.units[0].position={x:2,y:2,z:0};
    const older=startBattle(setup,rules,42);delete older.phase2!.reserves[reserve.id].available;delete older.phase2!.resetSnapshot;
    older.setup.units[0].position={x:5,y:7,z:0};
    const arrived=await deploy(restore(older),reserve.id);
    expect(arrived.phase2!.reserves[reserve.id].arrived).toBe(true);
  });
  it('rejects forged reserve flags on restore', () => {
    const {setup,rules,reserve}=fixture();const runtime=startBattle(setup,rules,42);
    runtime.phase2!.reserves[reserve.id].arrived=true;
    expect(()=>restore(runtime)).toThrow(/arrival state/);
  });
});
