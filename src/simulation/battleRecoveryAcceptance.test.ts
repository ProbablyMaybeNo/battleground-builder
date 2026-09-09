import { describe, expect, it } from 'vitest';
import { battleExample } from './battleExample';
import { activationCandidates } from './battleActivations';
import { defaultBattleRules, executeBattleAction, pauseBattle, resumeBattle, startBattle, validateBattleRuntime } from './battleRuntime';
import type { BattleRuntime } from './battleRuntimeTypes';

const resolver = async () => ({
  schema: 'nexus.check_run' as const, version: 1 as const,
  engine: { name: 'recovery-acceptance', version: '1', source_hash: 'recovery-acceptance' }, seed: 1,
  initial_state: { score: 1, successes: 1 }, commands: [], events: [], final_state: { score: 1, successes: 1 },
  board_hash: 'recovery', board_counts: { structures: 0, elements: 0, markers: 0 },
  result: { rolls: [6], kept: [6], score: 1, success: true, margin: 1, audit: {} },
});

function fixture(mode: 'team'|'alternating-unit'|'alternating-squad'|'initiative-unit' = 'team'): BattleRuntime {
  const setup = battleExample();
  setup.content.stats.push({ id: 'energy', name: 'Energy', min: 0, max: 20 });
  for (const profile of setup.content.profiles) profile.stats.energy = 2;
  for (const unit of setup.units) { unit.stats.energy = 2; unit.profileSnapshot.stats.energy = 2; }
  if (mode === 'alternating-squad') {
    for (const team of setup.content.teams) {
      const squadId = `${team.id}-recovery-squad`;
      team.squads = [{ id: squadId, name: squadId, coherency: null }];
      for (const member of team.units) member.squadId = squadId;
      for (const unit of setup.units.filter(unit => unit.teamId === team.id)) unit.squadId = squadId;
    }
  }
  if (mode === 'initiative-unit') {
    setup.content.stats.push({ id: 'initiative', name: 'Initiative', min: 0, max: 20 });
    for (const profile of setup.content.profiles) profile.stats.initiative = 1;
    for (const unit of setup.units) { unit.stats.initiative = 1; unit.profileSnapshot.stats.initiative = 1; }
  }
  const rules = { ...defaultBattleRules(setup), turnMode: mode, actionStatId: 'energy', resourceRecovery: [{ statId: 'energy', amount: 3, cap: 5 }], ...(mode === 'initiative-unit' ? { initiativeStatId: 'initiative', initiativeDirection: 'highest' as const } : {}) } as any;
  return startBattle(setup, rules, 41);
}

async function advanceRound(runtime: BattleRuntime): Promise<BattleRuntime> {
  if (!runtime.activation) {
    runtime = await executeBattleAction(runtime, { type: 'endTurn' }, resolver);
    return executeBattleAction(runtime, { type: 'endTurn' }, resolver);
  }
  const round = runtime.round;
  while (runtime.round === round && runtime.status === 'playing') {
    const id = activationCandidates(runtime)[0];
    if (!id) break;
    runtime = await executeBattleAction(runtime, { type: 'activate', actorId: id }, resolver);
    runtime = await executeBattleAction(runtime, { type: 'endTurn' }, resolver);
  }
  return runtime;
}

describe('Batch 10 resource recovery acceptance', () => {
  it.each(['team', 'alternating-unit', 'alternating-squad', 'initiative-unit'] as const)('recovers at round 2 before the next grant in %s mode', async mode => {
    let runtime = fixture(mode);
    expect(runtime.round).toBe(1);
    expect(runtime.setup.units.every(unit => unit.stats.energy === 2)).toBe(true);
    runtime = await advanceRound(runtime);
    expect(runtime.round).toBeGreaterThanOrEqual(2);
    expect(runtime.setup.units.filter(unit => unit.position).every(unit => unit.stats.energy === 5)).toBe(true);
    if (runtime.activation) {
      const id = activationCandidates(runtime)[0];
      runtime = await executeBattleAction(runtime, { type: 'activate', actorId: id }, resolver);
      expect(runtime.actions[id]).toBe(5);
    } else {
      const active = runtime.setup.units.find(unit => unit.teamId === runtime.teamOrder[runtime.turnIndex] && unit.position)!;
      expect(runtime.actions[active.id]).toBe(5);
    }
  });

  it('does not recover merely because a team turn or activation starts', async () => {
    let runtime = fixture('team');
    runtime = await executeBattleAction(runtime, { type: 'endTurn' }, resolver);
    expect(runtime.setup.units.every(unit => unit.stats.energy === 2)).toBe(true);
    runtime = fixture('alternating-unit');
    const id = activationCandidates(runtime)[0];
    runtime = await executeBattleAction(runtime, { type: 'activate', actorId: id }, resolver);
    expect(runtime.setup.units.every(unit => unit.stats.energy === 2)).toBe(true);
  });

  it('respects caps, minimums, dead units, and above-cap values without first-round recovery', async () => {
    let runtime = fixture('team');
    const above = runtime.setup.units[0]; above.stats.energy = 8;
    const dead = runtime.setup.units[1]; dead.stats.energy = 1; dead.stats.health = 0; dead.position = null; runtime.eliminated.push(dead.id);
    runtime = validateBattleRuntime(runtime);
    expect(runtime.setup.units[0].stats.energy).toBe(8);
    expect(runtime.setup.units[1].stats.energy).toBe(1);
    runtime = await advanceRound(runtime);
    expect(runtime.setup.units[0].stats.energy).toBe(8);
    expect(runtime.setup.units[1].stats.energy).toBe(1);
  });

  it('does not recover on pause/resume or finished battles and preserves saved state exactly', async () => {
    let runtime = fixture('team');
    const paused = resumeBattle(pauseBattle(runtime));
    expect(paused.setup.units.every(unit => unit.stats.energy === 2)).toBe(true);
    runtime = await advanceRound(paused);
    const saved = validateBattleRuntime(JSON.parse(JSON.stringify(runtime)));
    expect(saved).toEqual(runtime);
    const finished = { ...saved, status: 'finished' as const, winner: saved.teamOrder[0] };
    expect(() => validateBattleRuntime(finished)).not.toThrow();
  });

  it('does not recover when the final transition exceeds the round limit', async () => {
    let runtime = fixture('team');
    runtime.rules.roundLimit = 1;
    const actor = runtime.setup.units.find(unit => unit.teamId === runtime.teamOrder[runtime.turnIndex])!;
    actor.stats.energy = 1;
    runtime = validateBattleRuntime(runtime);
    runtime = await executeBattleAction(runtime, { type: 'endTurn' }, resolver);
    runtime = await executeBattleAction(runtime, { type: 'endTurn' }, resolver);
    expect(runtime.status).toBe('finished');
    expect(runtime.round).toBe(2);
    expect(runtime.setup.units.find(unit => unit.id === actor.id)!.stats.energy).toBe(1);
  });

  it('rejects malformed recovery settings and excludes health, duplicates, unknown stats, and invalid caps', () => {
    const base = fixture();
    const cases = [
      [{ statId: 'health', amount: 1, cap: 2 }],
      [{ statId: 'missing', amount: 1, cap: 2 }],
      [{ statId: 'energy', amount: 1, cap: 2 }, { statId: 'energy', amount: 2, cap: 3 }],
      [{ statId: 'energy', amount: 0, cap: 2 }],
      [{ statId: 'energy', amount: 1.5, cap: 2 }],
      [{ statId: 'energy', amount: 1, cap: -1 }],
      [{ statId: 'energy', amount: 1, cap: 21 }],
      Array.from({ length: 17 }, () => ({ statId: 'energy', amount: 1, cap: 2 })),
    ];
    for (const resourceRecovery of cases) expect(() => validateBattleRuntime({ ...structuredClone(base), rules: { ...base.rules, resourceRecovery } } as any)).toThrow(/recovery|resource|stat|cap/i);
  });
});
