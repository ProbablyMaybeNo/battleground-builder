import { describe, expect, it } from 'vitest';
import { battleExample } from './battleExample';
import { defaultBattleRules, executeBattleAction, startBattle, validateBattleRuntime } from './battleRuntime';
import type { CheckRun } from './mechanics';
import { activationCandidates, canUnitAct } from './battleActivations';

const check = (success: boolean): CheckRun => ({ schema: 'nexus.check_run', version: 1,
  engine: { name: 'test', version: '1', source_hash: 'test' }, seed: 1, initial_state: { score: 1, successes: success ? 1 : 0 },
  commands: [], events: [], final_state: { score: 1, successes: success ? 1 : 0 },
  result: { rolls: [1], kept: [1], score: 1, success, margin: success ? 1 : -1, audit: {} }, board_hash: 'test', board_counts: { structures: 0, elements: 0, markers: 0 } });

describe('battle runtime', () => {
  it('starts with seeded whole-team budgets and round trips through strict validation', () => {
    const setup = battleExample(); const runtime = startBattle(setup, defaultBattleRules(setup), 42);
    expect(runtime.teamOrder).toHaveLength(2);
    expect(Object.values(runtime.actions).filter(x => x > 0)).toHaveLength(2);
    expect(validateBattleRuntime(JSON.parse(JSON.stringify(runtime)))).toEqual(runtime);
  });

  it('keeps the original runtime unchanged when a check fails', async () => {
    const setup = battleExample(); const runtime = startBattle(setup, defaultBattleRules(setup), 42); const before = JSON.stringify(runtime);
    const actor = runtime.setup.units.find(u => u.teamId === runtime.teamOrder[0])!;
    const failed = await executeBattleAction(runtime, { type: 'hack', actorId: actor.id, terrainId: 'demo-terminal', manualRolls: [1] }, async () => check(false));
    expect(failed.actions[actor.id]).toBe(runtime.actions[actor.id] - 1);
    expect(failed.events.at(-1)?.details.join(' ')).toMatch(/action spent/);
    expect(JSON.stringify(runtime)).toBe(before);
  });

  it('alternates complete team turns and refreshes only the active team', async () => {
    const setup = battleExample(); const runtime = startBattle(setup, defaultBattleRules(setup), 42); const first = runtime.teamOrder[0];
    const next = await executeBattleAction(runtime, { type: 'endTurn' }, async () => check(true));
    expect(next.teamOrder[next.turnIndex]).not.toBe(first);
    expect(next.setup.units.filter(u => u.teamId === next.teamOrder[next.turnIndex]).every(u => next.actions[u.id] > 0)).toBe(true);
  });

  it('runs alternating unit activations with zero budgets until selection', async () => {
    const setup = battleExample(); const rules = { ...defaultBattleRules(setup), turnMode: 'alternating-unit' as const };
    const runtime = startBattle(setup, rules, 42);
    expect(Object.values(runtime.actions).every(value => value === 0)).toBe(true);
    const id = activationCandidates(runtime)[0]; expect(id).toBeTruthy();
    const active = await executeBattleAction(runtime, { type: 'activate', actorId: id }, async () => check(true));
    expect(canUnitAct(active, id)).toBe(true); expect(active.actions[id]).toBe(rules.actionsPerUnit);
    const ended = await executeBattleAction(active, { type: 'endTurn' }, async () => check(true));
    expect(ended.activation?.unitIds).toEqual([]); expect(ended.activation?.completed).toContain(id);
    expect(() => validateBattleRuntime({ ...ended, activation: { unitIds: [id], completed: [id] } })).toThrow();
  });
});
