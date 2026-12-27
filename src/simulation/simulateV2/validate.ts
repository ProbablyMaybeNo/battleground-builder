import type { MarkerDefaults, SkirmishSetup, SkirmishSummary, WinConditionPreset } from './skirmishTypes';
import type { Heatmap, ReplayFrame, ReportSnapshot } from './types';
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

const nonnegative = (n: number) => Number.isSafeInteger(n) && n >= 0;
const optionalId = (id: unknown) => id === null || text(id);

function validDefaults(o: MarkerDefaults) {
  return ['hold_uncontested', 'outnumber', 'interact', 'first_touch'].includes(o?.trigger)
    && nonnegative(o.vp) && ['each_round', 'once'].includes(o.timing) && distance(o.rangeInches)
    && (o.interactMechanicId === undefined || optionalId(o.interactMechanicId));
}

function validBattleRules(p: SkirmishSetup | WinConditionPreset) {
  return ['alternating', 'igougo', 'initiative'].includes(p?.activation) && positive(p.rounds) && p.rounds <= 12
    && ['move_plus_action', 'two_ap', 'one_action'].includes(p.actionBudget)
    && [p.allowDuplicateActions, p.meleeLocksMovement, p.wipeoutEndsMatch].every(v => typeof v === 'boolean')
    && nonnegative(p.killVp) && p.killVp <= 10 && Array.isArray(p.tieBreakers)
    && new Set(p.tieBreakers).size === p.tieBreakers.length
    && p.tieBreakers.every(t => ['surviving_units', 'surviving_hp', 'total_damage', 'draw'].includes(t));
}

export function validWinCondition(value: unknown): value is WinConditionPreset {
  const p = value as WinConditionPreset;
  return text(p?.id) && text(p.name) && validBattleRules(p) && validDefaults(p.defaultObjective) && validDefaults(p.defaultTerminal);
}

export function validSkirmishSetup(s: SkirmishSetup) {
  return validSkirmishDraft(s) && s.teams.every(t => t.roster.length > 0);
}

// A saved setup can be mid-edit, with either roster temporarily empty.
export function validSkirmishDraft(s: SkirmishSetup) {
  const roles = s?.roleBindings;
  return s?.mode === 'full_skirmish' && validBattleRules(s) && text(s.rulesetId)
    && (s.boardRef === null || validBoardRef(s.boardRef)) && optionalId(s.winConditionPresetId)
    && !!roles && [roles.rangedAttack, roles.meleeAttack, roles.damage, roles.defence, roles.interact, roles.morale, roles.reaction].every(optionalId)
    && Array.isArray(s.teams) && s.teams.length === 2 && s.teams.some(t => t?.team === 'A') && s.teams.some(t => t?.team === 'B')
    && s.teams.every(t => text(t.name) && ['auto', 'west', 'east', 'north', 'south'].includes(t.spawnEdge)
      && distance(t.spawnDepthInches) && ['balanced', 'objective_first', 'aggressive', 'defensive'].includes(t.aiPosture)
      && Array.isArray(t.roster) && t.roster.every(u => text(u?.unitTemplateId) && positive(u.count)))
    && ['random', 'team_a', 'team_b'].includes(s.firstTurn) && typeof s.rerollInitiativeEachRound === 'boolean'
    && ['finish_remaining', 'pass_token'].includes(s.unevenActivations)
    && [s.terrainTags?.blockingTags, s.terrainTags?.coverTags, s.terrainTags?.difficultTags].every(tags => Array.isArray(tags) && tags.every(text))
    && Array.isArray(s.objectives) && s.objectives.every(o => validDefaults(o) && text(o.markerId) && text(o.label)
      && ['objective', 'terminal'].includes(o.kind)) && new Set(s.objectives.map(o => o.markerId)).size === s.objectives.length
    && [10, 100, 1000].includes(s.matches) && typeof s.autoSwapSides === 'boolean' && Number.isFinite(s.seed);
}

export function validRulesets(value: unknown): value is Ruleset[] {
  return Array.isArray(value) && value.length > 0 && collection(value, (r: Ruleset) =>
    text(r.name) && text(r.updatedAt) && Number.isFinite(Date.parse(r.updatedAt))
    && collection(r.mechanics, validMechanic) && r.mechanics.filter(m => m.isCore).length <= 1
    && collection(r.units, validUnit) && collection(r.winConditions, validWinCondition)
    && (r.winConditionsInitialized === undefined || typeof r.winConditionsInitialized === 'boolean'));
}

export function validBoardRef(ref?: BoardRef | null): ref is BoardRef {
  return !!ref && text(ref.id) && ['local', 'legacy', 'account', 'sample'].includes(ref.source);
}

const rate = (n: number) => distance(n) && n <= 1;
export function validResult(value: unknown): value is SimulationRunResult {
  if (!value || typeof value !== 'object') return false;
  const r = value as SimulationRunResult;
  const s = r.setup;
  const base = text(r.id) && text(r.completedAt) && Number.isFinite(Date.parse(r.completedAt)) && Number.isFinite(r.seed)
    && text(r.callout) && text(r.board?.name) && positive(r.board.width) && r.board.width <= 120
    && positive(r.board.depth) && r.board.depth <= 120
    && Array.isArray(r.variants);
  if (!base) return false;
  if (s?.mode === 'full_skirmish') {
    return validSkirmishSetup(s) && !!r.skirmish && r.variants.length === 0 && collection(r.mechanics, validMechanic)
      && r.seed === s.seed && !!(s.roleBindings.rangedAttack || s.roleBindings.meleeAttack)
      && [...Object.values(s.roleBindings), ...s.objectives.map(o => o.interactMechanicId)].every(id => !id || r.mechanics.some(m => m.id === id))
      && (r.partial === undefined ? r.skirmish.matches === s.matches
        : positive(r.partial?.completed) && r.partial.completed === r.skirmish.matches && r.partial.total === s.matches && r.partial.completed < s.matches)
      && validSummary(r.skirmish, s);
  }
  return r.skirmish === undefined && s?.mode === 'mechanic_test' && validBoardRef(s.boardRef) && text(s.rulesetId)
    && [10, 100, 1000].includes(s.runsPerVariant) && collection(s.testUnits, validUnit)
    && Array.isArray(s.sequence) && s.sequence.length > 0 && s.sequence.every(step => text(step?.mechanicId)
      && Array.isArray(step.activeModifierIds) && step.activeModifierIds.every(text))
    && typeof s.spread?.enabled === 'boolean' && Array.isArray(s.spread.variants)
    && Array.isArray(r.mechanics) && r.mechanics.length === s.sequence.length && r.mechanics.every(m => m && validMechanic(m))
    && r.variants.length > 0 && r.variants.length <= letters.length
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
      && validHeatmap(v.heatmap) && Array.isArray(v.samples) && v.samples.length > 0 && v.samples.every(validSample));
}

function validHeatmap(layers: Heatmap[]) {
  return Array.isArray(layers) && layers.length === 4 && new Set(layers.map(h => h?.layer)).size === 4
    && layers.every(h => ['kills', 'hits', 'movement', 'objectives'].includes(h?.layer)
      && positive(h.cellInches) && positive(h.rows) && positive(h.columns)
      && Array.isArray(h.cells) && h.cells.every(c =>
        distance(c?.x) && distance(c.y) && c.x < h.columns && c.y < h.rows && positive(c.count)));
}

function validSample(sample: { frames: ReplayFrame[]; turns: number }) {
  return Array.isArray(sample?.frames) && sample.frames.length > 0 && sample.frames.length === sample.turns + 1
    && sample.frames.every(frame => distance(frame?.turn) && Array.isArray(frame.units)
      && frame.units.every(u => text(u?.id) && distance(u.hp) && positive(u.number)
        && ['A', 'B'].includes(u.team) && typeof u.alive === 'boolean' && distance(u.x) && distance(u.y))
      && Array.isArray(frame.events) && frame.events.every(e => distance(e?.x) && distance(e.y)
        && ['move', 'hit', 'kill', 'objective'].includes(e.type)));
}

function validSummary(v: SkirmishSummary, setup: SkirmishSetup) {
  const bias = v.sideBias;
  return positive(v.matches) && [v.teamAWins, v.teamBWins, v.draws].every(nonnegative)
    && v.teamAWins + v.teamBWins + v.draws === v.matches
    && v.teamAWinRate === v.teamAWins / v.matches && v.teamBWinRate === v.teamBWins / v.matches && v.drawRate === v.draws / v.matches
    && [v.teamAWinRateCi95, v.teamBWinRateCi95].every(ci => Array.isArray(ci) && ci.length === 2 && ci.every(rate) && ci[0] <= ci[1])
    && bias?.enabled === setup.autoSwapSides && [bias.normalTeamAWinRate, bias.swappedTeamAWinRate, bias.firstTurnWinRate, v.wipeoutRate].every(rate)
    && Number.isFinite(bias.delta) && Math.abs(bias.delta) <= 1
    && [v.avgTeamAVp, v.avgTeamBVp, v.avgTeamAObjectiveVp, v.avgTeamBObjectiveVp, v.avgTeamAKillVp, v.avgTeamBKillVp, v.avgRounds].every(distance)
    && Array.isArray(v.perMarker) && v.perMarker.length === setup.objectives.length && v.perMarker.every((m, i) =>
      m?.markerId === setup.objectives[i].markerId && m.kind === setup.objectives[i].kind && text(m.label)
      && distance(m.avgTeamAVp) && distance(m.avgTeamBVp) && nonnegative(m.contestedRounds))
    && Array.isArray(v.records) && v.records.length === v.matches && v.records.every((r, i) =>
      r?.matchIndex === i && typeof r.swappedSides === 'boolean' && ['A', 'B'].includes(r.firstTeam)
      && ['A', 'B', 'draw'].includes(r.winner) && ['rounds', 'wipeout'].includes(r.endedBy)
      && positive(r.roundsPlayed) && r.roundsPlayed <= setup.rounds
      && [r.teamAVp, r.teamBVp, r.teamAObjectiveVp, r.teamBObjectiveVp, r.teamAKillVp, r.teamBKillVp,
        r.teamASurviving, r.teamBSurviving, r.teamADamage, r.teamBDamage].every(nonnegative)
      && r.teamAVp === r.teamAObjectiveVp + r.teamAKillVp && r.teamBVp === r.teamBObjectiveVp + r.teamBKillVp
      && !!r.markerVp && typeof r.markerVp === 'object' && !Array.isArray(r.markerVp)
      && setup.objectives.every(o => nonnegative(r.markerVp[o.markerId]?.A) && nonnegative(r.markerVp[o.markerId]?.B)))
    && validHeatmap(v.heatmap) && Array.isArray(v.samples) && v.samples.length > 0 && v.samples.length <= 5
    && v.samples.every(sample => validSample(sample) && nonnegative(sample.index) && sample.index < v.matches
      && sample.turns === v.records[sample.index].roundsPlayed
      && sample.winner === v.records[sample.index].winner && sample.swappedSides === v.records[sample.index].swappedSides);
}

// Earlier snapshots are flat runs with only a savedAt timestamp.
export function validSnapshot(value: unknown): value is ReportSnapshot {
  if (!validResult(value)) return false;
  const { savedAt, snapshotId, snapshotName } = value as ReportSnapshot;
  return (savedAt === undefined || (text(savedAt) && Number.isFinite(Date.parse(savedAt))))
    && (snapshotId === undefined || text(snapshotId)) && (snapshotName === undefined || text(snapshotName));
}
