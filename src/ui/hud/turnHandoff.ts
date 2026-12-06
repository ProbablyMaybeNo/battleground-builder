import { activationCandidates, canUnitAct } from '../../simulation/battleActivations';
import type { BattleRuntime } from '../../simulation/battleRuntimeTypes';

const living = (runtime: BattleRuntime, id: string): boolean => {
  const unit = runtime.setup.units.find(candidate => candidate.id === id);
  return !!unit && unit.position !== null && !runtime.eliminated.includes(id) && (unit.stats[runtime.rules.healthStatId] ?? 0) > 0;
};

/** The unit that should be selected after a turn or activation changes. Always on the active team when one is alive. */
export function handoffUnitId(runtime: BattleRuntime): string | null {
  const mode = runtime.rules.turnMode ?? 'team';
  const team = runtime.teamOrder[runtime.turnIndex % Math.max(1, runtime.teamOrder.length)];
  if (mode !== 'team') {
    const acting = runtime.activation?.unitIds.find(id => canUnitAct(runtime, id));
    if (acting) return acting;
    const next = activationCandidates(runtime)[0];
    if (next) return next;
  }
  return runtime.setup.units.find(unit => unit.teamId === team && living(runtime, unit.id))?.id
    ?? runtime.setup.units.find(unit => unit.teamId === team)?.id
    ?? null;
}

/** Changes when the active team or its activation changes, and not when the player merely picks another unit. */
export function turnKey(runtime: BattleRuntime): string {
  return [
    runtime.id,
    runtime.round,
    runtime.turnIndex,
    runtime.activation?.unitIds.join(',') ?? '',
    runtime.activation?.completed.length ?? 0,
  ].join(':');
}
