import { profileStatBonuses } from './content';
import type { BattleAction, BattleRuntime, BattleRules } from './battleRuntimeTypes';

export type BattleActionCostKey = 'move'|'ranged'|'melee'|'hack'|'interact'|'capture'|'demolish';
export type BattleResourceCostKey = BattleActionCostKey|'react';

export function actionCost(rules: BattleRules, key: BattleActionCostKey): number {
  return rules.actionCosts?.[key] ?? 1;
}

/** The AP grant this unit would receive from its current live stat. */
export function actionBudget(runtime: BattleRuntime, id: string): number {
  const unit = runtime.setup.units.find(candidate => candidate.id === id);
  if (!unit) throw new Error(`Unit "${id}" was not found.`);
  const statId = runtime.rules.actionStatId;
  if (typeof statId !== 'string') return runtime.rules.actionsPerUnit;
  const live = unit.stats[statId] ?? 0;
  const bonus = profileStatBonuses(runtime.setup.content, unit.profileSnapshot)[statId] ?? 0;
  return Math.max(0, Math.min(1000, Math.floor(live + bonus)));
}

/** The immutable grant snapshot currently backing this unit's AP. */
export function grantedBudget(runtime: BattleRuntime, id: string): number {
  return runtime.actionLimits?.[id] ?? runtime.rules.actionsPerUnit;
}

export function canAffordAction(runtime: BattleRuntime, id: string, key: BattleActionCostKey): boolean {
  return (runtime.actions[id] ?? 0) >= actionCost(runtime.rules, key) && canAffordResources(runtime,id,key);
}

export function resourceCostsFor(rules: BattleRules, key: BattleResourceCostKey): Array<{statId:string;amount:number}> {
  return rules.resourceCosts?.[key] ?? [];
}

export function canAffordResources(runtime: BattleRuntime, id: string, key: BattleResourceCostKey): boolean {
  const unit = runtime.setup.units.find(candidate => candidate.id === id);
  if (!unit) return false;
  return resourceCostsFor(runtime.rules,key).every(cost => {
    const stat = runtime.setup.content.stats.find(candidate => candidate.id === cost.statId);
    const floor = stat ? Math.max(0,stat.min) : 0;
    return !!stat && (cost.amount === 0 || (unit.stats[cost.statId] ?? 0) - cost.amount >= floor);
  });
}

export function actionCostKey(action: BattleAction): BattleActionCostKey | null {
  if (action.type === 'attack') return action.mode;
  if (action.type === 'move' || action.type === 'hack' || action.type === 'interact' || action.type === 'capture' || action.type === 'demolish') return action.type;
  return null;
}
