import type { SkirmishSetup, SkirmishSummary, WinConditionPreset } from './skirmishTypes';

export const diceTypes = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100'] as const;
export type DiceType = typeof diceTypes[number];
export const rollModes = {
  sum: 'Sum', keep_highest: 'Highest', keep_lowest: 'Lowest', count_successes: 'Count successes', pool: 'Pool',
} as const;
export type RollMode = keyof typeof rollModes;

export type TargetRule =
  | { kind: 'none' }
  | { kind: 'gte'; value: number }
  | { kind: 'lte_stat'; statId: string }
  | { kind: 'opposed' };

export type BoardTrigger =
  | { kind: 'always' }
  | { kind: 'near_terrain'; tag: string; withinInches: number }
  | { kind: 'range_gt'; inches: number };

export type Modifier = { id: string; label?: string; trigger?: BoardTrigger } & (
  | { type: 'flat_bonus'; value: number }
  | { type: 'extra_dice'; count: number; keep?: 'highest' | 'lowest' }
  | { type: 'reroll'; condition: 'ones' | 'fails' | 'all'; maxRerolls: number }
  | { type: 'advantage'; keep: 'highest' | 'lowest' }
  | { type: 'exploding'; on: 'max' | number }
  | { type: 'target_shift'; delta: number }
  | { type: 'auto_pass_fail'; outcome: 'pass' | 'fail'; onNatural: number }
);
export type ModifierKind = Modifier['type'];

export interface Mechanic {
  id: string;
  name: string;
  isCore: boolean;
  diceCount: number;
  diceType: DiceType;
  rollMode: RollMode;
  target?: TargetRule;
  modifiers: Modifier[];
}

export interface UnitTemplate {
  id: string;
  name: string;
  team: 'A' | 'B';
  count: number;
  moveInches: number;
  rangeInches: number;
  hp: number;
}

export interface Ruleset {
  id: string;
  name: string;
  mechanics: Mechanic[];
  units: UnitTemplate[];
  winConditions: WinConditionPreset[];
  winConditionsInitialized?: boolean;
  updatedAt: string;
}

export interface TestSequenceStep {
  mechanicId: string;
  activeModifierIds: string[];
  onPass: 'next' | 'stop';
}

export type BoardRef = { source: 'local' | 'account' | 'legacy' | 'sample'; id: string };
export const letters = ['A', 'B', 'C', 'D', 'E'] as const;
export type VariantId = typeof letters[number];
export type VariantValue = number | DiceType;
export interface VariantTarget {
  stepIndex: number;
  path: 'target.value' | 'diceCount' | 'diceType' |
    `modifier:${string}.${'value' | 'delta' | 'count' | 'maxRerolls' | 'on' | 'onNatural' | 'trigger.inches' | 'trigger.withinInches'}`;
}
export interface VariantSpread {
  enabled: boolean;
  target: VariantTarget | null;
  variants: { id: VariantId; value: VariantValue; isBaseline: boolean }[];
}
export interface SequenceSetup {
  mode: 'mechanic_test';
  rulesetId: string;
  boardRef: BoardRef | null;
  sequence: TestSequenceStep[];
  spread: VariantSpread;
  runsPerVariant: 10 | 100 | 1000;
  testUnits: UnitTemplate[];
}

export interface Point { x: number; y: number }
export interface ReplayUnit extends Point {
  id: string; team: 'A' | 'B'; number: number; hp: number; alive: boolean;
}
export interface ReplayEvent extends Point {
  type: 'move' | 'hit' | 'kill' | 'objective';
  unitId: string;
  targetId?: string;
}
export interface ReplayFrame { turn: number; units: ReplayUnit[]; events: ReplayEvent[] }
export interface Heatmap {
  layer: 'kills' | 'hits' | 'movement' | 'objectives';
  cellInches: number;
  columns: number;
  rows: number;
  cells: (Point & { count: number })[];
}
export interface VariantResult {
  id: VariantId;
  value: VariantValue | 'Baseline';
  runs: number;
  attempts: number;
  passRate: number;
  netOutcomeRate: number;
  winRate: number;
  outcome: { mean: number; min: number; max: number; p10: number; p50: number; p90: number };
  funnel: { stepIndex: number; label: string; passes: number; passRate: number }[];
  heatmap: Heatmap[];
  samples: { index: number; turns: number; frames: ReplayFrame[] }[];
}
interface ResultBase {
  partial?: { completed: number; total: number };
  seed: number;
  mechanics: Mechanic[];
  board: { name: string; width: number; depth: number };
  callout: string;
}
export interface MechanicTestResult extends ResultBase {
  setup: SequenceSetup;
  variants: VariantResult[];
  skirmish?: never;
}
export interface SkirmishResult extends ResultBase {
  setup: SkirmishSetup;
  variants: [];
  skirmish: SkirmishSummary;
}
export type SimulationResult = MechanicTestResult | SkirmishResult;
export type SimulationRunResult = SimulationResult & { id: string; completedAt: string };
export type MechanicTestRun = SimulationRunResult & MechanicTestResult;
export type SkirmishRun = SimulationRunResult & SkirmishResult;
export type ReportSnapshot = SimulationRunResult & { savedAt?: string; snapshotId?: string; snapshotName?: string };
