import { describe, expect, it } from 'vitest';
import { defaultBattleRules } from './battleRuntime';
import { setupFromTeams } from './deployment';
import { sampleBoard } from '../domain/model';
import { testLibrary } from './testContent';
import { applyGameSystem, changedRules, defaultPackage, packageForSetup, parseGameSystem } from './gameSystem';

const library = testLibrary();
const setup = () => setupFromTeams(sampleBoard(), library, library.teams.map(team => team.id));

describe('game system', () => {
  it('falls back to defaults for missing or bad stored values', () => {
    for (const raw of [null, '{bad', '{"version":2}', '[]']) expect(parseGameSystem(raw)).toEqual({ version: 1, rules: {} });
    expect(parseGameSystem(JSON.stringify({ version: 1, rules: { moveAllowance: 'far', turnMode: 'x', rangedRange: 18, other: 1 } })).rules).toEqual({ rangedRange: 18 });
  });

  it('applies stored rules over the defaults and ignores stats a battle lacks', () => {
    const base = defaultBattleRules(setup());
    const rules = applyGameSystem(base, { version: 1, rules: { moveAllowance: 9, healthStatId: 'gone', armorStatId: 'example.stat.armor', initiativeStatId: 'gone', resourceRecovery: [{ statId: 'gone', amount: 1, cap: 2 }] } }, library);
    expect(rules).toMatchObject({ moveAllowance: 9, roundLimit: 6, healthStatId: base.healthStatId, armorStatId: 'example.stat.armor', initiativeStatId: null, resourceRecovery: [] });
  });

  it('stores only what an editor changed', () => {
    const before = defaultBattleRules(setup());
    expect(changedRules({ damage: 2 }, before, { ...before, moveAllowance: 8 })).toEqual({ damage: 2, moveAllowance: 8 });
  });

  it('points a saved package at the battle being set up', () => {
    const pack = defaultPackage(library, sampleBoard());
    const adapted = packageForSetup(pack, setup());
    expect(adapted.system.stats.map(stat => stat.id)).toEqual(library.stats.map(stat => stat.id));
  });
});
