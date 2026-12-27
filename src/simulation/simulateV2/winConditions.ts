import type { Board } from '../../domain/model';
import { defaultTerrainTags, type SkirmishSetup, type Team, type TeamSetup } from './skirmishTypes';
import type { RoleBindings, WinConditionPreset } from './skirmishTypes';
import type { Mechanic, Ruleset } from './types';

export function starterWinConditions(): WinConditionPreset[] {
  const hold: WinConditionPreset = {
    id: 'hold-hack', name: 'Hold & Hack', activation: 'alternating', rounds: 4, actionBudget: 'move_plus_action',
    allowDuplicateActions: false, meleeLocksMovement: true, wipeoutEndsMatch: true, killVp: 0,
    tieBreakers: ['surviving_units', 'surviving_hp', 'total_damage', 'draw'],
    defaultObjective: { trigger: 'hold_uncontested', vp: 1, timing: 'each_round', rangeInches: 3 },
    defaultTerminal: { trigger: 'interact', vp: 2, timing: 'once', rangeInches: 2 },
  };
  return [hold, {
    ...hold, id: 'annihilation', name: 'Annihilation', rounds: 5, actionBudget: 'two_ap', killVp: 1,
    tieBreakers: [...hold.tieBreakers], defaultObjective: { ...hold.defaultObjective, vp: 0 },
    defaultTerminal: { ...hold.defaultTerminal, vp: 0 },
  }, {
    ...hold, id: 'objective-control', name: 'Objective Control', activation: 'igougo', rounds: 5,
    tieBreakers: [...hold.tieBreakers], defaultObjective: { ...hold.defaultObjective, trigger: 'outnumber', vp: 2 },
    defaultTerminal: { ...hold.defaultTerminal, trigger: 'first_touch', vp: 1 },
  }];
}

export function autoBindRoles(mechanics: Mechanic[]): RoleBindings {
  const find = (pattern: RegExp) => mechanics.find(m => pattern.test(m.name))?.id ?? null;
  const ranged = mechanics.filter(m => !/melee|brawl|reaction|overwatch/i.test(m.name));
  const attacks = ranged.filter(m => /attack|hit|shoot|ranged/i.test(m.name));
  return {
    rangedAttack: attacks.find(m => m.isCore)?.id ?? attacks[0]?.id ?? ranged.find(m => m.isCore)?.id ?? null,
    damage: find(/damage|wound/i), meleeAttack: find(/melee|brawl/i), defence: find(/defen[cs]e|save|armou?r/i),
    interact: find(/interact|hack|objective/i), morale: find(/morale|break/i), reaction: find(/reaction|overwatch/i),
  };
}

// Copy the preset into editable setup data so later preset changes cannot alter a run.
export function createSkirmishSetup(ruleset: Ruleset, board: Board, preset = ruleset.winConditions[0]): SkirmishSetup {
  const { id, name: _, defaultObjective, defaultTerminal, ...battle } = structuredClone(preset ?? starterWinConditions()[0]);
  const team = (team: Team): TeamSetup => ({
    team, name: 'Team ' + team, spawnEdge: 'auto', spawnDepthInches: 6, aiPosture: 'balanced',
    roster: ruleset.units.filter(u => u.team === team).map(u => ({ unitTemplateId: u.id, count: u.count })),
  });
  return {
    ...battle, mode: 'full_skirmish', rulesetId: ruleset.id, boardRef: null, winConditionPresetId: preset ? id : null,
    roleBindings: autoBindRoles(ruleset.mechanics), teams: [team('A'), team('B')], firstTurn: 'random',
    rerollInitiativeEachRound: true, unevenActivations: 'finish_remaining', terrainTags: defaultTerrainTags(),
    objectives: board.markers.flatMap(m => m.type === 'objective' || m.type === 'terminal' ? [{
      ...(m.type === 'objective' ? defaultObjective : defaultTerminal), markerId: m.id, label: m.name || m.id, kind: m.type,
    }] : []),
    matches: 100, autoSwapSides: true, seed: 42,
  };
}
