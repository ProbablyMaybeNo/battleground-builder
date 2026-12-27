import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sampleBoard } from '../domain/model';
import { validSkirmishSetup } from '../simulation/simulateV2/validate';
import { createRulesetsStore, MODE_KEY, newMechanic, SKIRMISH_SETUP_KEY } from './simulateRulesets';

describe('Full Skirmish drafts', () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('keeps incomplete drafts and backups isolated from other users and runnable results', () => {
    const get = createRulesetsStore('alice').getState;
    expect(get().mode).toBe('mechanic_test');
    get().setMode('full_skirmish');
    get().setMode('mechanic_test');
    expect(localStorage.getItem(MODE_KEY + '.alice.previous')).toBe('"full_skirmish"');
    get().setMode('full_skirmish');
    const [a, b] = get().skirmishSetup.teams;
    const before = localStorage.getItem(SKIRMISH_SETUP_KEY + '.alice');
    get().updateSkirmishSetup({ teams: [{ ...a, roster: [] }, b], matches: 1000 });
    expect(localStorage.getItem(SKIRMISH_SETUP_KEY + '.alice.previous')).toBe(before);
    const restored = createRulesetsStore('alice').getState();
    expect(restored.mode).toBe('full_skirmish');
    expect(restored.skirmishSetup).toEqual(get().skirmishSetup);
    expect(validSkirmishSetup(restored.skirmishSetup)).toBe(false);
    expect(createRulesetsStore().getState().mode).toBe('mechanic_test');
    expect(createRulesetsStore('bob').getState().skirmishSetup.matches).toBe(100);
  });

  it('repairs missing roles, preserves valid and cleared choices, and prunes deleted marker rolls', () => {
    const get = createRulesetsStore().getState;
    const core = get().active.mechanics[0];
    const second = { ...newMechanic(get().active), name: 'Ranged Attack' };
    get().saveMechanic(second);
    get().syncSkirmishBoard(sampleBoard());
    get().updateSkirmishSetup({
      roleBindings: { ...get().skirmishSetup.roleBindings, rangedAttack: second.id, defence: core.id },
      objectives: get().skirmishSetup.objectives.map(o => ({ ...o, interactMechanicId: second.id })),
    });
    get().deleteMechanic(second.id);
    expect(get().skirmishSetup.roleBindings).toMatchObject({ rangedAttack: core.id, defence: core.id });
    expect(get().skirmishSetup.objectives[0].interactMechanicId).toBeUndefined();
    get().undoDelete();
    expect(get().skirmishSetup.roleBindings.rangedAttack).toBe(second.id);
    get().updateSkirmishSetup({ roleBindings: { ...get().skirmishSetup.roleBindings, rangedAttack: null } });
    const restored = createRulesetsStore().getState;
    restored().createRuleset('Another');
    const melee = { ...newMechanic(restored().active), name: 'Melee' };
    restored().saveMechanic(melee);
    restored().saveMechanic({ ...newMechanic(restored().active), name: 'Ranged Attack' });
    expect(restored().skirmishSetup.roleBindings).toMatchObject({ meleeAttack: melee.id, rangedAttack: null, defence: null });
    restored().testMechanic(melee.id);
    expect(restored().mode).toBe('mechanic_test');
  });

  it('applies a Rulesets preset to the synced objectives without needing a mounted board', () => {
    const get = createRulesetsStore().getState;
    get().syncSkirmishBoard(sampleBoard());
    const { objectives, teams } = get().skirmishSetup;
    get().applyWinConditionPreset('annihilation');
    expect(get().skirmishSetup).toMatchObject({
      teams, winConditionPresetId: 'annihilation', rounds: 5, killVp: 1,
      objectives: objectives.map(({ markerId, label, kind }) => ({ markerId, label, kind, vp: 0 })),
    });
  });

  it('preserves marker edits by ID across boards and initializes new markers from the chosen preset', () => {
    const get = createRulesetsStore().getState;
    const board = sampleBoard();
    get().applyWinConditionPreset('objective-control', board);
    const old = get().skirmishSetup.objectives[0];
    get().updateSkirmishSetup({ objectives: [{ ...old, vp: 6 }] });
    const marker = board.markers[0];
    board.markers = [{ ...marker, id: 'new' }, marker, { ...marker, type: 'terminal', id: 'term' }];
    get().syncSkirmishBoard(board);
    expect(get().skirmishSetup.objectives).toMatchObject([
      { label: 'O1', vp: 2, trigger: 'outnumber' }, { label: 'O2', vp: 6 }, { label: 'T1', trigger: 'first_touch' },
    ]);
    get().deleteWinCondition('objective-control');
    expect(get().skirmishSetup.winConditionPresetId).toBe('hold-hack');
    get().applyWinConditionPreset('annihilation', board);
    expect(get().skirmishSetup.objectives.every(o => !o.vp)).toBe(true);
    board.markers = [];
    get().syncSkirmishBoard(board);
    expect(get().skirmishSetup.objectives).toEqual([]);
  });

  it('removes invalid templates from both teams and restores them on undo', () => {
    const get = createRulesetsStore().getState;
    const [a, b] = get().skirmishSetup.teams;
    get().updateSkirmishSetup({ teams: [a, { ...b, roster: a.roster }] });
    get().deleteUnit(a.roster[0].unitTemplateId);
    expect(get().skirmishSetup.teams.map(t => t.roster)).toEqual([[], []]);
    get().undoDelete();
    expect(get().skirmishSetup.teams.map(t => t.roster)).toEqual([a.roster, a.roster]);
    get().createRuleset('Second');
    expect(get().skirmishSetup.teams.map(t => t.roster[0].unitTemplateId)).toEqual(get().active.units.map(u => u.id));
  });

  it('backs up corrupt data and auto-binds missing slots without losing the rest of a draft', () => {
    localStorage.setItem(SKIRMISH_SETUP_KEY, '{"teams":[null]}');
    localStorage.setItem(MODE_KEY, '"unknown"');
    const state = createRulesetsStore().getState();
    expect(state.mode).toBe('mechanic_test');
    expect(localStorage.getItem(SKIRMISH_SETUP_KEY + '.previous')).toBe('{"teams":[null]}');
    localStorage.setItem(SKIRMISH_SETUP_KEY, JSON.stringify({ ...state.skirmishSetup, roleBindings: {}, rounds: 9 }));
    expect(createRulesetsStore().getState().skirmishSetup).toMatchObject({
      rounds: 9, roleBindings: { rangedAttack: state.active.mechanics[0].id },
    });
  });
});
