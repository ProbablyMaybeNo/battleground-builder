import { describe, expect, it } from 'vitest';
import { defaultBattleRules } from './battleRuntime';
import { setupFromTeams } from './deployment';
import { sampleBoard } from '../domain/model';
import { testLibrary } from './testContent';
import { applyGameSystem, changedRules, defaultPackage, packageForSetup, parseGameSystem, withAuthoredPackage, withStarterPools, type GameSystem } from './gameSystem';
import { battleExample } from './battleExample';
import { startBattle } from './battleRuntime';
import { secondBattle } from '../testing/secondBattle';
import type { MilestoneConfiguration } from './milestoneDefinitions';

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

  /** What the editor hands back from "Save system". */
  const editorSave = (pack: MilestoneConfiguration): MilestoneConfiguration => ({ ...structuredClone(pack), revision: pack.revision + 1, system: { ...structuredClone(pack.system), revision: pack.system.revision + 1, name: pack.name } });

  it('opens the editor with the starter pools of the battle being set up', () => {
    const deployed = battleExample();
    const pack = defaultPackage(library, sampleBoard(), deployed);
    expect(pack.pools.map(pool => pool.name)).toEqual(['Cyan command', 'Amber command']);
    expect(pack.recovery).toHaveLength(8);
  });

  it('stores nothing for a Save without edits, so the next battle keeps its own starter rules', () => {
    const empty: GameSystem = { version: 1, rules: {} };
    for (const deployed of [battleExample(), null]) {
      const opened = defaultPackage(library, sampleBoard(), deployed);
      expect(withAuthoredPackage(empty, opened, editorSave(opened))).toBe(empty);
    }
    const stored: GameSystem = { ...empty, package: defaultPackage(library, sampleBoard(), battleExample()) };
    expect(withAuthoredPackage(stored, stored.package!, editorSave(stored.package!))).toBe(stored);
  });

  it('stores an edited package with its pools', () => {
    const opened = defaultPackage(library, sampleBoard(), battleExample());
    const edited = editorSave(opened);
    edited.pools[0].name = 'Shared command';
    expect(withAuthoredPackage({ version: 1, rules: {} }, opened, edited).package?.pools.map(pool => pool.name)).toEqual(['Shared command', 'Amber command']);
  });

  /** A package edited while the Cyan against Amber battle was deployed. */
  const editedForA = () => {
    const pack = defaultPackage(library, sampleBoard(), battleExample());
    pack.pools[0] = { ...pack.pools[0], name: 'Shared command', initial: 5 };
    return pack;
  };
  /** A different battle, with its own teams and one squad. */
  const battleB = () => {
    const content = structuredClone(library);
    content.teams[0].squads = [{ id: 'squad.b', name: 'Breachers', coherency: 6 }];
    return setupFromTeams(sampleBoard(), content, content.teams.map(team => team.id));
  };

  it('keeps battle B its own pools after the package was edited from setup A', () => {
    const next = battleB();
    const pack = packageForSetup(editedForA(), next);
    const own = defaultPackage(library, sampleBoard(), next);
    for (const pool of own.pools) expect(pack.pools).toContainEqual(pool);
    expect(own.pools.map(pool => pool.name)).toContain('Breachers supply');
    // Setup A's pools stay, with the edit.
    expect(pack.pools.slice(0, 2).map(pool => pool.name)).toEqual(['Shared command', 'Amber command']);
    expect(pack.recovery).toHaveLength(pack.pools.length * 4);
  });

  it('lets a pool the package defines win over the starter, by id or by owner', () => {
    const edited = editedForA();
    expect(withStarterPools(edited, battleExample())).toBe(edited);
    const next = battleB(), teamId = next.teamIds[0];
    edited.pools.push({ id: 'mine', name: 'My pool', scope: 'team', ownerId: teamId, initial: 1, capacity: 1, spendPolicy: 'owner_members' });
    edited.pools.push({ ...edited.pools[0], id: `command:${next.teamIds[1]}`, name: 'Renamed', ownerId: next.teamIds[1], initial: 4 });
    const pack = withStarterPools(edited, next);
    expect(pack.pools.filter(pool => pool.scope === 'team' && pool.ownerId === teamId).map(pool => pool.id)).toEqual(['mine']);
    expect(pack.pools.find(pool => pool.id === `command:${next.teamIds[1]}`)).toMatchObject({ name: 'Renamed', initial: 4 });
    expect(pack.recovery.filter(rule => rule.id.endsWith(`command:${teamId}`))).toEqual([]);
  });

  it('changes nothing without a setup', () => {
    const edited = editedForA(), before = structuredClone(edited);
    expect(withStarterPools(edited, null)).toBe(edited);
    expect(withStarterPools(edited, undefined)).toEqual(before);
  });

  it('starts battle B with the merged package', () => {
    const next = secondBattle();
    const rules = defaultBattleRules(next);
    rules.milestone = packageForSetup(editedForA(), next);
    const runtime = startBattle(next, rules, 42);
    expect(Object.keys(runtime.milestone!.resources.pools)).toEqual(['command:cyan', 'command:amber', 'command:violet', 'command:olive']);
  });
});
