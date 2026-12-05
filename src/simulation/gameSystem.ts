/**
 * Game-system rules set up in Library → Game system and used as every new battle's starting rules.
 * Only values the user has changed are stored; the rest keep coming from `defaultBattleRules`.
 * The key is new and additive: no existing `nexus.*` key changes, and full backups include it.
 */
import { defaultBattleRules } from './battleRuntime';
import type { BattleRules } from './battleRuntimeTypes';
import type { ContentDocument } from './content';
import type { BattleSetup } from './deployment';
import { defaultMilestoneConfiguration, parseMilestoneConfiguration, starterPools, validateMilestoneConfiguration, type MilestoneConfiguration } from './milestoneDefinitions';
import type { Board } from '../domain/model';

export const GAME_SYSTEM_KEY = 'nexus.game-system.v1';
export const DEFAULT_ROUND_LIMIT = 6;

export const GAME_RULE_KEYS = [
  'healthStatId', 'armorStatId', 'movementStatId', 'turnMode', 'initiativeStatId', 'initiativeDirection', 'reactions', 'resourceRecovery', 'resourceCosts',
  'actionStatId', 'actionCosts', 'actionsPerUnit', 'moveAllowance', 'rangedRange', 'meleeRange', 'interactionRange', 'damage', 'dangerousDamage', 'penetration', 'roundLimit',
] as const;
export type GameRules = Partial<Pick<BattleRules, typeof GAME_RULE_KEYS[number]>>;
export interface GameSystem { version: 1; rules: GameRules; package?: MilestoneConfiguration }

const emptySystem = (): GameSystem => ({ version: 1, rules: {} });
const TURN_MODES = ['team', 'alternating-unit', 'alternating-squad', 'initiative-unit'];
const NUMBERS = ['actionsPerUnit', 'moveAllowance', 'rangedRange', 'meleeRange', 'interactionRange', 'damage', 'dangerousDamage', 'penetration', 'roundLimit'] as const;

/** Defensive: unreadable or wrong-shaped values fall back to defaults and never throw. */
export function parseGameSystem(raw: string | null): GameSystem {
  if (!raw) return emptySystem();
  try {
    const value = JSON.parse(raw) as Partial<GameSystem>;
    if (!value || value.version !== 1 || !value.rules || typeof value.rules !== 'object') return emptySystem();
    const rules = Object.fromEntries(Object.entries(value.rules).filter(([key, entry]) => {
      if (!(GAME_RULE_KEYS as readonly string[]).includes(key)) return false;
      if ((NUMBERS as readonly string[]).includes(key)) return typeof entry === 'number' && Number.isFinite(entry) && entry >= (key === 'actionsPerUnit' ? 1 : 0);
      if (key === 'turnMode') return TURN_MODES.includes(entry as string);
      if (key === 'initiativeDirection') return entry === 'highest' || entry === 'lowest';
      if (key.endsWith('StatId')) return entry === null || typeof entry === 'string';
      if (key === 'resourceRecovery') return Array.isArray(entry);
      return Boolean(entry) && typeof entry === 'object';
    })) as GameRules;
    let pack: MilestoneConfiguration | undefined;
    try { if (value.package) pack = parseMilestoneConfiguration(JSON.stringify(value.package)); } catch { pack = undefined; }
    return { version: 1, rules, ...(pack ? { package: pack } : {}) };
  } catch { return emptySystem(); }
}

export function readGameSystem(): GameSystem {
  try { return parseGameSystem(localStorage.getItem(GAME_SYSTEM_KEY)); } catch { return emptySystem(); }
}
export function writeGameSystem(system: GameSystem): void { localStorage.setItem(GAME_SYSTEM_KEY, JSON.stringify(system)); }

/** Default rules with the game system's values on top. References to stats this content lacks are ignored. */
export function applyGameSystem(base: BattleRules, system: GameSystem, content: Pick<ContentDocument, 'stats'>): BattleRules {
  const known = new Set(content.stats.map(stat => stat.id));
  const next: BattleRules = { ...base, roundLimit: DEFAULT_ROUND_LIMIT, ...system.rules };
  if (!known.has(next.healthStatId)) next.healthStatId = base.healthStatId;
  for (const key of ['armorStatId', 'movementStatId'] as const) if (next[key] && !known.has(next[key]!)) next[key] = base[key];
  for (const key of ['initiativeStatId', 'actionStatId'] as const) if (next[key] && !known.has(next[key]!)) next[key] = null;
  if (next.resourceCosts) next.resourceCosts = Object.fromEntries(Object.entries(next.resourceCosts).map(([action, costs]) => [action, costs.filter(cost => known.has(cost.statId))])) as BattleRules['resourceCosts'];
  if (next.resourceRecovery) next.resourceRecovery = next.resourceRecovery.filter(entry => known.has(entry.statId));
  return next;
}

/** Merge only what an editor actually changed into the stored rules. */
export function changedRules(stored: GameRules, before: BattleRules, after: BattleRules): GameRules {
  const next = { ...stored } as Record<string, unknown>;
  for (const key of GAME_RULE_KEYS) {
    if (JSON.stringify(before[key]) === JSON.stringify(after[key])) continue;
    if (after[key] === undefined) delete next[key];
    else next[key] = after[key];
  }
  return next as GameRules;
}

const standIn = (content: ContentDocument, board: Board): BattleSetup => ({ schema: 'nexus.battle_setup', version: 1, id: 'library.game-system', board, content, teamIds: [], units: [] });

/**
 * The actions and effects package shown in the Library before the user has saved one. With a battle
 * set up, this is the starter Battle itself would build, including that setup's team and squad pools.
 */
export function defaultPackage(content: ContentDocument, board: Board, deployed?: BattleSetup | null): MilestoneConfiguration {
  const setup = deployed ?? standIn(content, board);
  const rules = defaultBattleRules(setup);
  return defaultMilestoneConfiguration(setup, rules.attack, rules.hacking);
}

/** What the editor's Save would make of a package, minus the counters it bumps on every Save. */
function authored(pack: MilestoneConfiguration): string {
  const next = validateMilestoneConfiguration(pack);
  return JSON.stringify({ ...next, revision: 0, system: { ...next.system, revision: 0, name: next.name } });
}

/**
 * Store a package saved from the editor. Saving without changing anything stores nothing, so the next
 * battle keeps whatever it would otherwise have had. Returns `system` itself in that case.
 */
export function withAuthoredPackage(system: GameSystem, opened: MilestoneConfiguration, saved: MilestoneConfiguration): GameSystem {
  return authored(opened) === authored(saved) ? system : { ...system, package: saved };
}

/**
 * An edited package holds only the pools it was seeded from. Add the starter pools, with their refill
 * rules, for any team or squad in this battle that has none. Nothing the package defines is changed.
 * A pool counts as present by its id, or by any pool with the same scope and owner.
 */
export function withStarterPools(pack: MilestoneConfiguration, setup?: BattleSetup | null): MilestoneConfiguration {
  if (!setup) return pack;
  const starter = starterPools(setup);
  const missing = starter.pools.filter(pool => !pack.pools.some(own => own.id === pool.id || (own.scope === pool.scope && own.ownerId === pool.ownerId)));
  if (!missing.length) return pack;
  const added = new Set(missing.map(pool => pool.id));
  const taken = new Set(pack.recovery.map(rule => rule.id));
  const refills = starter.recovery.filter(rule => rule.target.kind === 'shared' && added.has(rule.target.poolId) && !taken.has(rule.id));
  return { ...pack, pools: [...pack.pools, ...missing], recovery: [...pack.recovery, ...refills] };
}

/** Point a saved package at the stats and content of the battle being set up. Throws if it no longer fits. */
export function packageForSetup(pack: MilestoneConfiguration, setup: BattleSetup): MilestoneConfiguration {
  const next = structuredClone(withStarterPools(pack, setup));
  next.system.stats = setup.content.stats.map(stat => ({ id: stat.id, version: 1, name: stat.name, value: structuredClone(stat) }));
  next.system.content = [{ id: setup.content.id, version: setup.content.version, name: setup.content.name, value: structuredClone(setup.content) }] as MilestoneConfiguration['system']['content'];
  return validateMilestoneConfiguration(next);
}
