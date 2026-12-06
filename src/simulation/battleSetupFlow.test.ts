import { describe, expect, it } from 'vitest';
import { battleExample } from './battleExample';
import { battleRules, inheritedRules, markerText, nextReserve, placementItems, readiness, relativeLuminance, reserveList, ringStyle, rosterLook, selectedTeams, suggestedStep, unitNumbers, type BattleChoices } from './battleSetupFlow';
import { setupFromTeams } from './deployment';
import { parseGameSystem } from './gameSystem';
import { defaultMechanic } from './mechanics';
import { TEAM_PRESET_COLORS } from './rosterIdentity';

const none: BattleChoices = { overrides: {}, attackId: '', hackId: '', objectiveId: null, objectivePoints: null };
const system = parseGameSystem(null);
const ready = () => battleExample();
const unplaced = () => { const example = battleExample(); return setupFromTeams(example.board, example.content, example.teamIds); };

describe('team selection', () => {
  const teams = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  it('preselects only when exactly two teams exist', () => {
    expect(selectedTeams(teams, null)).toEqual([]);
    expect(selectedTeams(teams.slice(0, 2), null)).toEqual(['a', 'b']);
    expect(selectedTeams(teams.slice(0, 1), null)).toEqual([]);
  });
  it('keeps the user choice, dropping teams that no longer exist', () => {
    expect(selectedTeams(teams.slice(0, 2), [])).toEqual([]);
    expect(selectedTeams(teams, ['c', 'gone'])).toEqual(['c']);
  });
});

describe('placement order', () => {
  it('finishes a team, then moves to the next, then stops', () => {
    const setup = unplaced();
    const order: string[] = [setup.units[0].id];
    for (;;) {
      setup.units.find(unit => unit.id === order.at(-1))!.position = { x: 1, y: 1, z: 0 };
      const next = nextReserve(setup, order.at(-1)!);
      if (!next) break;
      order.push(next);
    }
    expect(order).toEqual(setup.units.map(unit => unit.id));
  });
  it('wraps to an earlier model of the same team first', () => {
    const setup = unplaced();
    const team = setup.units.filter(unit => unit.teamId === setup.teamIds[0]);
    expect(team.length).toBeGreaterThan(1);
    team.at(-1)!.position = { x: 1, y: 1, z: 0 };
    expect(nextReserve(setup, team.at(-1)!.id)).toBe(team[0].id);
  });
});

describe('roster identity on cards and chips', () => {
  it('uses the roster colour or its preset, a ring per roster and readable text', () => {
    const teams = [{ id: 'a' }, { id: 'b', color: '#102030' }];
    expect(rosterLook(teams, 'a')).toEqual({ color: TEAM_PRESET_COLORS[0], ring: 'solid' });
    expect(rosterLook(teams, 'b')).toEqual({ color: '#102030', ring: 'dashed' });
    expect(ringStyle(4)).toBe('solid');
    expect(markerText('#FFFFFF')).toBe('var(--bg)');
    expect(markerText('#102030')).toBe('var(--text)');
    for (const color of [...TEAM_PRESET_COLORS, '#777777', '#7D40FF']) {
      const light = relativeLuminance(color) + 0.05;
      expect(markerText(color) === 'var(--bg)' ? light / 0.05 : 1.05 / light).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('numbers deployed models from the roster', () => {
    const setup = unplaced();
    setup.content.teams.find(team => team.id === setup.teamIds[0])!.units[0].number = 7;
    const first = setup.units.filter(unit => unit.teamId === setup.teamIds[0]).map(unit => unitNumbers(setup)[unit.id]);
    expect(first[0]).toBe(7);
    expect(new Set(first).size).toBe(first.length);
  });
});

describe('per-battle rules', () => {
  it('applies overrides on top of the game system without touching it or the setup', () => {
    const setup = ready(), before = JSON.stringify(setup);
    const stored = parseGameSystem(JSON.stringify({ version: 1, rules: { moveAllowance: 9 } }));
    expect(battleRules(setup, stored, none, []).moveAllowance).toBe(9);
    const mechanic = { ...defaultMechanic(), id: 'chosen', name: 'Chosen' };
    const rules = battleRules(setup, stored, { ...none, overrides: { moveAllowance: 3, roundLimit: 2 }, attackId: 'chosen', objectiveId: 'demo-objective', objectivePoints: 4 }, [mechanic]);
    expect([rules.moveAllowance, rules.roundLimit, rules.attack.name, rules.objectiveId, rules.objectivePoints]).toEqual([3, 2, 'Chosen', 'demo-objective', 4]);
    expect(inheritedRules(setup, stored).moveAllowance).toBe(9);
    expect(JSON.stringify(setup)).toBe(before);
  });
  it('ignores a missing mechanic or objective', () => {
    const rules = battleRules(ready(), system, { ...none, attackId: 'gone', objectiveId: 'gone' }, []);
    expect(rules.objectiveId).toBeNull();
    expect(rules.attack.name).toBe(inheritedRules(ready(), system).attack.name);
  });
});

describe('readiness', () => {
  it('counts placement, names what is left and links to Deploy', () => {
    const setup = unplaced();
    const [item] = placementItems(setup);
    expect(item).toMatchObject({ ready: false, fix: 'deploy' });
    expect(item.text).toMatch(new RegExp(`^0 of ${setup.units.length} models placed · Place `));
    expect(placementItems(setup, new Set(setup.units.map(unit => unit.id)))[0].text).toBe('No models are selected for deployment');
  });
  it('is all ready for a deployed example, and points each gap at its step', () => {
    const setup = ready();
    expect(readiness(setup, inheritedRules(setup, system)).filter(item => !item.ready)).toEqual([]);
    const rules = { ...inheritedRules(setup, system), healthStatId: '', turnMode: 'initiative-unit' as const };
    expect(readiness(setup, rules).filter(item => !item.ready).map(item => [item.id, item.fix])).toEqual([['health', 'rules'], ['initiative', 'rules']]);
  });
  it('needs two teams', () => {
    const example = battleExample();
    const setup = setupFromTeams(example.board, example.content, [example.teamIds[0]]);
    expect(readiness(setup, inheritedRules(setup, system))[0]).toMatchObject({ id: 'teams', ready: false, fix: 'teams' });
  });
  it('groups reserve names', () => {
    const setup = unplaced();
    expect(reserveList([setup.units[0], setup.units[0]])).toBe(`${setup.units[0].profileSnapshot.name} ×2`);
  });
});

describe('the step a setup reopens on', () => {
  it('is Deploy while models wait, Review once everything is ready, Rules when a rule is missing', () => {
    expect(suggestedStep(unplaced(), system)).toBe('deploy');
    expect(suggestedStep(ready(), system)).toBe('review');
    const stored = parseGameSystem(JSON.stringify({ version: 1, rules: { turnMode: 'initiative-unit' } }));
    expect(suggestedStep(ready(), stored)).toBe('rules');
  });
});
