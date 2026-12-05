import { describe, expect, it } from 'vitest';
import { defaultBattleRules } from './battleRuntime';
import { battleExample } from './battleExample';
import { duplicateMechanic, mechanicDependants, mechanicMeta, summariseMechanic, type DependencySources } from './mechanicInsight';
import { defaultMechanic, type Mechanic } from './mechanics';
import { defaultMilestoneConfiguration } from './milestoneDefinitions';
import { testLibrary } from './testContent';

const make = (patch: Partial<Mechanic> = {}): Mechanic => ({ ...defaultMechanic(), id: 'm1', ...patch });
const statName = (id: string) => ({ str: 'Strength' })[id] ?? 'a missing stat';

describe('mechanic sentence summary', () => {
  it('describes a summed roll with a stat', () => {
    expect(summariseMechanic(make({ count: 2, target: 8, bindings: [{ source: 'actor', statId: 'str', applyTo: 'modifier', multiplier: 1 }] }), statName))
      .toBe('Roll 2d6, and succeed on 8 or more. Add the acting unit’s Strength to the total.');
  });

  it('describes fixed modifiers, roll-under goals and face rules', () => {
    expect(summariseMechanic(make({ sides: 20, modifier: -2, goal: '<=', target: 9, rerollOnes: true, explodeMax: true, autoFailLowest: true, autoPassHighest: true })))
      .toBe('Roll 1d20, subtract 2, and succeed on 9 or less. Reroll each 1 once. Each 20 adds one more die. A natural 1 always fails. A natural 20 always succeeds.');
  });

  it('describes pools, head-to-head checks and custom rules', () => {
    expect(summariseMechanic(make({ count: 5, mode: 'count_successes', poolThreshold: 5, target: 2 }))).toBe('Roll 5d6; each die of 5 or more is a success. You need 2 successes.');
    expect(summariseMechanic(make({ count: 2, mode: 'keep_highest', goal: 'opposed', defenderModifier: 1, ties: 'attacker' })))
      .toBe('Roll 2d6 and keep the highest, and beat the opponent’s 1d6 + 1. Ties go to the acting unit.');
    const advanced = { faces: [1, 2], modifiers: [{ id: 'a', name: 'High ground', enabled: true, conditions: [], effects: [] }] };
    expect(summariseMechanic(make({ advanced }))).toBe('Roll 1d6, and succeed on 4 or more. 1 custom modifier can change it: High ground. Advanced dice rules also apply.');
  });

  it('gives a short list line', () => {
    expect(mechanicMeta(make({ count: 2, modifier: 1, target: 8 }))).toBe('2d6 + 1 · target 8');
  });
});

describe('duplicating a mechanic', () => {
  it('makes an independent copy with a new id and a free name', () => {
    const original = make({ name: 'Strike', advanced: { faces: [1, 2] } });
    const first = duplicateMechanic(original, [original]);
    expect(first).toMatchObject({ name: 'Strike copy', sides: 6 });
    expect(first.id).not.toBe(original.id);
    first.advanced!.faces!.push(3);
    expect(original.advanced!.faces).toEqual([1, 2]);
    expect(duplicateMechanic(original, [original, first]).name).toBe('Strike copy 2');
  });
});

describe('dependency check before deleting', () => {
  const content = (check: Mechanic | null) => {
    const library = testLibrary();
    library.equipment![0].weapon = { check, rangeBands: [{ name: 'Near', min: 0, max: 12, modifier: 0 }], damage: 1, penetration: 0, ammunition: null, targetShape: 'single', areaSize: 3, coneAngle: 60, lineWidth: 1 };
    return library;
  };
  const setup = battleExample();
  const packageWith = (attack: Mechanic) => defaultMilestoneConfiguration(setup, attack, defaultBattleRules(setup).hacking);

  it('finds nothing for an unused mechanic', () => {
    expect(mechanicDependants('m1', { content: content(null), gameSystem: packageWith(make({ id: 'other' })), battleChecks: { attack: 'other' } })).toEqual([]);
  });

  it('lists every dependant', () => {
    const sources: DependencySources = { content: content(make()), gameSystem: packageWith(make()), battleChecks: { attack: 'm1', hacking: 'm1' } };
    expect(mechanicDependants('m1', sources).map(item => [item.kind, item.label])).toEqual([
      ['equipment', 'Training rifle'], ['game-system', 'Attack check · Manual mechanics package'],
      ['battle-choice', 'Attack check for the next battle'], ['battle-choice', 'Hacking check for the next battle'],
    ]);
  });

  it('counts the setup package only while no game-system package replaces it', () => {
    const old = packageWith(make());
    expect(mechanicDependants('m1', { content: content(null), setupPackage: old }).map(item => item.kind)).toEqual(['setup-package']);
    expect(mechanicDependants('m1', { content: content(null), setupPackage: old, gameSystem: packageWith(make({ id: 'other' })) })).toEqual([]);
  });
});
