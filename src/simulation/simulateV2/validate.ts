import { diceTypes, rollModes, type BoardTrigger, type Mechanic, type Modifier, type Ruleset, type UnitTemplate } from './types';

const text = (value: unknown) => typeof value === 'string' && value.trim().length > 0;
const positive = (n: number) => Number.isSafeInteger(n) && n > 0;
const distance = (n: number) => Number.isFinite(n) && n >= 0;
const keep = (value: string) => value === 'highest' || value === 'lowest';

function collection<T extends { id: string }>(items: T[], valid: (item: T) => boolean) {
  return Array.isArray(items) && items.every(item => text(item?.id) && valid(item))
    && new Set(items.map(item => item.id)).size === items.length;
}

function validTrigger(trigger: BoardTrigger) {
  switch (trigger?.kind) {
    case 'always': return true;
    case 'near_terrain': return text(trigger.tag) && distance(trigger.withinInches);
    case 'range_gt': return distance(trigger.inches);
    default: return false;
  }
}

function validModifier(m: Modifier) {
  if (m.label !== undefined && typeof m.label !== 'string') return false;
  if (m.trigger !== undefined && !validTrigger(m.trigger)) return false;
  switch (m.type) {
    case 'flat_bonus': return Number.isFinite(m.value);
    case 'extra_dice': return positive(m.count) && (m.keep === undefined || keep(m.keep));
    case 'reroll': return ['ones', 'fails', 'all'].includes(m.condition) && positive(m.maxRerolls);
    case 'advantage': return keep(m.keep);
    case 'exploding': return m.on === 'max' || positive(m.on);
    case 'target_shift': return Number.isFinite(m.delta);
    case 'auto_pass_fail': return ['pass', 'fail'].includes(m.outcome) && positive(m.onNatural);
    default: return false;
  }
}

export function validMechanic(m: Mechanic) {
  const t = m.target;
  return text(m.id) && text(m.name) && typeof m.isCore === 'boolean'
    && positive(m.diceCount) && m.diceCount <= 20 && diceTypes.includes(m.diceType)
    && typeof m.rollMode === 'string' && Object.hasOwn(rollModes, m.rollMode)
    && (t === undefined || t?.kind === 'opposed' || t?.kind === 'none'
      || (t?.kind === 'gte' && Number.isFinite(t.value)) || (t?.kind === 'lte_stat' && text(t.statId)))
    && collection(m.modifiers, validModifier);
}

export function validUnit(u: UnitTemplate) {
  return text(u.id) && text(u.name) && ['A', 'B'].includes(u.team) && positive(u.count)
    && positive(u.hp) && distance(u.moveInches) && distance(u.rangeInches);
}

export function validRulesets(value: unknown): value is Ruleset[] {
  return Array.isArray(value) && value.length > 0 && collection(value, (r: Ruleset) =>
    text(r.name) && text(r.updatedAt) && Number.isFinite(Date.parse(r.updatedAt))
    && collection(r.mechanics, validMechanic) && r.mechanics.filter(m => m.isCore).length <= 1
    && collection(r.units, validUnit) && Array.isArray(r.winConditions) && r.winConditions.length === 0);
}
