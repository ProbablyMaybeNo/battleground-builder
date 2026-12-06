/** Pure decisions behind the Battle setup steps: selection, placement order, rules and readiness. */
import { defaultBattleRules } from './battleRuntime';
import type { BattleRules } from './battleRuntimeTypes';
import { MAX_UNIT_NUMBER, type Team } from './content';
import { deploymentReadiness, type BattleSetup, type DeployedUnit } from './deployment';
import { applyGameSystem, type GameSystem } from './gameSystem';
import type { Mechanic } from './mechanics';
import { rosterColor, rosterNumbers } from './rosterIdentity';
import { guidedDeploymentTurn } from './settlementsDeployment';
import type { SetupStep } from '../state/battleNav';

/**
 * Nothing is chosen for the user, except that two teams are the only possible pairing.
 * `chosen` is null until the user has picked something.
 */
export function selectedTeams(teams: ReadonlyArray<{ id: string }>, chosen: readonly string[] | null): string[] {
  if (chosen) return chosen.filter(id => teams.some(team => team.id === id));
  return teams.length === 2 ? teams.map(team => team.id) : [];
}

export const sameTeams = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every(id => b.includes(id));

/**
 * The model to arm after `placedId`: the next reserve model of the same team, then of the following
 * teams. Guided Settlements deployment decides the team itself. Null when everyone is placed.
 */
export function nextReserve(setup: BattleSetup, placedId: string): string | null {
  const placed = setup.units.find(unit => unit.id === placedId);
  if (!placed) return null;
  const guided = setup.rulesPack?.deployment ? guidedDeploymentTurn(setup) : undefined;
  if (guided === null) return null;
  const start = setup.teamIds.indexOf(placed.teamId);
  const teams = guided ? [guided] : setup.teamIds.map((_, offset) => setup.teamIds[(start + offset) % setup.teamIds.length]);
  const from = setup.units.indexOf(placed);
  for (const teamId of teams) {
    const reserve = setup.units.filter(unit => unit.teamId === teamId && !unit.position);
    const next = reserve.find(unit => setup.units.indexOf(unit) > from) ?? reserve[0];
    if (next) return next.id;
  }
  return null;
}

/** Ring styles tell rosters apart without colour. */
export const RING_STYLES = ['solid', 'dashed', 'double', 'dotted'] as const;
export type RingStyle = typeof RING_STYLES[number];
export const ringStyle = (rosterIndex: number): RingStyle => RING_STYLES[Math.max(0, rosterIndex) % RING_STYLES.length];

export function relativeLuminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map(at => {
    const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** Black or white, whichever reads better on the roster colour (one of them always reaches 4.5:1). */
export const markerText = (hex: string): 'var(--bg)' | 'var(--text)' => (relativeLuminance(hex) + 0.05) / 0.05 >= 1.05 / (relativeLuminance(hex) + 0.05) ? 'var(--bg)' : 'var(--text)';

export interface RosterLook { color: string; ring: RingStyle }
export function rosterLook(teams: ReadonlyArray<Pick<Team, 'id' | 'color'>>, teamId: string): RosterLook {
  const index = teams.findIndex(team => team.id === teamId);
  return { color: rosterColor(teams[index] ?? {}, index), ring: ringStyle(index) };
}

/** Each deployed model's roster number, in the roster order the units were created in. */
export function unitNumbers(setup: BattleSetup): Record<string, number | null> {
  const result: Record<string, number | null> = {};
  for (const teamId of setup.teamIds) {
    const team = setup.content.teams.find(candidate => candidate.id === teamId);
    const numbers = team ? rosterNumbers(team).flat() : [];
    setup.units.filter(unit => unit.teamId === teamId).forEach((unit, index) => {
      const value = numbers[index];
      result[unit.id] = value !== undefined && value !== null && value <= MAX_UNIT_NUMBER ? value : null;
    });
  }
  return result;
}

export const OVERRIDE_KEYS = [
  'healthStatId', 'armorStatId', 'movementStatId', 'turnMode', 'initiativeStatId', 'actionsPerUnit', 'moveAllowance', 'rangedRange', 'meleeRange',
  'interactionRange', 'damage', 'dangerousDamage', 'penetration', 'roundLimit',
] as const;
export type OverrideKey = typeof OVERRIDE_KEYS[number];
export type BattleOverrides = Partial<Pick<BattleRules, OverrideKey>>;

export interface BattleChoices {
  overrides: BattleOverrides;
  attackId: string;
  hackId: string;
  objectiveId: string | null;
  objectivePoints: number | null;
}

/** The game system's rules for this setup, before anything chosen for this battle. */
export const inheritedRules = (setup: BattleSetup, system: GameSystem): BattleRules => applyGameSystem(defaultBattleRules(setup), system, setup.content);

/** Inherited rules plus this battle's overrides, checks and objective. Nothing here is written to the setup. */
export function battleRules(setup: BattleSetup, system: GameSystem, choices: BattleChoices, mechanics: readonly Mechanic[]): BattleRules {
  const next: BattleRules = { ...inheritedRules(setup, system), ...choices.overrides };
  const attack = mechanics.find(mechanic => mechanic.id === choices.attackId);
  const hacking = mechanics.find(mechanic => mechanic.id === choices.hackId);
  if (attack) next.attack = attack;
  if (hacking) next.hacking = hacking;
  if (choices.objectiveId && setup.board.markers.some(marker => marker.id === choices.objectiveId && marker.type === 'objective')) next.objectiveId = choices.objectiveId;
  if (choices.objectivePoints !== null) next.objectivePoints = choices.objectivePoints;
  return next;
}

export interface ReadinessItem {
  id: string;
  ready: boolean;
  text: string;
  /** The step that fixes an unmet item. */
  fix?: SetupStep;
}

const teamName = (setup: BattleSetup, id: string) => setup.content.teams.find(team => team.id === id)?.name ?? 'Unnamed team';

/** "Place Bravo Trooper ×2, Alpha Scout" */
export function reserveList(units: readonly DeployedUnit[], limit = 3): string {
  const counts = new Map<string, number>();
  for (const unit of units) counts.set(unit.profileSnapshot.name, (counts.get(unit.profileSnapshot.name) ?? 0) + 1);
  const parts = [...counts].map(([name, count]) => count > 1 ? `${name} ×${count}` : name);
  return parts.slice(0, limit).join(', ') + (parts.length > limit ? ` and ${parts.length - limit} more` : '');
}

export function placementItems(setup: BattleSetup, reserveIds: Set<string> = new Set()): ReadinessItem[] {
  const needed = setup.units.filter(unit => !reserveIds.has(unit.id));
  const waiting = needed.filter(unit => !unit.position);
  const placed = `${needed.length - waiting.length} of ${needed.length} models placed`;
  const items: ReadinessItem[] = [{ id: 'placement', ready: needed.length > 0 && !waiting.length, fix: 'deploy',
    text: !needed.length ? 'No models are selected for deployment' : waiting.length ? `${placed} · Place ${reserveList(waiting)}` : placed }];
  let issues: string[];
  try { issues = deploymentReadiness(setup, reserveIds); } catch (error) { issues = [(error as Error).message]; }
  // The count above already says what is unplaced; keep only position and coherency problems.
  issues.filter(issue => !/place every|no models are selected/i.test(issue)).forEach((issue, index) => items.push({ id: `position-${index}`, ready: false, text: issue, fix: 'deploy' }));
  return items;
}

/** Everything a standard battle needs before it can start. */
export function readiness(setup: BattleSetup, rules: BattleRules, reserveIds: Set<string> = new Set()): ReadinessItem[] {
  const names = setup.teamIds.map(id => teamName(setup, id)).join(', ');
  const count = setup.teamIds.length;
  const health = setup.content.stats.some(stat => stat.id === rules.healthStatId);
  const items: ReadinessItem[] = [
    { id: 'teams', ready: count >= 2, fix: 'teams', text: count >= 2 ? `${count} teams selected (${names})` : `A battle needs at least two teams · only ${names} selected` },
    ...placementItems(setup, reserveIds),
    { id: 'health', ready: health, fix: 'rules', text: health ? `Health stat: ${setup.content.stats.find(stat => stat.id === rules.healthStatId)!.name}` : 'No health stat chosen' },
  ];
  if (health) {
    const dead = setup.units.filter(unit => (unit.stats[rules.healthStatId] ?? 0) <= 0);
    if (dead.length) items.push({ id: 'dead', ready: false, fix: 'deploy', text: `Every model needs health above 0 · check ${reserveList(dead)}` });
  }
  if (rules.turnMode === 'initiative-unit') {
    const stat = setup.content.stats.find(candidate => candidate.id === rules.initiativeStatId);
    const ready = !!stat && setup.units.every(unit => Number.isFinite(unit.stats[stat.id]));
    items.push({ id: 'initiative', ready, fix: 'rules', text: ready ? `Initiative stat: ${stat!.name}` : stat ? `Every model needs the ${stat.name} stat for initiative` : 'No initiative stat chosen' });
  }
  items.push({ id: 'checks', ready: true, text: `Attack check: ${rules.attack.name} · Hacking check: ${rules.hacking.name}` });
  return items;
}

/** The step a saved or running setup should reopen on. */
export function suggestedStep(setup: BattleSetup, system: GameSystem): SetupStep {
  if (setup.units.some(unit => !unit.position)) return 'deploy';
  if (setup.rulesPack) return 'review';
  return readiness(setup, inheritedRules(setup, system)).some(item => !item.ready && item.fix === 'rules') ? 'rules' : 'review';
}
