import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyBoard } from '../domain/model';
import { createSkirmishSetup, runSkirmishSimulation } from '../simulation/simulateV2/skirmishEngine';
import { validRulesets, validWinCondition } from '../simulation/simulateV2/validate';
import { starterWinConditions } from '../simulation/simulateV2/winConditions';
import { createRulesetsStore, RULESETS_KEY } from './simulateRulesets';

describe('win condition storage', () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('migrates only legacy empty arrays, retaining custom content and the exact previous payload', () => {
    const { active } = createRulesetsStore().getState();
    const legacy = { ...active, name: 'Veterans', winConditions: [] };
    const custom = { ...active, id: 'other', winConditions: [{ ...active.winConditions[1], name: 'Custom' }] };
    expect(validRulesets([legacy, custom])).toBe(true);
    const raw = JSON.stringify([legacy, custom], null, 2);
    localStorage.setItem(RULESETS_KEY, raw);
    for (let i = 0; i < 2; i++) {
      const state = createRulesetsStore().getState();
      expect(state.rulesets).toEqual([{ ...legacy, winConditions: starterWinConditions() }, custom]);
      expect(localStorage.getItem(RULESETS_KEY + '.previous')).toBe(raw);
    }
  });

  it('saves, edits, duplicates independently, deletes and undoes within the active ruleset', () => {
    const get = createRulesetsStore('player').getState;
    const original = get().active;
    get().createRuleset('Second');
    expect(get().active.winConditions).toEqual(starterWinConditions());
    const item = { ...original.winConditions[0], name: ' Siege ', id: 'custom' };
    get().saveWinCondition(item);
    get().saveWinCondition({ ...item, rounds: 12 });
    expect(get().active.winConditions).toHaveLength(4);
    const copy = get().duplicateWinCondition('custom')!;
    expect(copy.id).not.toEqual(item.id);
    expect(copy).toMatchObject({ name: 'Siege (copy)', rounds: 12 });
    expect(copy.defaultObjective).not.toBe(get().active.winConditions[3].defaultObjective);
    get().deleteWinCondition('custom');
    expect(get().active.winConditions.map(p => p.name)).not.toContain('Siege');
    get().undoDelete();
    expect(createRulesetsStore('player').getState().active.winConditions).toEqual(get().active.winConditions);
    get().switchRuleset(original.id);
    expect(get().active).toEqual(original);
  });

  it('round-trips a full skirmish through the result and snapshot stores', async () => {
    const get = createRulesetsStore().getState;
    const { active } = get();
    const board = emptyBoard();
    const setup = createSkirmishSetup(active, board);
    setup.matches = 10;
    const result = await runSkirmishSimulation(setup, active, board);
    get().saveResult(result);
    expect(get().saveSnapshot(get().last!)).toBe(true);
    const restored = createRulesetsStore().getState();
    expect(restored.last?.skirmish).toEqual(result.skirmish);
    expect(restored.snapshotCount).toBe(1);
  });

  it('keeps an intentionally empty list empty after reload', () => {
    const get = createRulesetsStore().getState;
    for (const p of get().active.winConditions) get().deleteWinCondition(p.id);
    expect(createRulesetsStore().getState().active.winConditions).toEqual([]);
  });

  it('rejects invalid defaults, out-of-range rules and duplicate IDs', () => {
    const get = createRulesetsStore().getState;
    const before = get().active;
    const p = before.winConditions[0];
    expect(validRulesets([{ ...before, winConditions: [p, p] }])).toBe(false);
    for (const patch of [{ name: ' ' }, { rounds: 0 }, { rounds: 13 }, { rounds: 1.5 }, { killVp: 11 },
      { killVp: -1 }, { activation: 'none' }, { allowDuplicateActions: 0 }, { tieBreakers: ['draw', 'draw'] },
      { defaultObjective: { ...p.defaultObjective, vp: .5 } }, { defaultTerminal: { ...p.defaultTerminal, rangeInches: -1 } },
      { defaultObjective: null }]) {
      const invalid = { ...p, ...patch };
      expect(validWinCondition(invalid)).toBe(false);
      get().saveWinCondition(invalid as typeof p);
      expect(get().active).toBe(before);
    }
  });
});
