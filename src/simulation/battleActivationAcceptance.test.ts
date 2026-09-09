import { describe, expect, it } from 'vitest';
import { battleExample } from './battleExample';
import { defaultBattleRules, executeBattleAction, startBattle, validateBattleRuntime } from './battleRuntime';
import { activationCandidates } from './battleActivations';
import type { BattleRuntime } from './battleRuntimeTypes';

const resolver = async () => ({
  schema: 'nexus.check_run' as const,
  version: 1 as const,
  engine: { name: 'acceptance', version: '1', source_hash: 'acceptance' },
  seed: 1,
  initial_state: { score: 1, successes: 1 },
  commands: [],
  events: [],
  final_state: { score: 1, successes: 1 },
  board_hash: 'acceptance',
  board_counts: { structures: 0, elements: 0, markers: 0 },
  result: { rolls: [1], kept: [1], score: 1, success: true, margin: 1, audit: {} },
});

function alternatingRuntime(mode: 'alternating-unit' | 'alternating-squad' = 'alternating-unit'): BattleRuntime {
  const setup = battleExample();
  return startBattle(setup, { ...defaultBattleRules(setup), turnMode: mode }, 19);
}

function squadRuntime(): BattleRuntime {
  const setup = battleExample();
  for (const team of setup.content.teams) {
    const squadId = `${team.id}-squad`;
    team.squads = [{ id: squadId, name: `${team.name} squad`, coherency: 2 }];
    for (const member of team.units) member.squadId = squadId;
  }
  for (const unit of setup.units) unit.squadId = `${unit.teamId}-squad`;
  return startBattle(setup, { ...defaultBattleRules(setup), turnMode: 'alternating-squad' }, 19);
}

function unequalRuntime(): BattleRuntime {
  const setup = battleExample();
  const amber = setup.content.teams.find(team => team.id === 'amber')!;
  amber.units[0].quantity = 1;
  setup.units = setup.units.filter((unit, index) => unit.teamId !== 'amber' || index === 2);
  const runtime = startBattle(setup, { ...defaultBattleRules(setup), turnMode: 'alternating-unit' }, 19);
  runtime.teamOrder = ['cyan', 'amber'];
  return runtime;
}

async function activateAndEnd(runtime: BattleRuntime, id = activationCandidates(runtime)[0]): Promise<BattleRuntime> {
  expect(id).toBeTruthy();
  const active = await executeBattleAction(runtime, { type: 'activate', actorId: id! }, resolver);
  return executeBattleAction(active, { type: 'endTurn' }, resolver);
}

describe('Batch 5 activation acceptance', () => {
  it('rejects corrupt alternating activation saves', () => {
    const base = alternatingRuntime();
    const first = base.setup.units[0];
    const second = base.setup.units.find(unit => unit.teamId !== first.teamId)!;

    const mixed = structuredClone(base);
    mixed.activation = { unitIds: [first.id, second.id], completed: [] };
    mixed.actions[first.id] = 1;
    mixed.actions[second.id] = 1;
    expect(() => validateBattleRuntime(mixed)).toThrow(/active group|action budget|activation/i);

    const duplicate = structuredClone(base);
    duplicate.activation = { unitIds: [first.id, first.id], completed: [] };
    expect(() => validateBattleRuntime(duplicate)).toThrow(/duplicate|activation/i);

    const missing = structuredClone(base);
    missing.activation = { unitIds: ['missing-unit'], completed: [] };
    expect(() => validateBattleRuntime(missing)).toThrow(/invalid|activation/i);

    const inactiveBudget = structuredClone(base);
    inactiveBudget.actions[second.id] = 1;
    expect(() => validateBattleRuntime(inactiveBudget)).toThrow(/action budget|active group/i);
  });

  it('keeps team mode on its legacy path and rejects manual activation', async () => {
    const setup = battleExample();
    const runtime = startBattle(setup, defaultBattleRules(setup), 19);
    const actor = runtime.setup.units.find(unit => unit.teamId === runtime.teamOrder[runtime.turnIndex])!;
    const before = JSON.stringify(runtime);
    await expect(executeBattleAction(runtime, { type: 'activate', actorId: actor.id }, resolver)).rejects.toThrow(/team mode|activation/i);
    expect(JSON.stringify(runtime)).toBe(before);
  });

  it('rejects incomplete squad activations and keeps unassigned squad groups singular', async () => {
    const base = squadRuntime();
    const candidate = activationCandidates(base)[0];
    const active = await executeBattleAction(base, { type: 'activate', actorId: candidate }, resolver);
    const members = active.activation!.unitIds;
    expect(members.length).toBe(2);

    const incomplete = structuredClone(active);
    incomplete.activation!.unitIds = [members[0]];
    expect(() => validateBattleRuntime(incomplete)).toThrow(/incomplete|squad/i);

    const forged = structuredClone(active);
    forged.activation!.unitIds = [...members, base.setup.units.find(unit => unit.id !== members[0] && unit.id !== members[1])!.id];
    forged.actions[forged.activation!.unitIds[2]] = 1;
    expect(() => validateBattleRuntime(forged)).toThrow(/active group|squad/i);
  });

  it('rotates through unequal teams and advances only after every living survivor completes', async () => {
    let runtime = unequalRuntime();
    const firstTeam = runtime.teamOrder[runtime.turnIndex];
    const firstTeamUnits = runtime.setup.units.filter(unit => unit.teamId === firstTeam);
    expect(firstTeamUnits).toHaveLength(2);

    runtime = await activateAndEnd(runtime, firstTeamUnits[0].id);
    expect(runtime.teamOrder[runtime.turnIndex]).not.toBe(firstTeam);
    const shortTeam = runtime.teamOrder[runtime.turnIndex];
    expect(runtime.setup.units.filter(unit => unit.teamId === shortTeam)).toHaveLength(1);
    runtime = await activateAndEnd(runtime);
    expect(runtime.teamOrder[runtime.turnIndex]).toBe(firstTeam);
    expect(runtime.round).toBe(1);

    runtime = await activateAndEnd(runtime, firstTeamUnits[1].id);
    expect(runtime.round).toBe(2);
    expect(runtime.activation?.completed).toEqual([]);
  });

  it('excludes eliminated squad members and advances statuses once when the owning team finishes its activations', async () => {
    let runtime = squadRuntime();
    const currentTeam = runtime.teamOrder[runtime.turnIndex];
    const squad = runtime.setup.units.filter(unit => unit.teamId === currentTeam);
    const eliminated = squad[1];
    eliminated.stats.health = 0;
    eliminated.position = null;
    runtime.eliminated = [eliminated.id];
    runtime.statuses = {
      [squad[0].id]: { fleeting: { value: 1, remaining: 1 }, lingering: { value: 1, remaining: 2 } },
      [eliminated.id]: { dead: { value: 1, remaining: 1 } },
    };
    runtime = validateBattleRuntime(runtime);
    expect(activationCandidates(runtime)).toEqual([squad[0].id]);

    runtime = await activateAndEnd(runtime, squad[0].id);
    expect(runtime.round).toBe(1);
    expect(runtime.statuses?.[squad[0].id]?.fleeting).toBeUndefined();
    expect(runtime.statuses?.[squad[0].id]?.lingering).toEqual({ value: 1, remaining: 1 });

    runtime = await activateAndEnd(runtime, activationCandidates(runtime)[0]);
    expect(runtime.round).toBe(2);
    expect(runtime.statuses?.[squad[0].id]?.lingering).toEqual({ value: 1, remaining: 1 });
  });
});

it('ticks a team once when its last unactivated model is eliminated', async()=>{
 let runtime=alternatingRuntime();const team=runtime.teamOrder[0],enemy=runtime.teamOrder[1];const allies=runtime.setup.units.filter(u=>u.teamId===team),enemies=runtime.setup.units.filter(u=>u.teamId===enemy);
 runtime.statuses={[allies[0].id]:{marked:{value:1,remaining:2}}};runtime.setup.units.find(u=>u.id===allies[1].id)!.stats.health=1;
 runtime=await activateAndEnd(runtime,allies[0].id);expect(runtime.statuses?.[allies[0].id]?.marked.remaining).toBe(2);
 runtime=await executeBattleAction(runtime,{type:'activate',actorId:enemies[0].id},resolver);
 runtime=await executeBattleAction(runtime,{type:'attack',actorId:enemies[0].id,targetId:allies[1].id,mode:'ranged'},resolver);
 expect(runtime.eliminated).toContain(allies[1].id);expect(runtime.statuses?.[allies[0].id]?.marked.remaining).toBe(1);
 runtime=await executeBattleAction(runtime,{type:'endTurn'},resolver);runtime=await activateAndEnd(runtime,enemies[1].id);
 expect(runtime.round).toBe(2);expect(runtime.statuses?.[allies[0].id]?.marked.remaining).toBe(1);
});
it('rejects partial completed squads and invalid turn modes',()=>{
 const r=squadRuntime();r.activation!.completed=[r.setup.units[0].id];expect(()=>validateBattleRuntime(r)).toThrow(/completed squad/i);
 for(const value of ['invalid',null]){const base=alternatingRuntime();(base.rules as unknown as Record<string,unknown>).turnMode=value;expect(()=>validateBattleRuntime(base)).toThrow();}
});

it('rejects stalled saves and retains a dead actor until ending its activation',async()=>{
 const idle=alternatingRuntime();idle.activation!.completed=idle.setup.units.filter(u=>u.teamId===idle.teamOrder[idle.turnIndex]).map(u=>u.id);expect(()=>validateBattleRuntime(idle)).toThrow(/eligible activation/);
 let active=alternatingRuntime();const id=activationCandidates(active)[0];active=await executeBattleAction(active,{type:'activate',actorId:id},resolver);
 active.setup.units.find(u=>u.id===id)!.stats.health=0;active.setup.units.find(u=>u.id===id)!.position=null;active.eliminated.push(id);active.actions[id]=0;
 expect(validateBattleRuntime(JSON.parse(JSON.stringify(active)))).toEqual(active);const ended=await executeBattleAction(active,{type:'endTurn'},resolver);expect(ended.activation?.completed).toContain(id);expect(ended.activation?.unitIds).toEqual([]);
});
