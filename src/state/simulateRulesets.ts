import { createStore } from 'zustand';
import { uid, type Board } from '../domain/model';
import type { RoleBindings, SkirmishSetup, WinConditionPreset } from '../simulation/simulateV2/skirmishTypes';
import type { Mechanic, ReportSnapshot, Ruleset, SequenceSetup, SimulationResult, SimulationRunResult, TestSequenceStep, UnitTemplate } from '../simulation/simulateV2/types';
import { activeSteps, restoreSpread } from '../simulation/simulateV2/variants';
import { validBoardRef, validResult, validSnapshot, validMechanic, validRulesets, validUnit, validWinCondition } from '../simulation/simulateV2/validate';
import { starterWinConditions } from '../simulation/simulateV2/winConditions';
import { activePreset, boardRules, presetPatch, reconcileSkirmish, restoreSkirmish, type SkirmishDraft } from './skirmishSetup';

export const SKIRMISH_SETUP_KEY = 'bgb.simulate.skirmish-setup.v1';
export const MODE_KEY = 'bgb.simulate.mode.v1';
export const RULESETS_KEY = 'bgb.simulate.rulesets.v1';
export const SNAPSHOTS_KEY = 'bgb.simulate.snapshots.v1';
export const RESULTS_KEY = 'bgb.simulate.results.v1';
export const SETUP_KEY = 'bgb.simulate.setup.v1';

function read(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null'); }
  catch { return null; }
}

function write(key: string, value: unknown) {
  try {
    const previous = localStorage.getItem(key);
    const next = JSON.stringify(value);
    if (previous !== next) {
      if (previous !== null) localStorage.setItem(key + '.previous', previous);
      localStorage.setItem(key, next);
    }
    return true;
  } catch { return false; }
}

function newRuleset(name: string): Ruleset {
  return {
    id: uid(), name, updatedAt: new Date().toISOString(), mechanics: [], winConditions: starterWinConditions(),
    units: [
      { id: uid(), name: 'Rifleman', team: 'A', count: 3, moveInches: 6, rangeInches: 18, hp: 3 },
      { id: uid(), name: 'Breacher', team: 'B', count: 3, moveInches: 6, rangeInches: 12, hp: 3 },
    ],
  };
}

function starter(): Ruleset {
  return { ...newRuleset('My Ruleset'), mechanics: [{
    id: uid(), name: 'Attack Roll', isCore: true, diceCount: 2, diceType: 'd6', rollMode: 'sum',
    target: { kind: 'gte', value: 7 }, modifiers: [],
  }] };
}

export function newMechanic(ruleset: Ruleset): Mechanic {
  const core = ruleset.mechanics.find(m => m.isCore);
  return {
    id: uid(), name: '', isCore: !ruleset.mechanics.length,
    diceCount: core?.diceCount ?? 1, diceType: core?.diceType ?? 'd6', rollMode: core?.rollMode ?? 'sum',
    target: core?.target ? { ...core.target } : { kind: 'none' },
    modifiers: core?.modifiers.map(m => ({ ...structuredClone(m), id: uid() })) ?? [],
  };
}

// A sequence belongs to one ruleset. Drop stale references and repair the last link after deletions.
function reconcile(rulesets: Ruleset[], setup?: SequenceSetup | null): SequenceSetup {
  const ruleset = rulesets.find(r => r.id === setup?.rulesetId);
  const sequence: TestSequenceStep[] = [];
  let spread = setup?.spread;
  let targetIndex = -1;
  if (ruleset && Array.isArray(setup?.sequence)) {
    for (const [index, step] of setup.sequence.entries()) {
      const mechanic = ruleset.mechanics.find(m => m.id === step?.mechanicId);
      if (!mechanic || !Array.isArray(step.activeModifierIds)) continue;
      if (index === spread?.target?.stepIndex) targetIndex = sequence.length;
      sequence.push({
        mechanicId: mechanic.id, onPass: 'next',
        activeModifierIds: mechanic.modifiers.filter(m => step.activeModifierIds.includes(m.id)).map(m => m.id),
      });
    }
    if (sequence.length) sequence[sequence.length - 1].onPass = 'stop';
  }
  if (spread?.target) spread = { ...spread, target: { ...spread.target, stepIndex: targetIndex } };
  const selected = ruleset ?? rulesets[0];
  const runs = setup?.runsPerVariant;
  return {
    mode: 'mechanic_test', rulesetId: selected.id, sequence, testUnits: selected.units,
    boardRef: validBoardRef(setup?.boardRef) ? setup.boardRef : null,
    runsPerVariant: runs === 10 || runs === 1000 ? runs : 100,
    spread: restoreSpread(activeSteps(sequence, selected.mechanics), spread),
  };
}

interface Snapshot {
  rulesets: Ruleset[];
  active: Ruleset;
  setup: SequenceSetup;
}

type Mode = SequenceSetup['mode'] | SkirmishSetup['mode'];
interface RulesetsState extends Snapshot, SkirmishDraft {
  hasSetup: boolean;
  mode: Mode;
  setMode(mode: Mode): void;
  updateSkirmishSetup(patch: Partial<SkirmishSetup>): void;
  syncSkirmishBoard(board: Board): void;
  applyWinConditionPreset(presetId: string, board?: Board): void;
  storageOk: boolean;
  last: SimulationRunResult | null;
  partial: SimulationRunResult | null;
  snapshotCount: number;
  snapshots: ReportSnapshot[];
  deleteSnapshot(key: string): boolean;
  saveSnapshot(result: SimulationRunResult): boolean;
  resultSaved: boolean;
  saveResult(result: SimulationResult): void;
  updateSetup(patch: Partial<Pick<SequenceSetup, 'sequence' | 'boardRef' | 'runsPerVariant' | 'spread'>>): void;
  deleted?: { name: string; before: Snapshot & SkirmishDraft };
  switchRuleset(id: string): void;
  createRuleset(name: string): void;
  renameRuleset(name: string): void;
  deleteRuleset(): void;
  saveMechanic(mechanic: Mechanic): void;
  deleteMechanic(id: string): void;
  saveUnit(unit: UnitTemplate): void;
  deleteUnit(id: string): void;
  saveWinCondition(preset: WinConditionPreset): void;
  deleteWinCondition(id: string): void;
  duplicateWinCondition(id: string): WinConditionPreset | undefined;
  testMechanic(id: string): void;
  undoDelete(): void;
  dismissUndo(): void;
}

function upsert<T extends { id: string }>(items: T[], value: T) {
  return items.some(item => item.id === value.id)
    ? items.map(item => item.id === value.id ? value : item) : [...items, value];
}

export function snapshotKey(snapshot: ReportSnapshot) {
  return snapshot.snapshotId ?? snapshot.id + '/' + snapshot.savedAt;
}

// Guests use the browser profile. Signed-in users get separate local copies, including backups.
export function createRulesetsStore(userId?: string) {
  const suffix = userId ? '.' + userId : '';
  const rulesKey = RULESETS_KEY + suffix, setupKey = SETUP_KEY + suffix;
  const skirmishKey = SKIRMISH_SETUP_KEY + suffix, modeKey = MODE_KEY + suffix;
  const resultsKey = RESULTS_KEY + suffix;
  const snapshotsKey = SNAPSHOTS_KEY + suffix;
  function readSnapshots() {
    const saved = read(snapshotsKey);
    return Array.isArray(saved) ? saved.filter(validSnapshot) : [];
  }
  const snapshots = readSnapshots();
  const results = read(resultsKey) as { last?: unknown; partial?: unknown; snapshots?: unknown[] } | null;
  const last = validResult(results?.last) ? results.last : null;
  const partial = validResult(results?.partial) && results.partial.partial ? results.partial : null;
  const saved = read(rulesKey);
  const loaded = validRulesets(saved) ? saved : [starter()];
  // An explicitly emptied Phase 2 list must stay empty across reloads.
  const legacy = (r: Ruleset) => !r.winConditions.length && !r.winConditionsInitialized;
  const rulesets = loaded.some(legacy) ? loaded.map(r => legacy(r) ? { ...r, winConditions: starterWinConditions() } : r) : loaded;
  const storageOk = rulesets === saved || write(rulesKey, rulesets);
  const selection = read(setupKey) as (SequenceSetup & { activeRulesetId?: string }) | null;
  const setup = reconcile(rulesets, selection);
  const active = rulesets.find(r => r.id === (selection?.activeRulesetId ?? setup.rulesetId)) ?? rulesets[0];

  const mode = read(modeKey) === 'full_skirmish' ? 'full_skirmish' : 'mechanic_test';
  const draft = restoreSkirmish(active, read(skirmishKey));
  function persist({ skirmishSetup, clearedRoles }: SkirmishDraft) {
    return write(skirmishKey, { ...skirmishSetup, clearedRoles });
  }

  return createStore<RulesetsState>((set, get) => {
    function writeSnapshots(snapshots: ReportSnapshot[]) {
      if (!write(snapshotsKey, snapshots)) return false;
      set({ snapshots, snapshotCount: snapshots.length });
      return true;
    }
    function commit(next: Snapshot & Partial<SkirmishDraft>, deletedName?: string) {
      const { rulesets, active, setup, storageOk, skirmishSetup, clearedRoles } = get();
      // With no queued steps, the rail follows the drawer's current ruleset.
      if (!next.setup.sequence.length && next.setup.rulesetId !== next.active.id) {
        next = { ...next, setup: reconcile(next.rulesets, { ...next.setup, rulesetId: next.active.id }) };
      }
      const deleted = deletedName ? { name: deletedName, before: { rulesets, active, setup, skirmishSetup, clearedRoles } } : undefined;
      const rulesOk = (rulesets === next.rulesets && storageOk) || write(rulesKey, next.rulesets);
      const setupOk = write(setupKey, { ...next.setup, activeRulesetId: next.active.id });
      const draft = {
        skirmishSetup: next.skirmishSetup ?? (active === next.active ? skirmishSetup
          : reconcileSkirmish(next.active, skirmishSetup, clearedRoles)),
        clearedRoles: next.clearedRoles ?? clearedRoles,
      };
      const draftOk = skirmishSetup === draft.skirmishSetup || persist(draft);
      set({ ...next, ...draft, deleted, hasSetup: true, storageOk: rulesOk && setupOk && draftOk });
    }
    function update(patch: Partial<Pick<Ruleset, 'name' | 'mechanics' | 'units' | 'winConditions' | 'winConditionsInitialized'>>, deletedName?: string) {
      const { rulesets, active, setup } = get();
      const updated = { ...active, ...patch, updatedAt: new Date().toISOString() };
      const next = upsert(rulesets, updated);
      commit({ rulesets: next, active: updated, setup: reconcile(next, setup) }, deletedName);
    }
    return {
      rulesets, active, setup, hasSetup: selection !== null, mode, ...draft, storageOk: persist(draft) && storageOk, last, partial, resultSaved: true,
      setMode(mode) {
        set({ mode, storageOk: write(modeKey, mode) && get().storageOk });
      },
      updateSkirmishSetup(patch) {
        const { skirmishSetup, active, clearedRoles, storageOk } = get();
        const roles = patch.roleBindings;
        const cleared = roles ? (Object.keys(roles) as (keyof RoleBindings)[]).filter(role =>
          roles[role] === null && (clearedRoles.includes(role) || skirmishSetup.roleBindings[role] !== null)) : clearedRoles;
        const next = { ...skirmishSetup, ...patch };
        const draft = { clearedRoles: cleared, skirmishSetup: roles || patch.teams || patch.objectives
          ? reconcileSkirmish(active, next, cleared) : next };
        set({ ...draft, storageOk: persist(draft) && storageOk });
      },
      syncSkirmishBoard(board) {
        const { active, skirmishSetup, setup, updateSkirmishSetup } = get();
        updateSkirmishSetup({ boardRef: setup.boardRef,
          objectives: boardRules(board, activePreset(active, skirmishSetup), skirmishSetup.objectives) });
      },
      applyWinConditionPreset(id, board) {
        const preset = get().active.winConditions.find(p => p.id === id);
        if (preset) get().updateSkirmishSetup(presetPatch(preset, board ?? get().skirmishSetup.objectives));
      },
      snapshots, snapshotCount: snapshots.length,
      saveSnapshot(result) {
        const snapshot = { ...result, savedAt: new Date().toISOString(), ...(result.skirmish && {
          snapshotId: uid(), snapshotName: result.board.name + ' · ' + result.skirmish.matches + ' matches',
        }) };
        return writeSnapshots([...readSnapshots(), snapshot]);
      },
      deleteSnapshot(key) {
        const current = readSnapshots();
        const index = current.findIndex(snapshot => snapshotKey(snapshot) === key);
        if (index < 0) return false;
        current.splice(index, 1);
        return writeSnapshots(current);
      },
      saveResult(result) {
        const run = { ...result, id: uid(), completedAt: new Date().toISOString() };
        const snapshots = Array.isArray(results?.snapshots) ? results.snapshots.filter(validResult) : [];
        // A stopped run is inspectable without replacing the last complete comparison.
        const next = result.partial ? { last: get().last, partial: run } : { last: run, partial: null };
        set({ ...next, resultSaved: write(resultsKey, { ...next, snapshots }) });
      },
      updateSetup(patch) {
        const { rulesets, active, setup } = get();
        commit({ rulesets, active, setup: reconcile(rulesets, { ...setup, ...patch }) });
      },
      switchRuleset(id) {
        const { rulesets, setup } = get();
        const active = rulesets.find(r => r.id === id);
        if (active) commit({ rulesets, active, setup });
      },
      createRuleset(name) {
        if (!name.trim()) return;
        const active = newRuleset(name.trim());
        commit({ rulesets: [...get().rulesets, active], active, setup: get().setup });
      },
      renameRuleset(name) {
        if (name.trim()) update({ name: name.trim() });
      },
      deleteRuleset() {
        const { active, rulesets, setup } = get();
        const next = rulesets.filter(r => r !== active);
        if (!next.length) next.push(starter());
        commit({ rulesets: next, active: next[0], setup: reconcile(next, setup) }, active.name);
      },
      saveMechanic(mechanic) {
        if (!validMechanic(mechanic)) return;
        const mechanics = upsert(get().active.mechanics, { ...mechanic, name: mechanic.name.trim() });
        update({ mechanics: mechanics.map(m =>
          mechanic.isCore && m.id !== mechanic.id && m.isCore ? { ...m, isCore: false } : m) });
      },
      deleteMechanic(id) {
        const { mechanics } = get().active;
        const removed = mechanics.find(m => m.id === id);
        if (removed) update({ mechanics: mechanics.filter(m => m !== removed) }, removed.name);
      },
      saveUnit(unit) {
        if (validUnit(unit)) update({ units: upsert(get().active.units, { ...unit, name: unit.name.trim() }) });
      },
      deleteUnit(id) {
        const { units } = get().active;
        const removed = units.find(u => u.id === id);
        if (removed) update({ units: units.filter(u => u !== removed) }, removed.name);
      },
      saveWinCondition(preset) {
        if (!validWinCondition(preset)) return;
        update({ winConditions: upsert(get().active.winConditions, { ...structuredClone(preset), name: preset.name.trim() }) });
      },
      deleteWinCondition(id) {
        const { winConditions } = get().active;
        const removed = winConditions.find(p => p.id === id);
        if (removed) update({ winConditions: winConditions.filter(p => p !== removed), winConditionsInitialized: true }, removed.name);
      },
      duplicateWinCondition(id) {
        const preset = get().active.winConditions.find(p => p.id === id);
        if (!preset) return;
        const copy = { ...structuredClone(preset), id: uid(), name: preset.name + ' (copy)' };
        get().saveWinCondition(copy);
        return copy;
      },
      testMechanic(id) {
        const { active, rulesets, setup } = get();
        const mechanic = active.mechanics.find(m => m.id === id);
        if (!mechanic) return;
        get().setMode('mechanic_test');
        const sequence = setup.rulesetId === active.id ? [...setup.sequence] : [];
        sequence.push({ mechanicId: id, activeModifierIds: mechanic.modifiers.map(m => m.id), onPass: 'stop' });
        commit({ active, rulesets, setup: reconcile(rulesets, { ...setup, rulesetId: active.id, sequence,
          spread: active.id === setup.rulesetId ? setup.spread : { enabled: false, target: null, variants: [] } }) });
      },
      undoDelete() {
        const deleted = get().deleted;
        if (deleted) commit(deleted.before);
      },
      dismissUndo() { set({ deleted: undefined }); },
    };
  });
}
