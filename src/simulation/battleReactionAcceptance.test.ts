import { describe, expect, it } from 'vitest';
import { battleExample } from './battleExample';
import { activationCandidates } from './battleActivations';
import { defaultBattleRules, executeBattleAction, pauseBattle, resumeBattle, reactionCandidates, startBattle, validateBattleRuntime } from './battleRuntime';
import type { BattleCheckResolver, BattleRuntime } from './battleRuntimeTypes';

const check = (success = true) => ({
  schema: 'nexus.check_run' as const, version: 1 as const,
  engine: { name: 'reaction-acceptance', version: '1', source_hash: 'reaction-acceptance' },
  seed: 7, initial_state: { score: 1, successes: success ? 1 : 0 }, commands: [], events: [],
  final_state: { score: 1, successes: success ? 1 : 0 }, board_hash: 'reaction',
  board_counts: { structures: 0, elements: 0, markers: 0 },
  result: { rolls: [success ? 6 : 1], kept: [success ? 6 : 1], score: success ? 1 : 0, success, margin: success ? 1 : -1, audit: {} },
});
const resolver: BattleCheckResolver = async () => check(true);
const failingResolver: BattleCheckResolver = async () => check(false);

function fixture(mode: 'team'|'alternating-unit'|'alternating-squad'|'initiative-unit' = 'team'): BattleRuntime {
  const setup = battleExample();
  if (mode === 'alternating-squad') {
    for (const team of setup.content.teams) {
      const squadId = `${team.id}-reaction-squad`;
      team.squads = [{ id: squadId, name: squadId, coherency: null }];
      for (const member of team.units) member.squadId = squadId;
      for (const unit of setup.units.filter(unit => unit.teamId === team.id)) unit.squadId = squadId;
    }
  }
  if (mode === 'initiative-unit') {
    setup.content.stats.push({ id: 'initiative', name: 'Initiative', min: 0, max: 20 });
    for (const profile of setup.content.profiles) profile.stats.initiative = profile.id === 'relay-scout' ? 2 : 1;
    for (const unit of setup.units) { unit.stats.initiative = unit.teamId === 'cyan' ? 2 : 1; unit.profileSnapshot.stats.initiative = unit.stats.initiative; }
  }
  const rules = { ...defaultBattleRules(setup), turnMode: mode, reactions: { afterMove: true, afterAttack: true, perUnitPerRound: 1 }, ...(mode === 'initiative-unit' ? { initiativeStatId: 'initiative', initiativeDirection: 'highest' as const } : {}) };
  return startBattle(setup, rules, 23);
}

function actorAndTarget(runtime: BattleRuntime) {
  const team = runtime.teamOrder[runtime.turnIndex];
  const actor = runtime.setup.units.find(unit => unit.teamId === team && unit.position && !runtime.eliminated.includes(unit.id))!;
  const target = runtime.setup.units.find(unit => unit.teamId !== team && unit.position && !runtime.eliminated.includes(unit.id))!;
  return { actor, target };
}

async function readyForAction(runtime: BattleRuntime): Promise<BattleRuntime> {
  if (runtime.activation) {
    const id = activationCandidates(runtime)[0];
    return executeBattleAction(runtime, { type: 'activate', actorId: id }, resolver);
  }
  return runtime;
}

describe('Batch 8 reaction acceptance', () => {
  it.each(['team', 'alternating-unit', 'alternating-squad', 'initiative-unit'] as const)('opens and resolves an attack reaction in %s mode', async mode => {
    let runtime = await readyForAction(fixture(mode));
    const { actor, target } = actorAndTarget(runtime);
    const beforeAp = runtime.actions[actor.id];
    runtime = await executeBattleAction(runtime, { type: 'attack', actorId: actor.id, targetId: target.id, mode: 'ranged' }, resolver);
    expect(runtime.reaction?.trigger).toBe('attack');
    expect(reactionCandidates(runtime)[0]).toBe(target.id);
    const afterAttackAp = runtime.actions[actor.id];
    runtime = await executeBattleAction(runtime, { type: 'react', actorId: target.id, manualRolls: [6] }, resolver);
    expect(runtime.reaction).toBeUndefined();
    expect(runtime.reactionsUsed?.[target.id]).toBe(1);
    expect(runtime.actions[actor.id]).toBe(afterAttackAp);
    expect(beforeAp - afterAttackAp).toBe(1);
    expect(runtime.events.at(-1)?.action).toMatchObject({ type: 'react', actorId: target.id });
  });

  it('opens a move reaction at the endpoint and keeps normal AP separate', async () => {
    let runtime = await readyForAction(fixture('team'));
    const { actor } = actorAndTarget(runtime);
    const before = runtime.actions[actor.id];
    runtime = await executeBattleAction(runtime, { type: 'move', actorId: actor.id, destination: { x: 7, y: 7, z: 0 } }, resolver);
    expect(runtime.reaction?.trigger).toBe('move');
    const responders = reactionCandidates(runtime);
    expect(responders.length).toBeGreaterThan(0);
    const afterMove = runtime.actions[actor.id];
    for (const responder of responders) runtime = await executeBattleAction(runtime, { type: 'passReaction', actorId: responder }, resolver);
    expect(runtime.reaction).toBeUndefined();
    expect(runtime.actions[actor.id]).toBe(before - 1);
    expect(runtime.actions[actor.id]).toBe(afterMove);
  });

  it('queues every eligible move responder in deterministic order and advances through pass choices', async () => {
    let runtime = await readyForAction(fixture('team'));
    const { actor } = actorAndTarget(runtime);
    const responders = runtime.setup.units.filter(unit => unit.teamId !== actor.teamId).map(unit => unit.id);
    runtime = await executeBattleAction(runtime, { type: 'move', actorId: actor.id, destination: { x: 7, y: 7, z: 0 } }, resolver);
    expect(runtime.reaction?.eligible.length).toBeGreaterThanOrEqual(2);
    expect(runtime.reaction?.eligible).toEqual(responders);
    const first = reactionCandidates(runtime)[0];
    runtime = await executeBattleAction(runtime, { type: 'passReaction', actorId: first }, resolver);
    expect(reactionCandidates(runtime)[0]).toBe(responders[1]);
    runtime = await executeBattleAction(runtime, { type: 'passReaction', actorId: responders[1] }, resolver);
    expect(runtime.reaction).toBeUndefined();
  });

  it('blocks ordinary actions, preserves invalid responses, and survives pause/save/resume', async () => {
    let runtime = await readyForAction(fixture('team'));
    const { actor, target } = actorAndTarget(runtime);
    runtime = await executeBattleAction(runtime, { type: 'attack', actorId: actor.id, targetId: target.id, mode: 'ranged' }, resolver);
    const before = structuredClone(runtime);
    await expect(executeBattleAction(runtime, { type: 'endTurn' }, resolver)).rejects.toThrow(/reaction|respond|pending/i);
    expect(runtime).toEqual(before);
    await expect(executeBattleAction(runtime, { type: 'passReaction', actorId: actor.id }, resolver)).rejects.toThrow(/reaction|eligible|turn/i);
    expect(runtime).toEqual(before);
    const resumed = resumeBattle(pauseBattle(validateBattleRuntime(JSON.parse(JSON.stringify(runtime)))));
    expect(resumed.reaction).toEqual(runtime.reaction);
    const done = await executeBattleAction(resumed, { type: 'passReaction', actorId: target.id }, resolver);
    expect(done.reaction).toBeUndefined();
  });

  it('counts failed reactions against quota, resets quota by round, and validates settings/state', async () => {
    let runtime = await readyForAction(fixture('team'));
    const { actor, target } = actorAndTarget(runtime);
    runtime = await executeBattleAction(runtime, { type: 'attack', actorId: actor.id, targetId: target.id, mode: 'ranged' }, resolver);
    runtime = await executeBattleAction(runtime, { type: 'react', actorId: target.id }, failingResolver);
    expect(runtime.reactionsUsed?.[target.id]).toBe(1);
    const trigger = runtime.setup.units.find(unit => unit.id === actor.id)!;
    trigger.stats.health = 1;
    const killed = await executeBattleAction(runtime, { type: 'attack', actorId: actor.id, targetId: target.id, mode: 'ranged' }, resolver).catch(() => runtime);
    if (killed.reaction) {
      const casualty = await executeBattleAction(killed, { type: 'react', actorId: target.id }, resolver);
      expect(casualty.eliminated).toContain(actor.id);
      expect(casualty.reaction).toBeUndefined();
    }
    let next = await executeBattleAction(runtime, { type: 'endTurn' }, resolver);
    next = await executeBattleAction(next, { type: 'endTurn' }, resolver);
    expect(next.round).toBeGreaterThan(runtime.round);
    expect(next.reactionsUsed?.[target.id]).toBe(0);
    const tampered = structuredClone(runtime);
    tampered.rules.reactions = { afterMove: true, afterAttack: true, perUnitPerRound: 0 };
    expect(() => validateBattleRuntime(tampered)).toThrow(/reaction|quota|limit/i);
    const corrupt = structuredClone(runtime);
    corrupt.reaction = { triggerActorId: actor.id, trigger: 'attack', eligible: [target.id, target.id], index: 0 };
    expect(() => validateBattleRuntime(corrupt)).toThrow(/reaction|duplicate|eligible/i);
  });
});
