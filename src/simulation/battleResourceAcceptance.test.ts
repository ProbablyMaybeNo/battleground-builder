import { describe, expect, it } from 'vitest';
import { battleExample } from './battleExample';
import { defaultBattleRules, executeBattleAction, pauseBattle, reactionCandidates, resumeBattle, startBattle, validateBattleRuntime } from './battleRuntime';
import type { BattleCheckResolver, BattleRuntime } from './battleRuntimeTypes';

const result = (success = true) => ({
  schema: 'nexus.check_run' as const, version: 1 as const,
  engine: { name: 'resource-acceptance', version: '1', source_hash: 'resource-acceptance' }, seed: 3,
  initial_state: { score: 1, successes: success ? 1 : 0 }, commands: [], events: [], final_state: { score: 1, successes: success ? 1 : 0 },
  board_hash: 'resource', board_counts: { structures: 0, elements: 0, markers: 0 },
  result: { rolls: [success ? 6 : 1], kept: [success ? 6 : 1], score: success ? 1 : 0, success, margin: success ? 1 : -1, audit: {} },
});
const resolver: BattleCheckResolver = async () => result(true);
const failed: BattleCheckResolver = async () => result(false);

function fixture(extra: Record<string, unknown> = {}): BattleRuntime {
  const setup = battleExample();
  setup.content.stats.push({ id: 'energy', name: 'Energy', min: 0, max: 20 }, { id: 'focus', name: 'Focus', min: 0, max: 20 }, { id: 'guard', name: 'Guard', min: 5, max: 20 });
  for (const profile of setup.content.profiles) { profile.stats.energy = 5; profile.stats.focus = 4; profile.stats.guard = 6; }
  for (const unit of setup.units) { unit.stats.energy = 5; unit.stats.focus = 4; unit.stats.guard = 6; unit.profileSnapshot.stats.energy = 5; unit.profileSnapshot.stats.focus = 4; unit.profileSnapshot.stats.guard = 6; }
  const rules = { ...defaultBattleRules(setup), resourceCosts: {
    move: [{ statId: 'energy', amount: 2 }],
    ranged: [{ statId: 'focus', amount: 3 }],
    react: [{ statId: 'focus', amount: 1 }],
  }, ...extra } as any;
  return startBattle(setup, rules, 31);
}

function pair(runtime: BattleRuntime) {
  const team = runtime.teamOrder[runtime.turnIndex];
  return {
    actor: runtime.setup.units.find(unit => unit.teamId === team && unit.position && !runtime.eliminated.includes(unit.id))!,
    target: runtime.setup.units.find(unit => unit.teamId !== team && unit.position && !runtime.eliminated.includes(unit.id))!,
  };
}
function shortMove(actor: BattleRuntime['setup']['units'][number]) {
  return { x: actor.position!.x + (actor.position!.x < 8 ? 0.5 : -0.5), y: actor.position!.y, z: actor.position!.z };
}

describe('Batch 9 battle resource acceptance', () => {
  it('preserves legacy saves and debits multiple configured resources without equipment or regen', async () => {
    const legacy = startBattle(battleExample(), defaultBattleRules(battleExample()), 30);
    expect(legacy.setup.units[0].stats.energy).toBeUndefined();
    let runtime = fixture(); const { actor } = pair(runtime);
    runtime = await executeBattleAction(runtime, { type: 'move', actorId: actor.id, destination: shortMove(actor) }, resolver);
    expect(runtime.setup.units.find(unit => unit.id === actor.id)!.stats.energy).toBe(3);
    const saved = resumeBattle(pauseBattle(validateBattleRuntime(JSON.parse(JSON.stringify(runtime)))));
    expect(saved.setup.units.find(unit => unit.id === actor.id)!.stats.energy).toBe(3);
  });

  it('spends resources on failed dice checks and leaves invalid legal attempts immutable', async () => {
    let runtime = fixture(); const { actor, target } = pair(runtime);
    const before = runtime.setup.units.find(unit => unit.id === actor.id)!.stats.focus;
    runtime = await executeBattleAction(runtime, { type: 'attack', actorId: actor.id, targetId: target.id, mode: 'ranged' }, failed);
    expect(runtime.setup.units.find(unit => unit.id === actor.id)!.stats.focus).toBe(before - 3);
    const snapshot = structuredClone(runtime);
    await expect(executeBattleAction(runtime, { type: 'attack', actorId: actor.id, targetId: actor.id, mode: 'ranged' }, resolver)).rejects.toThrow();
    expect(runtime).toEqual(snapshot);
  });

  it('clamps debits at each stat minimum and never refills resources at a round boundary', async () => {
    let runtime = fixture(); const { actor } = pair(runtime);
    const resourceActor = runtime.setup.units.find(unit => unit.id === actor.id)!;
    resourceActor.stats.energy = 1;
    runtime = validateBattleRuntime(runtime);
    const insufficient = structuredClone(runtime);
    await expect(executeBattleAction(runtime, { type: 'move', actorId: actor.id, destination: shortMove(actor) }, resolver)).rejects.toThrow(/resource|energy|afford/i);
    expect(runtime).toEqual(insufficient);
    runtime.setup.units.find(unit => unit.id === actor.id)!.stats.energy = 2;
    runtime = validateBattleRuntime(runtime);
    runtime = await executeBattleAction(runtime, { type: 'move', actorId: actor.id, destination: shortMove(actor) }, resolver);
    expect(runtime.setup.units.find(unit => unit.id === actor.id)!.stats.energy).toBe(0);
    runtime = await executeBattleAction(runtime, { type: 'endTurn' }, resolver);
    runtime = await executeBattleAction(runtime, { type: 'endTurn' }, resolver);
    expect(runtime.round).toBeGreaterThan(1);
    expect(runtime.setup.units.find(unit => unit.id === actor.id)!.stats.energy).toBe(0);
  });

  it('requires the entire cost above each resource minimum and never partially pays', async () => {
    let runtime = fixture({ resourceCosts: { move: [{ statId: 'energy', amount: 5 }] } });
    const { actor } = pair(runtime);
    runtime.setup.units.find(unit => unit.id === actor.id)!.stats.energy = 1;
    runtime = validateBattleRuntime(runtime);
    const beforeLow = structuredClone(runtime);
    await expect(executeBattleAction(runtime, { type: 'move', actorId: actor.id, destination: shortMove(actor) }, resolver)).rejects.toThrow(/resource|energy|afford/i);
    expect(runtime).toEqual(beforeLow);

    runtime = fixture({ resourceCosts: { move: [{ statId: 'guard', amount: 2 }] } });
    const second = pair(runtime);
    runtime.setup.units.find(unit => unit.id === second.actor.id)!.stats.guard = 6;
    runtime = validateBattleRuntime(runtime);
    const beforeFloor = structuredClone(runtime);
    await expect(executeBattleAction(runtime, { type: 'move', actorId: second.actor.id, destination: shortMove(second.actor) }, resolver)).rejects.toThrow(/resource|guard|afford/i);
    expect(runtime).toEqual(beforeFloor);
  });

  it('charges a reaction resource separately from ranged AP and rejects unaffordable reactions immutably', async () => {
    let runtime = fixture({ reactions: { afterMove: false, afterAttack: true, perUnitPerRound: 1 } });
    const { actor, target } = pair(runtime);
    runtime = await executeBattleAction(runtime, { type: 'attack', actorId: actor.id, targetId: target.id, mode: 'ranged' }, resolver);
    expect(reactionCandidates(runtime)[0]).toBe(target.id);
    const targetUnit = runtime.setup.units.find(unit => unit.id === target.id)!;
    targetUnit.stats.focus = 0;
    const before = structuredClone(runtime);
    await expect(executeBattleAction(runtime, { type: 'react', actorId: target.id }, resolver)).rejects.toThrow(/resource|focus|afford/i);
    expect(runtime).toEqual(before);
    targetUnit.stats.focus = 2;
    runtime = validateBattleRuntime(runtime);
    const reacted = await executeBattleAction(runtime, { type: 'react', actorId: target.id }, resolver);
    expect(reacted.setup.units.find(unit => unit.id === target.id)!.stats.focus).toBe(1);
    expect(reacted.actions[actor.id]).toBe(runtime.actions[actor.id]);
  });

  it('rejects health, unknown, duplicate, fractional, and overlong resource configurations', () => {
    const base = fixture();
    const cases = [
      { move: [{ statId: 'health', amount: 1 }] },
      { move: [{ statId: 'missing', amount: 1 }] },
      { move: [{ statId: 'energy', amount: 1 }, { statId: 'energy', amount: 2 }] },
      { move: [{ statId: 'energy', amount: 1.5 }] },
      { move: Array.from({ length: 17 }, () => ({ statId: 'energy', amount: 1 })) },
    ];
    for (const resourceCosts of cases) expect(() => validateBattleRuntime({ ...structuredClone(base), rules: { ...base.rules, resourceCosts } } as any)).toThrow(/resource|cost|stat/i);
  });

  it('treats a configured zero cost as a true no-op for a negative allowed stat', async () => {
    const setup = battleExample();
    setup.content.stats.push({ id: 'morale', name: 'Morale', min: -10, max: 10 });
    for (const profile of setup.content.profiles) profile.stats.morale = -3;
    for (const unit of setup.units) { unit.stats.morale = -3; unit.profileSnapshot.stats.morale = -3; }
    let runtime = startBattle(setup, { ...defaultBattleRules(setup), resourceCosts: { ranged: [{ statId: 'morale', amount: 0 }] } }, 30);
    const { actor, target } = pair(runtime);
    runtime = await executeBattleAction(runtime, { type: 'attack', actorId: actor.id, targetId: target.id, mode: 'ranged' }, resolver);
    const morale = runtime.setup.units.find(unit => unit.id === actor.id)!.stats.morale;
    expect(morale).toBe(-3);
    expect(Number.isFinite(morale)).toBe(true);
  });
});
