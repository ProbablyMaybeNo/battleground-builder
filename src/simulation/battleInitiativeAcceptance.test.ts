import { describe, expect, it } from 'vitest';
import { activationCandidates } from './battleActivations';
import { battleExample } from './battleExample';
import { setupFromTeams } from './deployment';
import { defaultBattleRules, executeBattleAction, startBattle, validateBattleRuntime } from './battleRuntime';
import type { BattleRules, BattleRuntime } from './battleRuntimeTypes';
import type { CheckRun } from './mechanics';
import { defaultSpatialConfig } from './spatialGeometry';

const resolver = async (): Promise<CheckRun> => ({
  schema: 'nexus.check_run', version: 1,
  engine: { name: 'batch7-acceptance', version: '1', source_hash: 'batch7-acceptance' },
  seed: 1, initial_state: { score: 1, successes: 1 }, commands: [], events: [],
  final_state: { score: 1, successes: 1 }, board_hash: 'batch7',
  board_counts: { structures: 0, elements: 0, markers: 0 },
  result: { rolls: [1], kept: [1], score: 1, success: true, margin: 1, audit: {} },
});

function initiativeSetup() {
  const source = battleExample();
  source.content.stats.push(
    { id: 'initiative', name: 'Initiative', min: 0, max: 20 },
    { id: 'ap', name: 'Action points', min: 0, max: 20 },
  );
  source.content.equipment = [{ id: 'boots', name: 'Quick boots', kind: 'equipment', slot: '', slotCost: 0, cost: 0,
    requiredTags: [], statModifiers: { initiative: 2, ap: 1 }, notes: '' }];
  const profiles = source.content.profiles;
  profiles[0].stats = { ...profiles[0].stats, initiative: 3, ap: 2 };
  profiles[1].stats = { ...profiles[1].stats, initiative: 5, ap: 1 };
  profiles[0].loadout = [{ equipmentId: 'boots', quantity: 1 }];
  const setup = setupFromTeams(source.board, source.content, source.teamIds);
  const positions = [{ x: 5, y: 7, z: 0 }, { x: 5, y: 9, z: 0 }, { x: 11, y: 7, z: 0 }, { x: 11, y: 9, z: 0 }];
  setup.units.forEach((unit, index) => { unit.position = positions[index]; });
  setup.spatial = defaultSpatialConfig(source.board);
  return setup;
}

function rules(setup: ReturnType<typeof initiativeSetup>, patch: Partial<BattleRules> = {}): BattleRules {
  return { ...defaultBattleRules(setup), turnMode: 'initiative-unit', initiativeStatId: 'initiative',
    initiativeDirection: 'highest', actionStatId: 'ap', ...patch };
}

async function activateAndEnd(runtime: BattleRuntime): Promise<BattleRuntime> {
  const actorId = activationCandidates(runtime)[0];
  expect(actorId).toBeTruthy();
  const active = await executeBattleAction(runtime, { type: 'activate', actorId }, resolver);
  return executeBattleAction(active, { type: 'endTurn' }, resolver);
}

async function finishRound(runtime: BattleRuntime): Promise<BattleRuntime> {
  const round = runtime.round;
  for (let guard = 0; runtime.round === round && runtime.status === 'playing' && guard < 20; guard += 1) runtime = await activateAndEnd(runtime);
  expect(runtime.round).toBe(round + 1);
  return runtime;
}

describe('Batch 7 unit initiative acceptance', () => {
  it('sorts live stats plus equipment in either direction', () => {
    const setup = initiativeSetup();
    const high = startBattle(setup, rules(setup), 71);
    const low = startBattle(setup, rules(setup, { initiativeDirection: 'lowest' }), 71);
    const highScores = high.initiative!.order.map(id => high.initiative!.scores[id]);
    const lowScores = low.initiative!.order.map(id => low.initiative!.scores[id]);
    expect(highScores).toEqual([...highScores].sort((a, b) => b - a));
    expect(lowScores).toEqual([...lowScores].sort((a, b) => a - b));
    const equipped = high.setup.units.filter(unit => unit.profileSnapshot.loadout?.some(item => item.equipmentId === 'boots'));
    for (const unit of equipped) expect(high.initiative!.scores[unit.id]).toBe(unit.stats.initiative + 2);
  });

  it('uses deterministic round tie ordering independent of checkIndex', async () => {
    const setup = initiativeSetup();
    setup.content.profiles.forEach(profile => { profile.stats.initiative = 4; profile.loadout = []; });
    setup.units.forEach(unit => {
      unit.stats.initiative = 4;
      unit.profileSnapshot.stats.initiative = 4;
      unit.profileSnapshot.loadout = [];
    });
    let first = startBattle(setup, rules(setup), 72);
    let second = startBattle(setup, rules(setup), 72);
    second.checkIndex = 999;
    expect(first.initiative!.order).toEqual(second.initiative!.order);
    first = await finishRound(first);
    second = await finishRound(second);
    expect(first.initiative!.order).toEqual(second.initiative!.order);
  });

  it('freezes the current snapshot and refreshes changed stats next round', async () => {
    let runtime = startBattle(initiativeSetup(), rules(initiativeSetup()), 73);
    const original = structuredClone(runtime.initiative!);
    const last = original.order.at(-1)!;
    runtime.setup.units.find(unit => unit.id === last)!.stats.initiative = 20;
    runtime = validateBattleRuntime(JSON.parse(JSON.stringify(runtime)));
    expect(runtime.initiative).toEqual(original);
    runtime = await finishRound(runtime);
    expect(runtime.initiative!.scores[last]).toBe(20 + (runtime.setup.units.find(unit => unit.id === last)!.profileSnapshot.loadout?.length ? 2 : 0));
    expect(runtime.initiative!.order[0]).toBe(last);
  });

  it('permits only the next ordered activation and integrates zero AP progress', async () => {
    const setup = initiativeSetup();
    setup.content.profiles.forEach(profile => { profile.stats.ap = 0; profile.loadout = []; });
    setup.units.forEach(unit => { unit.stats.ap = 0; unit.profileSnapshot.stats.ap = 0; unit.profileSnapshot.loadout = []; });
    let runtime = startBattle(setup, rules(setup), 74);
    const [next, later] = runtime.initiative!.order;
    expect(activationCandidates(runtime)).toEqual([next]);
    await expect(executeBattleAction(runtime, { type: 'activate', actorId: later }, resolver)).rejects.toThrow(/activate|initiative|next/i);
    runtime = await executeBattleAction(runtime, { type: 'activate', actorId: next }, resolver);
    expect(runtime.actions[next]).toBe(0);
    runtime = await executeBattleAction(runtime, { type: 'endTurn' }, resolver);
    expect(runtime.activation!.completed).toContain(next);
    expect(activationCandidates(runtime)).toEqual([runtime.initiative!.order[1]]);
  });

  it('skips casualties while preserving the frozen persisted order', async () => {
    let runtime = startBattle(initiativeSetup(), rules(initiativeSetup()), 75);
    const [first, casualty, expectedNext] = runtime.initiative!.order;
    runtime = await executeBattleAction(runtime, { type: 'activate', actorId: first }, resolver);
    const dead = runtime.setup.units.find(unit => unit.id === casualty)!;
    dead.stats.health = 0; dead.position = null; runtime.eliminated.push(casualty); runtime.actions[casualty] = 0;
    runtime = validateBattleRuntime(JSON.parse(JSON.stringify(runtime)));
    expect(runtime.initiative!.order).toContain(casualty);
    runtime = await executeBattleAction(runtime, { type: 'endTurn' }, resolver);
    expect(activationCandidates(runtime)).toEqual([expectedNext]);
  });

  it('finishes a tied round after a casualty and builds a valid survivor-only next-round snapshot', async () => {
    const setup = initiativeSetup();
    setup.units.forEach(unit => {
      const equipped = unit.profileSnapshot.loadout?.some(item => item.equipmentId === 'boots');
      unit.stats.initiative = equipped ? 2 : 4;
    });
    let runtime = startBattle(setup, rules(setup), 751);
    expect(new Set(Object.values(runtime.initiative!.scores))).toEqual(new Set([4]));
    const [first, casualty] = runtime.initiative!.order;
    runtime = await executeBattleAction(runtime, { type: 'activate', actorId: first }, resolver);
    const dead = runtime.setup.units.find(unit => unit.id === casualty)!;
    dead.stats.health = 0; dead.position = null; runtime.eliminated.push(casualty); runtime.actions[casualty] = 0;
    runtime = await executeBattleAction(validateBattleRuntime(runtime), { type: 'endTurn' }, resolver);
    runtime = await finishRound(runtime);
    expect(runtime.initiative!.order).not.toContain(casualty);
    expect(Object.keys(runtime.initiative!.scores)).not.toContain(casualty);
    expect(new Set(Object.values(runtime.initiative!.scores))).toEqual(new Set([4]));
    expect(() => validateBattleRuntime(JSON.parse(JSON.stringify(runtime)))).not.toThrow();
  });

  it('skips a real attack casualty and ticks its team when that was its last eligible unit', async () => {
    const setup = initiativeSetup();
    const [teamA, teamB] = setup.teamIds;
    const allies = setup.units.filter(unit => unit.teamId === teamA);
    const enemies = setup.units.filter(unit => unit.teamId === teamB);
    allies[0].stats.initiative = 8;
    enemies[0].stats.initiative = 9;
    allies[1].stats.initiative = 6;
    enemies[1].stats.initiative = 7;
    allies[1].stats.health = 1;
    let runtime = startBattle(setup, rules(setup, { damage: 1 }), 752);
    expect(runtime.initiative!.order).toEqual([allies[0].id, enemies[0].id, allies[1].id, enemies[1].id]);
    runtime.statuses = { [allies[0].id]: { marked: { value: 1, remaining: 2 } } };
    runtime = await activateAndEnd(validateBattleRuntime(runtime));
    expect(runtime.statuses?.[allies[0].id]?.marked.remaining).toBe(2);
    runtime = await executeBattleAction(runtime, { type: 'activate', actorId: enemies[0].id }, resolver);
    runtime = await executeBattleAction(runtime, { type: 'attack', actorId: enemies[0].id, targetId: allies[1].id, mode: 'ranged' }, resolver);
    expect(runtime.eliminated).toContain(allies[1].id);
    expect(runtime.statuses?.[allies[0].id]?.marked.remaining).toBe(1);
    runtime = await executeBattleAction(runtime, { type: 'endTurn' }, resolver);
    expect(activationCandidates(runtime)).toEqual([enemies[1].id]);
  });

  it('round-trips a partially completed initiative activation', async () => {
    let runtime = startBattle(initiativeSetup(), rules(initiativeSetup()), 76);
    runtime = await activateAndEnd(runtime);
    const resumed = validateBattleRuntime(JSON.parse(JSON.stringify(runtime)));
    expect(resumed).toEqual(runtime);
    expect(activationCandidates(resumed)).toEqual([runtime.initiative!.order[1]]);
    const active = await executeBattleAction(resumed, { type: 'activate', actorId: activationCandidates(resumed)[0] }, resolver);
    expect(active.actions[active.activation!.unitIds[0]]).toBeGreaterThanOrEqual(0);
  });

  it('rejects invalid initiative rules and corrupt saved snapshots while legacy modes remain snapshot-free', () => {
    const setup = initiativeSetup();
    expect(() => startBattle(setup, rules(setup, { initiativeStatId: null }), 77)).toThrow(/initiative/i);
    expect(() => startBattle(setup, rules(setup, { initiativeStatId: 'missing' }), 77)).toThrow(/initiative/i);
    expect(() => startBattle(setup, rules(setup, { initiativeDirection: 'sideways' as never }), 77)).toThrow(/initiative/i);
    const base = startBattle(setup, rules(setup), 77);
    const corrupt = [
      { ...base, initiative: undefined },
      { ...base, initiative: { ...base.initiative!, order: [...base.initiative!.order, base.initiative!.order[0]] } },
      { ...base, initiative: { ...base.initiative!, order: base.initiative!.order.slice(1) } },
      { ...base, initiative: { ...base.initiative!, scores: { ...base.initiative!.scores, missing: 1 } } },
      { ...base, initiative: { ...base.initiative!, scores: { ...base.initiative!.scores, [base.initiative!.order[0]]: Number.NaN } } },
      { ...base, initiative: { ...base.initiative!, order: [...base.initiative!.order].reverse() } },
    ];
    for (const candidate of corrupt) expect(() => validateBattleRuntime(candidate)).toThrow(/initiative/i);

    const completed = structuredClone(base);
    const completedId = completed.initiative!.order[0];
    completed.activation!.completed = [completedId];
    completed.turnIndex = completed.teamOrder.indexOf(completed.setup.units.find(unit => unit.id === completed.initiative!.order[1])!.teamId);
    const missingCompleted = structuredClone(completed);
    missingCompleted.initiative!.order = missingCompleted.initiative!.order.filter(id => id !== completedId);
    delete missingCompleted.initiative!.scores[completedId];
    expect(() => validateBattleRuntime(missingCompleted)).toThrow(/initiative/i);

    const nonPrefix = structuredClone(base);
    nonPrefix.activation!.completed = [nonPrefix.initiative!.order[1]];
    expect(() => validateBattleRuntime(nonPrefix)).toThrow(/initiative|prefix|order/i);

    for (const turnMode of [undefined, 'team', 'alternating-unit', 'alternating-squad'] as const) {
      const legacy = startBattle(setup, { ...defaultBattleRules(setup), turnMode }, 78);
      expect(legacy.initiative).toBeUndefined();
      expect(() => validateBattleRuntime({ ...legacy, initiative: { order: [], scores: {} } })).toThrow(/initiative/i);
    }
  });
});
