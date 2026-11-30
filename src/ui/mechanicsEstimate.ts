import type {Mechanic} from '../simulation/mechanics';

/** Mechanic fields that change an Estimate success chance sample. Name and id do not. */
const ESTIMATE_FIELDS = [
 'sides', 'count', 'mode', 'modifier', 'goal', 'target', 'poolThreshold',
 'defenderSides', 'defenderCount', 'defenderModifier', 'ties',
 'rerollOnes', 'explodeMax', 'autoFailLowest', 'autoPassHighest',
 'bindings', 'advanced',
] as const satisfies readonly (keyof Mechanic)[];

export function mechanicEditChangesEstimate(patch: Partial<Mechanic>): boolean {
 return ESTIMATE_FIELDS.some(field => Object.hasOwn(patch, field));
}
