import { describe, expect, it } from 'vitest';
import { battleExample } from './battleExample';
import { defaultBattleRules, executeBattleAction, startBattle, validateBattleRuntime } from './battleRuntime';
import { activationCandidates } from './battleActivations';
import { setupFromTeams } from './deployment';
import { defaultSpatialConfig } from './spatialGeometry';
import type { BattleRuntime } from './battleRuntimeTypes';
import type { CheckRun } from './mechanics';

const result = (success = true): CheckRun => ({
  schema: 'nexus.check_run', version: 1,
  engine: { name: 'batch6-acceptance', version: '1', source_hash: 'batch6-acceptance' },
  seed: 1, initial_state: { score: 1, successes: success ? 1 : 0 }, commands: [], events: [],
  final_state: { score: 1, successes: success ? 1 : 0 }, board_hash: 'batch6',
  board_counts: { structures: 0, elements: 0, markers: 0 },
  result: { rolls: [1], kept: [1], score: 1, success, margin: success ? 1 : -1, audit: {} },
});

const rulesWith = (setup: ReturnType<typeof battleExample>, patch: Record<string, unknown> = {}) => ({
  ...defaultBattleRules(setup), actionStatId: 'ap', ...patch,
});

function setupWithAp(): ReturnType<typeof battleExample> {
  const source = battleExample();
  source.content.stats.push({ id: 'ap', name: 'Action points', min: 0, max: 20 });
  const profiles = source.content.profiles;
  const variants = profiles.flatMap((profile, teamIndex) => {
    profile.stats.ap = teamIndex === 0 ? 2 : 1;
    const elite = structuredClone(profile);
    elite.id = `${profile.id}-elite`;
    elite.name = `${profile.name} elite`;
    elite.stats.ap = teamIndex === 0 ? 5 : 4;
    profiles.push(elite);
    return [profile, elite];
  });
  source.content.teams.forEach((team, index) => {
    const base = variants[index * 2], elite = variants[index * 2 + 1];
    team.units = [{ profileId: base.id, quantity: 1 }, { profileId: elite.id, quantity: 1 }];
  });
  const setup = setupFromTeams(source.board, source.content, source.teamIds);
  const positions = [{ x: 5, y: 7, z: 0 }, { x: 5, y: 9, z: 0 }, { x: 11, y: 7, z: 0 }, { x: 11, y: 9, z: 0 }];
  setup.units.forEach((unit, index) => { unit.position = positions[index]; });
  setup.spatial = defaultSpatialConfig(source.board);
  return setup;
}

function currentUnits(runtime: BattleRuntime) {
  return runtime.setup.units.filter(unit => unit.teamId === runtime.teamOrder[runtime.turnIndex]);
}

describe('Batch 6 battle economy acceptance', () => {
  it.each(['team', 'alternating-unit', 'alternating-squad'] as const)(
    'grants unequal live stat budgets in %s mode', async mode => {
      const setup = setupWithAp();
      if (mode === 'alternating-squad') {
        for (const team of setup.content.teams) {
          const squadId = `${team.id}-squad`;
          team.squads = [{ id: squadId, name: squadId, coherency: null }];
          team.units.forEach(member => { member.squadId = squadId; });
          setup.units.filter(unit => unit.teamId === team.id).forEach(unit => { unit.squadId = squadId; });
        }
      }
      const runtime = startBattle(setup, rulesWith(setup, { turnMode: mode }), 6);
      if (mode === 'team') {
        expect(currentUnits(runtime).map(unit => runtime.actions[unit.id])).toEqual([2, 5]);
      } else {
        expect(Object.values(runtime.actions).every(value => value === 0)).toBe(true);
        const first = activationCandidates(runtime)[0];
        const active = await executeBattleAction(runtime, { type: 'activate', actorId: first }, async () => result());
        const group = active.activation!.unitIds;
        expect(group.map(id => active.actions[id])).toEqual(group.map(id => active.setup.units.find(unit => unit.id === id)!.stats.ap));
      }
    },
  );

  it('supports legacy fixed budgets and zero-budget activation/end progress', async () => {
    const setup = setupWithAp();
    const rules = { ...defaultBattleRules(setup), actionsPerUnit: 3, actionStatId: null } as any;
    const runtime = startBattle(setup, rules, 7);
    expect(currentUnits(runtime).map(unit => runtime.actions[unit.id])).toEqual([3, 3]);
    delete (runtime as any).actionLimits;
    const legacyReload = validateBattleRuntime(JSON.parse(JSON.stringify(runtime)));
    const legacyEnded = await executeBattleAction(legacyReload, { type: 'endTurn' }, async () => result());
    expect(currentUnits(legacyEnded).every(unit => legacyEnded.actions[unit.id] === 3)).toBe(true);

    setup.units.forEach(unit => { unit.stats.ap = 0; unit.profileSnapshot.stats.ap = 0; });
    setup.content.profiles.forEach(profile => { profile.stats.ap = 0; });
    const legacyAlternating = startBattle(setup, { ...rules, turnMode: 'alternating-unit', actionStatId: null } as any, 8);
    delete (legacyAlternating as any).actionLimits;
    const legacyAlternatingReload = validateBattleRuntime(JSON.parse(JSON.stringify(legacyAlternating)));
    const legacyActor = activationCandidates(legacyAlternatingReload)[0];
    const legacyActive = await executeBattleAction(legacyAlternatingReload, { type: 'activate', actorId: legacyActor }, async () => result());
    await executeBattleAction(legacyActive, { type: 'endTurn' }, async () => result());

    const checked = startBattle(setup, { ...rules, turnMode: 'alternating-unit', actionsPerUnit: 1, actionStatId: 'ap' } as any, 8);
    const alternatingReload = validateBattleRuntime(JSON.parse(JSON.stringify(checked)));
    const actor = activationCandidates(alternatingReload)[0];
    const active = await executeBattleAction(alternatingReload, { type: 'activate', actorId: actor }, async () => result());
    expect(active.actions[actor]).toBe(0);
    const ended = await executeBattleAction(active, { type: 'endTurn' }, async () => result());
    expect(ended.activation?.completed).toContain(actor);
  });

  it('samples equipment bonuses, clamps and floors budgets, and persists grants across saves', async () => {
    const setup = setupWithAp();
    setup.content.equipment = [{ id: 'battery', name: 'Battery', kind: 'equipment', slot: '', slotCost: 0, cost: 0,
      requiredTags: [], statModifiers: { ap: 1.75 }, notes: '' }];
    setup.content.profiles.forEach(profile => { profile.loadout = [{ equipmentId: 'battery', quantity: 1 }]; });
    setup.units.forEach(unit => { unit.profileSnapshot.loadout = [{ equipmentId: 'battery', quantity: 1 }]; });
    const rules = rulesWith(setup, { turnMode: 'alternating-unit' });
    let runtime = startBattle(setup, rules, 9);
    const actor = activationCandidates(runtime)[0];
    runtime = await executeBattleAction(runtime, { type: 'activate', actorId: actor }, async () => result());
    expect(runtime.actions[actor]).toBe(Math.floor(runtime.setup.units.find(unit => unit.id === actor)!.stats.ap + 1.75));
    const granted = runtime.actions[actor];
    const saved = validateBattleRuntime(JSON.parse(JSON.stringify(runtime)));
    const savedUnit = saved.setup.units.find(unit => unit.id === actor)!;
    savedUnit.stats.ap = 0;
    expect(validateBattleRuntime(JSON.parse(JSON.stringify(saved))).actions[actor]).toBe(granted);

    const high = setupWithAp();
    high.content.stats.find(stat => stat.id === 'ap')!.max = 5000;
    high.units.forEach(unit => {
      unit.stats.ap = 1501;
      unit.profileSnapshot.stats.ap = 1501;
      high.content.profiles.find(profile => profile.id === unit.profileId)!.stats.ap = 1501;
    });
    const highRuntime = startBattle(high, rulesWith(high, { turnMode: 'alternating-unit' }), 91);
    const highActor = activationCandidates(highRuntime)[0];
    const highActive = await executeBattleAction(highRuntime, { type: 'activate', actorId: highActor }, async () => result());
    expect(highActive.actions[highActor]).toBe(1000);

    const low = setupWithAp();
    low.content.equipment = [{ id: 'drain', name: 'Drain', kind: 'equipment', slot: '', slotCost: 0, cost: 0,
      requiredTags: [], statModifiers: { ap: -10 }, notes: '' }];
    low.content.profiles.forEach(profile => { profile.loadout = [{ equipmentId: 'drain', quantity: 1 }]; });
    low.units.forEach(unit => { unit.profileSnapshot.loadout = [{ equipmentId: 'drain', quantity: 1 }]; });
    const lowRuntime = startBattle(low, rulesWith(low, { turnMode: 'alternating-unit' }), 92);
    const lowActor = activationCandidates(lowRuntime)[0];
    const lowActive = await executeBattleAction(lowRuntime, { type: 'activate', actorId: lowActor }, async () => result());
    expect(lowActive.actions[lowActor]).toBe(0);
  });

  it('charges configured costs exactly, including failed checks, and avoids resolver calls on illegal actions', async () => {
    const setup = setupWithAp();
    const rules = rulesWith(setup, { actionCosts: { ranged: 2, melee: 3, interact: 4, capture: 5, demolish: 6, hack: 7, move: 8 } });
    const runtime = startBattle(setup, rules, 10);
    const actor = currentUnits(runtime)[0], target = runtime.setup.units.find(unit => unit.teamId !== actor.teamId)!;
    let calls = 0;
    const failed = await executeBattleAction(runtime, { type: 'attack', actorId: actor.id, targetId: target.id, mode: 'ranged' }, async () => { calls += 1; return result(false); });
    expect(calls).toBe(1);
    expect(failed.actions[actor.id]).toBe(0);
    expect(failed.events.at(-1)?.check?.result.success).toBe(false);

    const before = structuredClone(failed);
    await expect(executeBattleAction(failed, { type: 'attack', actorId: actor.id, targetId: target.id, mode: 'ranged' }, async () => { calls += 1; return result(); })).rejects.toThrow(/action|afford|remaining/i);
    expect(calls).toBe(1);
    expect(failed).toEqual(before);
  });

  it('retains a current activation grant after a stat decrease and recomputes the next grant', async () => {
    const setup = setupWithAp();
    let runtime = startBattle(setup, rulesWith(setup, { turnMode: 'alternating-unit' }), 11);
    const actor = activationCandidates(runtime)[0];
    runtime = await executeBattleAction(runtime, { type: 'activate', actorId: actor }, async () => result());
    const grant = runtime.actions[actor];
    const unit = runtime.setup.units.find(candidate => candidate.id === actor)!;
    unit.stats.ap = 0;
    runtime = validateBattleRuntime(JSON.parse(JSON.stringify(runtime)));
    expect(runtime.actions[actor]).toBe(grant);
    runtime = await executeBattleAction(runtime, { type: 'endTurn' }, async () => result());
    for (let guard = 0; guard < runtime.setup.units.length * 2 && !activationCandidates(runtime).includes(actor); guard += 1) {
      const other = activationCandidates(runtime)[0];
      runtime = await executeBattleAction(runtime, { type: 'activate', actorId: other }, async () => result());
      runtime = await executeBattleAction(runtime, { type: 'endTurn' }, async () => result());
    }
    expect(activationCandidates(runtime)).toContain(actor);
    const again = await executeBattleAction(runtime, { type: 'activate', actorId: actor }, async () => result());
    expect(again.actions[actor]).toBe(0);
  });

  it('rejects malformed economy references, costs, and persisted limits', () => {
    const setup = setupWithAp();
    const base = startBattle(setup, rulesWith(setup), 12);
    const cases = [
      { ...base, rules: { ...base.rules, actionStatId: 'missing' } },
      { ...base, rules: { ...base.rules, actionCosts: { ranged: 0 } } },
      { ...base, rules: { ...base.rules, actionCosts: { ranged: 1.5 } } },
      { ...base, rules: { ...base.rules, actionCosts: null } },
      { ...base, rules: { ...base.rules, actionCosts: { unknown: 1 } } },
      { ...base, rules: { ...base.rules, actionCosts: { ranged: Number.NaN } } },
      { ...base, rules: { ...base.rules, actionCosts: { ranged: Number.POSITIVE_INFINITY } } },
      { ...base, actionLimits: { ...((base as any).actionLimits ?? {}), unknown: 1 } },
      { ...base, actionLimits: { ...((base as any).actionLimits ?? {}), [base.setup.units[0].id]: undefined } },
      { ...base, actionLimits: { ...((base as any).actionLimits ?? {}), [base.setup.units[0].id]: -1 } },
      { ...base, actionLimits: { ...((base as any).actionLimits ?? {}), [base.setup.units[0].id]: 1001 } },
    ];
    for (const candidate of cases) expect(() => validateBattleRuntime(candidate as any)).toThrow();
  });
});
