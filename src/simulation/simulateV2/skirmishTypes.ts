import type { BoardRef, Heatmap, ReplayFrame } from './types';

export type ActivationMode = 'alternating' | 'igougo' | 'initiative';
export type ActionBudgetKind = 'move_plus_action' | 'two_ap' | 'one_action';
export type AiPosture = 'balanced' | 'objective_first' | 'aggressive' | 'defensive';
export type ObjectiveTrigger = 'hold_uncontested' | 'outnumber' | 'interact' | 'first_touch';
export type ObjectiveTiming = 'each_round' | 'once';
export type TieBreaker = 'surviving_units' | 'surviving_hp' | 'total_damage' | 'draw';
export type SpawnEdge = 'auto' | 'west' | 'east' | 'north' | 'south';
export type Team = 'A' | 'B';

export interface RoleBindings {
  rangedAttack: string | null;
  damage: string | null;
  meleeAttack: string | null;
  defence: string | null;
  interact: string | null;
  morale: string | null;
  reaction: string | null;
}

export interface ObjectiveRule {
  markerId: string;
  label: string;
  kind: 'objective' | 'terminal';
  trigger: ObjectiveTrigger;
  vp: number;
  timing: ObjectiveTiming;
  rangeInches: number;
  interactMechanicId?: string | null;
}
export type MarkerDefaults = Omit<ObjectiveRule, 'markerId' | 'label' | 'kind'>;

export interface TerrainTagMap {
  blockingTags: string[];
  coverTags: string[];
  difficultTags: string[];
}

export function defaultTerrainTags(): TerrainTagMap {
  return {
    blockingTags: ['wall', 'building', 'blocking'],
    coverTags: ['cover', 'barricade', 'crate', 'low_wall', 'ruin'],
    difficultTags: ['difficult', 'rubble', 'water', 'mud'],
  };
}

interface BattleRules {
  activation: ActivationMode;
  rounds: number;
  actionBudget: ActionBudgetKind;
  allowDuplicateActions: boolean;
  meleeLocksMovement: boolean;
  wipeoutEndsMatch: boolean;
  killVp: number;
  tieBreakers: TieBreaker[];
}

export interface WinConditionPreset extends BattleRules {
  id: string;
  name: string;
  defaultObjective: MarkerDefaults;
  defaultTerminal: MarkerDefaults;
}

export interface TeamSetup {
  team: Team;
  name: string;
  roster: { unitTemplateId: string; count: number }[];
  spawnEdge: SpawnEdge;
  spawnDepthInches: number;
  aiPosture: AiPosture;
}

export interface SkirmishSetup extends BattleRules {
  mode: 'full_skirmish';
  rulesetId: string;
  boardRef: BoardRef | null;
  winConditionPresetId: string | null;
  roleBindings: RoleBindings;
  teams: [TeamSetup, TeamSetup];
  firstTurn: 'random' | 'team_a' | 'team_b';
  rerollInitiativeEachRound: boolean;
  unevenActivations: 'finish_remaining' | 'pass_token';
  terrainTags: TerrainTagMap;
  objectives: ObjectiveRule[];
  matches: 10 | 100 | 1000;
  autoSwapSides: boolean;
  seed: number;
}

export interface SkirmishMatchRecord {
  matchIndex: number;
  swappedSides: boolean;
  firstTeam: Team;
  winner: Team | 'draw';
  endedBy: 'rounds' | 'wipeout';
  roundsPlayed: number;
  teamAVp: number;
  teamBVp: number;
  teamAObjectiveVp: number;
  teamBObjectiveVp: number;
  teamAKillVp: number;
  teamBKillVp: number;
  teamASurviving: number;
  teamBSurviving: number;
  teamADamage: number;
  teamBDamage: number;
  markerVp: Record<string, { A: number; B: number }>;
}

export interface SkirmishSummary {
  matches: number;
  teamAWins: number;
  teamBWins: number;
  draws: number;
  teamAWinRate: number;
  teamBWinRate: number;
  drawRate: number;
  teamAWinRateCi95: [number, number];
  teamBWinRateCi95: [number, number];
  sideBias: {
    enabled: boolean;
    normalTeamAWinRate: number;
    swappedTeamAWinRate: number;
    delta: number;
    firstTurnWinRate: number;
  };
  avgTeamAVp: number;
  avgTeamBVp: number;
  avgTeamAObjectiveVp: number;
  avgTeamBObjectiveVp: number;
  avgTeamAKillVp: number;
  avgTeamBKillVp: number;
  avgRounds: number;
  wipeoutRate: number;
  perMarker: (Pick<ObjectiveRule, 'markerId' | 'label' | 'kind'> & {
    avgTeamAVp: number; avgTeamBVp: number; contestedRounds: number;
  })[];
  records: SkirmishMatchRecord[];
  heatmap: Heatmap[];
  samples: { index: number; winner: Team | 'draw'; swappedSides: boolean; turns: number; frames: ReplayFrame[] }[];
}

export class UnsupportedRuleError extends Error {
  constructor(public code: string, public details?: string) {
    super(details ?? code);
    this.name = 'UnsupportedRuleError';
  }
}
