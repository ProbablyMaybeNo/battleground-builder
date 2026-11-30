import type {ContentDocument, StatDefinition} from './content';
import type {Mechanic} from './mechanics';

export const STAT_IN_USE_MESSAGE = 'This stat is used by a profile, equipment item, or weapon check. Remove those references first.';

/** Save a stat definition without copying its minimum onto existing profiles. */
export function applySavedStat(content: ContentDocument, stat: StatDefinition, isNew: boolean): ContentDocument {
 return {
  ...content,
  stats: isNew ? [...content.stats, stat] : content.stats.map(item => item.id === stat.id ? stat : item),
 };
}

function weaponCheckUsesStat(check: Mechanic | null | undefined, statId: string): boolean {
 if (!check) return false;
 if (check.bindings?.some(binding => binding.statId === statId)) return true;
 return check.advanced?.rules?.some(rule =>
  rule.conditions.some(condition => (condition.source === 'actor' || condition.source === 'target') && condition.key === statId)
  || rule.costs.some(cost => cost.key === statId)
  || rule.effects.some(effect => effect.operation !== 'status' && effect.key === statId),
 ) ?? false;
}

/**
 * A stored profile value, equipment modifier, or weapon-check binding is a use.
 * A missing profile key is not: readers show that stat's minimum until a designer saves one.
 */
export function statUseRefusal(content: ContentDocument, statId: string): string | null {
 const usedByProfile = content.profiles.some(profile => Object.prototype.hasOwnProperty.call(profile.stats, statId));
 const usedByEquipment = content.equipment?.some(item => Object.prototype.hasOwnProperty.call(item.statModifiers, statId)) ?? false;
 const usedByCheck = content.equipment?.some(item => weaponCheckUsesStat(item.weapon?.check, statId)) ?? false;
 return usedByProfile || usedByEquipment || usedByCheck ? STAT_IN_USE_MESSAGE : null;
}
