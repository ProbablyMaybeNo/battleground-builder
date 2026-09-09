import type { BattleRuntime } from './battleRuntimeTypes';

const living = (runtime: BattleRuntime, id: string): boolean => {
  const unit = runtime.setup.units.find(candidate => candidate.id === id);
  return !!unit && unit.position !== null && !runtime.eliminated.includes(id) && (unit.stats[runtime.rules.healthStatId] ?? 0) > 0;
};

/** Units that may be selected for a new activation in the current team. */
export function activationCandidates(runtime: BattleRuntime): string[] {
  if (!runtime.activation || runtime.activation.unitIds.length > 0) return [];
  if ((runtime.rules.turnMode ?? 'team') === 'initiative-unit') {
    const next = initiativeQueue(runtime)[0];
    return next ? [next] : [];
  }
  const team = runtime.teamOrder[runtime.turnIndex];
  const completed = new Set(runtime.activation.completed);
  return runtime.setup.units.filter(unit => unit.teamId === team && living(runtime, unit.id) && !completed.has(unit.id)).map(unit => unit.id);
}

/** Remaining living units in their frozen initiative order. */
export function initiativeQueue(runtime: BattleRuntime): string[] {
  if ((runtime.rules.turnMode ?? 'team') !== 'initiative-unit' || !runtime.initiative) return [];
  const completed = new Set(runtime.activation?.completed ?? []);
  return runtime.initiative.order.filter(id => living(runtime, id) && !completed.has(id));
}

/** Whether a unit can spend an action under the current activation state. */
export function canUnitAct(runtime: BattleRuntime, id: string): boolean {
  const unit = runtime.setup.units.find(candidate => candidate.id === id);
  if (!unit || !living(runtime, id) || (runtime.actions[id] ?? 0) < 1) return false;
  if ((runtime.rules.turnMode ?? 'team') === 'team') return unit.teamId === runtime.teamOrder[runtime.turnIndex];
  return !!runtime.activation?.unitIds.includes(id);
}

export function activationGroup(runtime: BattleRuntime, actorId: string): string[] {
  const actor = runtime.setup.units.find(unit => unit.id === actorId);
  if (!actor) return [];
  if ((runtime.rules.turnMode ?? 'team') !== 'alternating-squad' || !actor.squadId) return [actorId];
  return runtime.setup.units.filter(unit => unit.teamId === actor.teamId && unit.squadId === actor.squadId && living(runtime, unit.id)).map(unit => unit.id);
}

export function hasLivingUncompleted(runtime: BattleRuntime, teamId: string): boolean {
  const completed = new Set(runtime.activation?.completed ?? []);
  return runtime.setup.units.some(unit => unit.teamId === teamId && living(runtime, unit.id) && !completed.has(unit.id));
}
