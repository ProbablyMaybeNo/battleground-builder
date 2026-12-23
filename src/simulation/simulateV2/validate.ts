import { diceTypes, letters, rollModes, type BoardRef, type SimulationRunResult, type BoardTrigger, type Mechanic, type Modifier, type Ruleset, type UnitTemplate } from './types';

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

export function validBoardRef(ref?: BoardRef | null): ref is BoardRef {
  return !!ref && text(ref.id) && ['local', 'legacy', 'account'].includes(ref.source);
}

const rate = (n: number) => distance(n) && n <= 1;
export function validResult(value: unknown): value is SimulationRunResult {
  if (!value || typeof value !== 'object') return false;
  const r = value as SimulationRunResult;
  const s = r.setup;
  return text(r.id) && text(r.completedAt) && Number.isFinite(Date.parse(r.completedAt)) && Number.isFinite(r.seed)
    && text(r.callout) && text(r.board?.name) && positive(r.board.width) && r.board.width <= 120
    && positive(r.board.depth) && r.board.depth <= 120
    && s?.mode === 'mechanic_test' && validBoardRef(s.boardRef) && text(s.rulesetId)
    && [10, 100, 1000].includes(s.runsPerVariant) && collection(s.testUnits, validUnit)
    && Array.isArray(s.sequence) && s.sequence.length > 0 && s.sequence.every(step => text(step?.mechanicId)
      && Array.isArray(step.activeModifierIds) && step.activeModifierIds.every(text))
    && typeof s.spread?.enabled === 'boolean' && Array.isArray(s.spread.variants)
    && Array.isArray(r.mechanics) && r.mechanics.length === s.sequence.length && r.mechanics.every(m => m && validMechanic(m))
    && Array.isArray(r.variants) && r.variants.length > 0 && r.variants.length <= letters.length
    && (r.partial === undefined || (positive(r.partial?.completed) && r.partial.completed < r.partial.total
      && r.partial.total === s.runsPerVariant * (s.spread.enabled ? s.spread.variants.length : 1)
      && r.variants.reduce((sum, v) => sum + v?.runs, 0) === r.partial.completed))
    && r.variants.every((v, i) =>
      v?.id === letters[i] && (text(v.value) || Number.isFinite(v.value)) && positive(v.runs)
      && (r.partial ? v.runs <= s.runsPerVariant : v.runs === s.runsPerVariant)
      && distance(v.attempts) && rate(v.passRate) && rate(v.winRate) && rate(v.netOutcomeRate)
      && [v.outcome?.mean, v.outcome?.min, v.outcome?.max, v.outcome?.p10, v.outcome?.p50, v.outcome?.p90].every(rate)
      && Array.isArray(v.funnel) && v.funnel.length === s.sequence.length
      && v.funnel.every((f, index) => f?.stepIndex === index && text(f.label) && distance(f.passes) && rate(f.passRate))
      && Array.isArray(v.heatmap) && v.heatmap.length === 4
      && new Set(v.heatmap.map(h => h?.layer)).size === 4 && v.heatmap.every(h =>
        ['kills', 'hits', 'movement', 'objectives'].includes(h?.layer) && positive(h.cellInches) && positive(h.rows)
        && positive(h.columns) && Array.isArray(h.cells) && h.cells.every(c =>
          distance(c?.x) && distance(c.y) && c.x < h.columns && c.y < h.rows && positive(c.count)))
      && Array.isArray(v.samples) && v.samples.length > 0 && v.samples.every(sample =>
        Array.isArray(sample?.frames) && sample.frames.length > 0 && sample.frames.length === sample.turns + 1 && sample.frames.every(frame =>
          distance(frame?.turn) && Array.isArray(frame.units) && frame.units.every(u => text(u?.id) && distance(u.hp)
            && positive(u.number) && ['A', 'B'].includes(u.team) && typeof u.alive === 'boolean' && distance(u.x) && distance(u.y))
          && Array.isArray(frame.events) && frame.events.every(e => distance(e?.x) && distance(e.y)
            && ['move', 'hit', 'kill', 'objective'].includes(e.type)))));
}
