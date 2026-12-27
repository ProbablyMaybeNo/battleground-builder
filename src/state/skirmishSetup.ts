import { emptyBoard, type Board } from '../domain/model';
import type { MarkerDefaults, ObjectiveRule, RoleBindings, SkirmishSetup, TeamSetup, WinConditionPreset } from '../simulation/simulateV2/skirmishTypes';
import type { Ruleset } from '../simulation/simulateV2/types';
import { validSkirmishDraft } from '../simulation/simulateV2/validate';
import { autoBindRoles, createSkirmishSetup, starterWinConditions } from '../simulation/simulateV2/winConditions';
import { markerTokens } from './simulateBoards';

type Role = keyof RoleBindings;
export interface SkirmishDraft {
  skirmishSetup: SkirmishSetup;
  // Distinguish an explicit None from a role that has never had a match.
  clearedRoles: Role[];
}

export function markerDefaults({ trigger, vp, timing, rangeInches, interactMechanicId }: MarkerDefaults): MarkerDefaults {
  return { trigger, vp, timing, rangeInches, interactMechanicId };
}

export function activePreset(active: Ruleset, setup: SkirmishSetup): WinConditionPreset | undefined {
  return active.winConditions.find(p => p.id === setup.winConditionPresetId) ?? active.winConditions[0];
}

export function boardRules(board: Board, preset = starterWinConditions()[0], previous: ObjectiveRule[] = []): ObjectiveRule[] {
  const byId = new Map(previous.map(o => [o.markerId, o]));
  return markerTokens(board).map(({ id, type, symbol }) => {
    const existing = byId.get(id);
    const defaults = type === 'objective' ? preset.defaultObjective : preset.defaultTerminal;
    return { ...markerDefaults(existing?.kind === type ? existing : defaults), markerId: id, kind: type, label: symbol };
  });
}

export function battleRules({ activation, rounds, actionBudget, allowDuplicateActions, meleeLocksMovement,
  wipeoutEndsMatch, killVp, tieBreakers }: SkirmishSetup | WinConditionPreset) {
  return { activation, rounds, actionBudget, allowDuplicateActions, meleeLocksMovement,
    wipeoutEndsMatch, killVp, tieBreakers: [...tieBreakers] };
}

export function presetPatch(preset: WinConditionPreset, board: Board | ObjectiveRule[]) {
  const objectives = Array.isArray(board) ? board.map(({ markerId, kind, label }) => ({
    markerId, kind, label, ...markerDefaults(kind === 'objective' ? preset.defaultObjective : preset.defaultTerminal),
  })) : boardRules(board, preset);
  return { ...battleRules(preset), winConditionPresetId: preset.id, objectives };
}

// Keep the source preset for new markers, but let the picker reapply it after local edits.
export function matchesPreset(setup: SkirmishSetup, preset: WinConditionPreset) {
  return JSON.stringify(battleRules(setup)) === JSON.stringify(battleRules(preset))
    && setup.objectives.every(o => {
      const defaults = o.kind === 'objective' ? preset.defaultObjective : preset.defaultTerminal;
      return JSON.stringify(markerDefaults(o)) === JSON.stringify(markerDefaults(defaults));
    });
}

export function reconcileSkirmish(active: Ruleset, setup: SkirmishSetup, clearedRoles: Role[]): SkirmishSetup {
  const switched = setup.rulesetId !== active.id;
  const bound = autoBindRoles(active.mechanics);
  const valid = (id?: string | null) => active.mechanics.some(m => m.id === id);
  for (const role of Object.keys(bound) as Role[]) {
    const id = setup.roleBindings[role];
    if (valid(id) || clearedRoles.includes(role)) bound[role] = id;
  }
  const defaults = switched ? createSkirmishSetup(active, emptyBoard()) : setup;
  function team(index: 0 | 1): TeamSetup {
    const old = setup.teams[index];
    const retained = old.roster.filter(r => r.count > 0 && active.units.some(u => u.id === r.unitTemplateId));
    if (!switched && retained.length === old.roster.length && retained.every(r => r.count <= 20)) return old;
    const roster = switched && !retained.length ? defaults.teams[index].roster : retained;
    return { ...old, roster: roster.map(r => ({ ...r, count: Math.min(20, r.count) })) };
  }
  const preset = activePreset(active, defaults);
  const a = team(0), b = team(1);
  const objectives = setup.objectives.map(o => {
    const rule = switched ? (o.kind === 'objective' ? preset?.defaultObjective : preset?.defaultTerminal) : undefined;
    const next = rule ? { ...o, ...markerDefaults(rule) } : o;
    return next.interactMechanicId && !valid(next.interactMechanicId) ? { ...next, interactMechanicId: undefined } : next;
  });
  return {
    ...defaults, boardRef: setup.boardRef, matches: setup.matches, seed: setup.seed, autoSwapSides: setup.autoSwapSides,
    winConditionPresetId: preset?.id ?? null, roleBindings: bound, objectives,
    teams: a === setup.teams[0] && b === setup.teams[1] ? setup.teams : [a, b],
  };
}

export function restoreSkirmish(active: Ruleset, raw: unknown): SkirmishDraft {
  const { clearedRoles, ...saved } = (raw ?? {}) as SkirmishSetup & { clearedRoles?: Role[] };
  const roles = autoBindRoles(active.mechanics);
  const draft = { ...saved, roleBindings: { ...roles, ...saved.roleBindings } };
  if (!validSkirmishDraft(draft)) {
    return { skirmishSetup: reconcileSkirmish(active, createSkirmishSetup(active, emptyBoard()), []), clearedRoles: [] };
  }
  if (draft.teams[0].team === 'B') draft.teams.reverse();
  const cleared = (Object.keys(roles) as Role[]).filter(role => draft.roleBindings[role] === null
    && (!Array.isArray(clearedRoles) || clearedRoles.includes(role)));
  return { skirmishSetup: reconcileSkirmish(active, draft, cleared), clearedRoles: cleared };
}
