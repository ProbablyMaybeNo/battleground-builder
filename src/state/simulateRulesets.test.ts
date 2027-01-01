import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyBoard } from '../domain/model';
import { runSimulation } from '../simulation/simulateV2/engine';
import { runSkirmish } from '../simulation/simulateV2/skirmishEngine';
import type { Modifier } from '../simulation/simulateV2/types';
import { createRulesetsStore, newMechanic, RESULTS_KEY, RULESETS_KEY, SETUP_KEY, SNAPSHOTS_KEY, snapshotKey } from './simulateRulesets';

const modifiers: Modifier[] = [
  { id: 'bonus', type: 'flat_bonus', value: -2, label: 'Cover', trigger: { kind: 'near_terrain', tag: 'wall', withinInches: 2 } },
  { id: 'dice', type: 'extra_dice', count: 2, keep: 'lowest', trigger: { kind: 'range_gt', inches: 12 } },
  { id: 'repeat', type: 'reroll', condition: 'fails', maxRerolls: 2, trigger: { kind: 'always' } },
  { id: 'adv', type: 'advantage', keep: 'highest' },
  { id: 'explode', type: 'exploding', on: 'max' },
  { id: 'shift', type: 'target_shift', delta: -1 },
  { id: 'pass', type: 'auto_pass_fail', outcome: 'pass', onNatural: 6 },
];

describe('private rulesets', () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('seeds once, keeps the old array before writing and isolates accounts and guest data', () => {
    const guest = createRulesetsStore().getState;
    expect(guest().active.units).toMatchObject([
      { name: 'Rifleman', team: 'A', count: 3, hp: 3, moveInches: 6, rangeInches: 18 },
      { name: 'Breacher', team: 'B', count: 3, hp: 3, moveInches: 6, rangeInches: 12 },
    ]);
    const previous = localStorage.getItem(RULESETS_KEY);
    guest().renameRuleset('Local');
    expect(localStorage.getItem(RULESETS_KEY + '.previous')).toBe(previous);
    const account = createRulesetsStore('a').getState;
    account().renameRuleset('Signed in');
    account().testMechanic(account().active.mechanics[0].id);
    expect(createRulesetsStore('b').getState().active.name).toBe('My Ruleset');
    expect(createRulesetsStore('a').getState().active.name).toBe('Signed in');
    expect(createRulesetsStore().getState().active.name).toBe('Local');
    expect(createRulesetsStore().getState().setup.sequence).toEqual([]);
  });

  it('replaces the Core only inside this ruleset and copies defaults without shared IDs or mutable data', () => {
    const state = createRulesetsStore().getState;
    const first = state().active.id;
    state().createRuleset('Test');
    expect(newMechanic(state().active)).toMatchObject({ isCore: true, diceCount: 1, target: { kind: 'none' } });
    state().saveMechanic({ ...newMechanic(state().active), name: 'First' });
    state().saveMechanic({ ...newMechanic(state().active), name: 'Check', isCore: true,
      diceCount: 3, diceType: 'd20', rollMode: 'keep_lowest', target: { kind: 'lte_stat', statId: 'Skill' }, modifiers });
    const { mechanics } = state().active;
    expect(mechanics.map(m => m.isCore)).toEqual([false, true]);
    const copy = newMechanic(state().active);
    expect(copy).toMatchObject({ name: '', isCore: false, diceCount: 3, diceType: 'd20', rollMode: 'keep_lowest', target: mechanics[1].target });
    expect(copy.target).not.toBe(mechanics[1].target);
    expect(copy.modifiers.map(m => m.id)).not.toEqual(modifiers.map(m => m.id));
    expect(copy.modifiers[0].trigger).not.toBe(modifiers[0].trigger);
    expect(copy.modifiers.map(m => m.type)).toEqual(modifiers.map(m => m.type));
    state().deleteMechanic(mechanics[1].id);
    expect(newMechanic(state().active)).toMatchObject({ diceCount: 1, diceType: 'd6', rollMode: 'sum', target: { kind: 'none' }, modifiers: [] });
    state().switchRuleset(first);
    expect(state().active.mechanics[0].isCore).toBe(true);
    state().saveMechanic({ ...state().active.mechanics[0], isCore: false });
    expect(createRulesetsStore().getState().active.mechanics[0].isCore).toBe(false);
  });

  it('round-trips all seven modifier types and triggers and prunes removed modifier selections', () => {
    const state = createRulesetsStore().getState;
    const original = state().active.mechanics[0];
    state().saveMechanic({ ...original, modifiers });
    state().testMechanic(original.id);
    expect(createRulesetsStore().getState().active.mechanics[0].modifiers).toEqual(modifiers);
    const changes: Modifier[] = [{ id: 'explode', type: 'exploding', on: 5 }];
    state().saveMechanic({ ...original, modifiers: changes });
    const restored = createRulesetsStore().getState();
    expect(restored.active.mechanics[0].modifiers).toEqual(changes);
    expect(restored.setup.sequence[0].activeModifierIds).toEqual(['explode']);
    expect(JSON.parse(localStorage.getItem(SETUP_KEY + '.previous')!).sequence[0].activeModifierIds).toHaveLength(7);
  });

  it('relinks chained steps after deletion and undoes both mechanic and last ruleset deletion', () => {
    const state = createRulesetsStore().getState;
    const next = { ...newMechanic(state().active), name: 'Injury' };
    state().saveMechanic(next);
    state().testMechanic(state().active.mechanics[0].id);
    state().testMechanic(next.id);
    const before = state();
    expect(before.setup.sequence.map(s => s.onPass)).toEqual(['next', 'stop']);
    state().deleteMechanic(next.id);
    expect(state().setup.sequence.map(s => s.onPass)).toEqual(['stop']);
    state().undoDelete();
    expect(state().active).toEqual(before.active);
    expect(state().setup).toEqual(before.setup);
    state().deleteRuleset();
    expect(state().rulesets).toHaveLength(1);
    expect(state().active.id).not.toBe(before.active.id);
    expect(state().setup.sequence).toEqual([]);
    state().undoDelete();
    expect(createRulesetsStore().getState().setup).toEqual(before.setup);
    expect(createRulesetsStore().getState().rulesets).toEqual(before.rulesets);
  });

  it('keeps the sequence while browsing, and starts a new one when testing a different ruleset', () => {
    const state = createRulesetsStore().getState;
    state().testMechanic(state().active.mechanics[0].id);
    state().createRuleset('Other');
    const other = state().active;
    expect(createRulesetsStore().getState().active.id).toBe(other.id);
    expect(state().setup.sequence).toHaveLength(1);
    const m = { ...newMechanic(other), name: 'Attack' };
    state().saveMechanic(m);
    state().testMechanic(m.id);
    expect(state().setup).toMatchObject({ rulesetId: other.id, sequence: [{ mechanicId: m.id, onPass: 'stop' }] });
    state().deleteRuleset();
    expect(state().rulesets).toHaveLength(1);
    state().undoDelete();
    expect(state().active.id).toBe(other.id);
  });

  it('creates, updates, removes and restores unit templates', () => {
    const state = createRulesetsStore().getState;
    const unit = { ...state().active.units[0], id: 'scout', name: 'Scout', count: 2 };
    state().saveUnit(unit);
    state().saveUnit({ ...unit, team: 'B', hp: 1 });
    expect(createRulesetsStore().getState().active.units[2]).toMatchObject({ team: 'B', hp: 1 });
    state().deleteUnit(unit.id);
    expect(state().active.units).toHaveLength(2);
    state().undoDelete();
    expect(state().active.units).toHaveLength(3);
  });

  it.each(['{bad', '[]', 'null', '[null]', '{}', '[{"id":"broken"}]'])('recovers corrupt storage %s and keeps a copy', raw => {
    localStorage.setItem(RULESETS_KEY, raw);
    localStorage.setItem(SETUP_KEY, raw);
    const state = createRulesetsStore().getState();
    expect(state.active.mechanics[0]).toMatchObject({ isCore: true, name: 'Attack Roll', diceCount: 2 });
    expect(state.setup.sequence).toEqual([]);
    expect(localStorage.getItem(RULESETS_KEY + '.previous')).toBe(raw);
  });

  it('rejects malformed nested values and duplicate core mechanics', () => {
    const { active } = createRulesetsStore().getState();
    const m = active.mechanics[0];
    for (const mechanics of [[{ ...m, modifiers: [{ ...modifiers[0], trigger: { kind: 'near_terrain' } }] }],
      [{ ...m, diceCount: 21 }], [m, { ...m, id: 'second' }], [{ ...m, target: null }]]) {
      localStorage.setItem(RULESETS_KEY, JSON.stringify([{ ...active, mechanics }]));
      expect(createRulesetsStore().getState().active.id).not.toBe(active.id);
    }
  });

  it('persists the selection, backs up completed reports, and ignores corrupt nested results', async () => {
    const state = createRulesetsStore().getState;
    const boardRef = { id: 'outpost', source: 'local' as const };
    state().testMechanic(state().active.mechanics[0].id);
    state().updateSetup({ boardRef, runsPerVariant: 10, spread: { ...state().setup.spread, enabled: true } });
    const { setup, active } = createRulesetsStore().getState();
    expect(setup).toEqual(state().setup);
    const result = await runSimulation({ setup, board: emptyBoard(), seed: 42, mechanics: active.mechanics });
    state().saveResult(result);
    const first = localStorage.getItem(RESULTS_KEY)!;
    expect(createRulesetsStore().getState().last).toEqual(state().last);
    expect(createRulesetsStore('other').getState().last).toBeNull();
    state().saveResult(result);
    expect(localStorage.getItem(RESULTS_KEY + '.previous')).toEqual(first);
    const corrupt = JSON.parse(first);
    corrupt.last.variants[0].samples[0].frames[0].units = [null];
    localStorage.setItem(RESULTS_KEY, JSON.stringify(corrupt));
    localStorage.setItem(SETUP_KEY, JSON.stringify({ ...setup, boardRef: {}, runsPerVariant: 999, spread: { ...setup.spread, variants: [null] } }));
    const restored = createRulesetsStore().getState();
    expect(restored.last).toBeNull();
    expect(restored.setup).toMatchObject({ boardRef: null, runsPerVariant: 100, spread: { enabled: false } });
  });

  it('keeps partial runs separate and saves timestamped snapshots with backups and account isolation', async () => {
    const state = createRulesetsStore().getState;
    state().testMechanic(state().active.mechanics[0].id);
    state().updateSetup({ boardRef: { id: 'outpost', source: 'local' } });
    const config = { setup: state().setup, mechanics: state().active.mechanics, board: emptyBoard(), seed: 42 };
    state().saveResult(await runSimulation(config));
    const complete = state().last!;
    const abort = new AbortController();
    const partial = await runSimulation(config, { signal: abort.signal, keepPartial: true,
      onProgress(done) { if (done) abort.abort(); } });
    expect(partial.partial).toEqual({ completed: partial.variants[0].runs, total: 100 });
    state().saveResult(partial);
    const restored = createRulesetsStore().getState();
    expect(restored.last).toEqual(complete);
    expect(restored.partial).toEqual(state().partial);
    expect(state().saveSnapshot(complete)).toBe(true);
    const saved = localStorage.getItem(SNAPSHOTS_KEY)!;
    expect(JSON.parse(saved)).toEqual([{ ...complete, savedAt: expect.any(String) }]);
    expect(state().saveSnapshot(restored.partial!)).toBe(true);
    expect(localStorage.getItem(SNAPSHOTS_KEY + '.previous')).toBe(saved);
    expect(createRulesetsStore().getState().snapshotCount).toBe(2);
    expect(createRulesetsStore('other').getState().snapshotCount).toBe(0);
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw Error('quota'); });
    expect(state().saveSnapshot(complete)).toBe(false);
    expect(state().snapshotCount).toBe(2);
  });

  it('deletes one copy of a skirmish without disturbing a legacy snapshot or Mechanic Test', async () => {
    const state = createRulesetsStore().getState;
    const board = emptyBoard(24, 18);
    state().testMechanic(state().active.mechanics[0].id);
    state().updateSetup({ boardRef: { id: 'relay', source: 'local' }, runsPerVariant: 10 });
    state().saveResult(await runSimulation({ board, setup: state().setup, mechanics: state().active.mechanics, seed: 42 }));
    const mechanic = state().last!;
    state().saveResult(await runSkirmish({ board, setup: { ...state().skirmishSetup, matches: 10 }, ruleset: state().active }));
    const skirmish = state().last!;
    const legacy = { ...skirmish, savedAt: skirmish.completedAt };
    localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify([legacy, { ...legacy, snapshotName: {} }]));
    expect(state().saveSnapshot(mechanic)).toBe(true);
    expect(state().saveSnapshot(skirmish)).toBe(true);
    expect(state().saveSnapshot(skirmish)).toBe(true);
    const restored = createRulesetsStore().getState;
    const [old, test, first, second] = restored().snapshots;
    expect(old).toEqual(legacy);
    expect(test).toEqual({ ...mechanic, savedAt: expect.any(String) });
    expect(first.snapshotId).not.toBe(second.snapshotId);
    expect(restored().deleteSnapshot(snapshotKey(first))).toBe(true);
    expect(createRulesetsStore().getState().snapshots).toEqual([legacy, test, second]);
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw Error('quota'); });
    expect(restored().deleteSnapshot(snapshotKey(old))).toBe(false);
    expect(restored().snapshots).toEqual([legacy, test, second]);
  });

  it('keeps comparisons attached to the surviving step and follows an empty ruleset', () => {
    const state = createRulesetsStore().getState;
    state().createRuleset('New');
    expect(state().setup.rulesetId).toBe(state().active.id);
    const first = { ...newMechanic(state().active), name: 'First' };
    const second = { ...first, id: 'second', name: 'Second' };
    state().saveMechanic(first);
    state().saveMechanic(second);
    state().testMechanic(first.id);
    state().testMechanic(second.id);
    state().updateSetup({ spread: { ...state().setup.spread, enabled: true, target: { stepIndex: 1, path: 'diceCount' } } });
    state().deleteMechanic(first.id);
    expect(state().setup.spread).toMatchObject({ enabled: true, target: { stepIndex: 0, path: 'diceCount' } });
    state().deleteMechanic(second.id);
    expect(state().setup.spread.enabled).toBe(false);
  });

  it('degrades to memory if storage is blocked', () => {
    vi.stubGlobal('localStorage', { getItem() { throw Error('denied'); } });
    const state = createRulesetsStore().getState;
    state().createRuleset('In memory');
    expect(state().storageOk).toBe(false);
    expect(state().active.name).toBe('In memory');
  });
});

describe('duplicating rulesets, mechanics and units', () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => data.set(key, value) });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('copies a mechanic with new ids, a distinct name and no second core', () => {
    const store = createRulesetsStore().getState;
    const source = { ...store().active.mechanics[0], modifiers: [modifiers[0], modifiers[2]] };
    store().saveMechanic(source);
    const first = store().duplicateMechanic(source.id)!;
    const second = store().duplicateMechanic(source.id)!;
    expect([first.name, second.name]).toEqual(['Attack Roll (copy)', 'Attack Roll (copy 2)']);
    const { mechanics } = store().active;
    expect(mechanics).toHaveLength(3);
    expect(new Set(mechanics.map(m => m.id)).size).toBe(3);
    expect(mechanics.filter(m => m.isCore).map(m => m.id)).toEqual([source.id]);
    expect(first.modifiers.map(m => m.id)).not.toContain('bonus');
    expect(first.modifiers.map(m => m.type)).toEqual(['flat_bonus', 'reroll']);
    expect(store().duplicateMechanic('missing')).toBeUndefined();
  });

  it('copies a unit with a new id and a distinct name', () => {
    const store = createRulesetsStore().getState;
    const [rifleman] = store().active.units;
    const copy = store().duplicateUnit(rifleman.id)!;
    expect(copy).toMatchObject({ name: 'Rifleman (copy)', team: 'A', count: 3, hp: 3 });
    expect(copy.id).not.toBe(rifleman.id);
    expect(store().active.units).toHaveLength(3);
  });

  it('copies a ruleset with new ids throughout and working internal references', () => {
    const store = createRulesetsStore().getState;
    const original = store().active;
    const mechanic = { ...original.mechanics[0], modifiers: [modifiers[3]] };
    store().saveMechanic(mechanic);
    const [preset, ...rest] = store().active.winConditions;
    store().saveWinCondition({ ...preset, defaultObjective: { ...preset.defaultObjective, interactMechanicId: mechanic.id } });
    const source = store().active;
    const copy = store().duplicateRuleset();
    expect(copy.name).toBe('My Ruleset (copy)');
    expect(store().active.id).toBe(copy.id);
    expect(store().rulesets).toHaveLength(2);
    const ids = (r: typeof copy) => [r.id, ...r.mechanics.map(m => m.id), ...r.mechanics.flatMap(m => m.modifiers.map(x => x.id)),
      ...r.units.map(u => u.id), ...r.winConditions.map(w => w.id)];
    const used = new Set(ids(source));
    expect(ids(copy).filter(id => used.has(id))).toEqual([]);
    expect(copy.mechanics).toHaveLength(source.mechanics.length);
    expect(copy.winConditions).toHaveLength(rest.length + 1);
    // The copied win condition points at the copied mechanic, not the original.
    expect(copy.winConditions[0].defaultObjective.interactMechanicId).toBe(copy.mechanics[0].id);
    expect(copy.mechanics[0].id).not.toBe(source.mechanics[0].id);
    // The original is untouched.
    expect(store().rulesets.find(r => r.id === source.id)).toEqual(source);
    // The saved copy still validates after a reload.
    expect(createRulesetsStore().getState().rulesets.map(r => r.id)).toEqual([source.id, copy.id]);
  });
});

describe('starting from the sample mechanic', () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => data.set(key, value) });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('adds Attack Roll as the core of an empty ruleset, with new ids each time', () => {
    const store = createRulesetsStore().getState;
    store().createRuleset('Empty');
    expect(store().active.mechanics).toEqual([]);
    const first = store().addSampleMechanic();
    expect(store().active.mechanics).toEqual([expect.objectContaining({ name: 'Attack Roll', isCore: true, diceCount: 2, diceType: 'd6', target: { kind: 'gte', value: 7 } })]);
    store().createRuleset('Another');
    expect(store().addSampleMechanic().id).not.toBe(first.id);
  });

  it('never creates a second core', () => {
    const store = createRulesetsStore().getState;
    store().addSampleMechanic();
    expect(store().active.mechanics.filter(m => m.isCore)).toHaveLength(1);
  });
});
