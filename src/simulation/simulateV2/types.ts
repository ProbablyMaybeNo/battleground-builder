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
  winConditions: [];
  updatedAt: string;
}

export interface TestSequenceStep {
  mechanicId: string;
  activeModifierIds: string[];
  onPass: 'next' | 'stop';
}

// M3 extends this selection with a board, spread, units and runs per variant.
export interface SequenceSetup {
  mode: 'mechanic_test';
  rulesetId: string;
  sequence: TestSequenceStep[];
}
