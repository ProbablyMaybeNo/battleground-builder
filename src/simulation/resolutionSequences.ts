/** Serializable, game-authored primitives for multi-step checks, injury, and morale. */

export type SequenceOutcomeKind = 'success' | 'failure' | 'critical' | 'tie';
export type NumericComparison = '>=' | '>' | '==' | '<=' | '<' | '!=';

export interface SequenceCondition {
  key: string;
  op: NumericComparison;
  value: number;
}

export interface OutcomeBinding {
  source: 'score' | 'margin' | 'successes' | 'damage';
  key: string;
}

export interface SequenceDamagePolicy {
  source: 'fixed' | 'rolled';
  fixedAmount?: number;
  armor: 'target-stat' | 'ignore';
  penetration: { kind: 'fixed'; amount: number } | { kind: 'value'; key: string };
}

export interface ResolutionStep {
  id: string;
  name: string;
  manualDiceCount: number;
  when?: SequenceCondition;
  skipTo?: string | null;
  next: Partial<Record<SequenceOutcomeKind, string | null>>;
  bindings?: OutcomeBinding[];
  damage?: SequenceDamagePolicy;
  maxVisits?: number;
}

export interface ResolutionSequenceDefinition {
  schema: 'nexus.resolution_sequence_definition';
  version: 1;
  id: string;
  name: string;
  entryStepId: string;
  maxTransitions: number;
  steps: ResolutionStep[];
}

export interface ResolvedStepOutcome {
  kind: SequenceOutcomeKind;
  score: number;
  margin: number;
  successes?: number;
  damage?: number;
}

export interface PendingManualDice {
  stepId: string;
  required: number;
  rolls: number[];
}

export interface ResolvedSequenceStep {
  stepId: string;
  outcome: ResolvedStepOutcome;
  manualDice: number[];
}

export interface ResolutionEvent {
  seq: number;
  type: 'sequence_started' | 'step_skipped' | 'manual_dice_added' | 'step_resolved' | 'sequence_completed' |
    'damage_applied' | 'damage_ignored' | 'healing_applied' | 'morale_triggered' | 'morale_resolved' |
    'rally_resolved' | 'retreat_completed';
  summary: string;
  details: Record<string, string | number | boolean | null>;
}

export interface ResolutionSequenceState {
  schema: 'nexus.resolution_sequence';
  version: 1;
  definition: ResolutionSequenceDefinition;
  status: 'pending' | 'complete';
  currentStepId: string | null;
  values: Record<string, number>;
  visits: Record<string, number>;
  transitions: number;
  pendingManualDice: PendingManualDice | null;
  resolvedSteps: ResolvedSequenceStep[];
  events: ResolutionEvent[];
}

const finite = (value: number, label: string): void => {
  if (!Number.isFinite(value)) throw new Error(`${label} must be finite.`);
};

const integerBetween = (value: number, min: number, max: number, label: string): void => {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${label} must be an integer from ${min} to ${max}.`);
  }
};

const compare = (left: number, op: NumericComparison, right: number): boolean => {
  if (op === '>=') return left >= right;
  if (op === '>') return left > right;
  if (op === '==') return left === right;
  if (op === '<=') return left <= right;
  if (op === '<') return left < right;
  return left !== right;
};

export function validateResolutionSequenceDefinition(definition: ResolutionSequenceDefinition): ResolutionSequenceDefinition {
  if (definition.schema !== 'nexus.resolution_sequence_definition' || definition.version !== 1) {
    throw new Error('Unsupported resolution sequence definition.');
  }
  integerBetween(definition.maxTransitions, 1, 64, 'Sequence transition limit');
  if (definition.steps.length < 1 || definition.steps.length > 32) throw new Error('A sequence requires 1 to 32 steps.');
  const ids = new Set<string>();
  for (const step of definition.steps) {
    if (!step.id || ids.has(step.id)) throw new Error(`Sequence step id "${step.id}" is missing or duplicated.`);
    ids.add(step.id);
    integerBetween(step.manualDiceCount, 0, 100, `Manual dice count for "${step.id}"`);
    if (step.maxVisits !== undefined) integerBetween(step.maxVisits, 1, 16, `Visit limit for "${step.id}"`);
    for (const binding of step.bindings ?? []) if (!binding.key) throw new Error(`Step "${step.id}" has an empty outcome binding.`);
    if (step.damage) {
      if (!['fixed', 'rolled'].includes(step.damage.source) || !['target-stat', 'ignore'].includes(step.damage.armor)) throw new Error(`Step "${step.id}" has an invalid damage policy.`);
      if (step.damage.source === 'fixed') {
        finite(step.damage.fixedAmount ?? Number.NaN, `Fixed damage for "${step.id}"`);
        if ((step.damage.fixedAmount ?? -1) < 0) throw new Error(`Fixed damage for "${step.id}" cannot be negative.`);
      }
      if (step.damage.penetration.kind === 'fixed') {
        finite(step.damage.penetration.amount, `Penetration for "${step.id}"`);
        if (step.damage.penetration.amount < 0) throw new Error(`Penetration for "${step.id}" cannot be negative.`);
      } else if (!step.damage.penetration.key?.trim()) throw new Error(`Step "${step.id}" needs a penetration value binding.`);
    }
  }
  if (!ids.has(definition.entryStepId)) throw new Error('The entry step does not exist.');
  for (const step of definition.steps) {
    const targets = [...Object.values(step.next), step.skipTo].filter((value): value is string => typeof value === 'string');
    for (const target of targets) if (!ids.has(target)) throw new Error(`Step "${step.id}" links to missing step "${target}".`);
  }
  return structuredClone(definition);
}

const event = (state: { events: ResolutionEvent[] }, type: ResolutionEvent['type'], summary: string, details: ResolutionEvent['details']): void => {
  state.events.push({ seq: state.events.length + 1, type, summary, details });
};

const stepById = (state: ResolutionSequenceState, id: string): ResolutionStep => {
  const step = state.definition.steps.find(candidate => candidate.id === id);
  if (!step) throw new Error(`Resolution step "${id}" was not found.`);
  return step;
};

function enterStep(state: ResolutionSequenceState, requested: string | null): void {
  let nextId = requested;
  while (nextId !== null) {
    if (state.transitions >= state.definition.maxTransitions) throw new Error('Resolution sequence exceeded its transition limit.');
    state.transitions += 1;
    const step = stepById(state, nextId);
    const visits = (state.visits[nextId] ?? 0) + 1;
    if (visits > (step.maxVisits ?? 1)) throw new Error(`Resolution step "${nextId}" exceeded its visit limit.`);
    state.visits[nextId] = visits;
    if (step.when && !compare(state.values[step.when.key] ?? 0, step.when.op, step.when.value)) {
      event(state, 'step_skipped', `${step.name} skipped.`, { stepId: step.id });
      nextId = step.skipTo ?? null;
      continue;
    }
    state.currentStepId = nextId;
    state.pendingManualDice = step.manualDiceCount > 0 ? { stepId: nextId, required: step.manualDiceCount, rolls: [] } : null;
    return;
  }
  state.currentStepId = null;
  state.pendingManualDice = null;
  state.status = 'complete';
  event(state, 'sequence_completed', `${state.definition.name} completed.`, { transitions: state.transitions });
}

export function startResolutionSequence(
  definition: ResolutionSequenceDefinition,
  initialValues: Record<string, number> = {},
): ResolutionSequenceState {
  validateResolutionSequenceDefinition(definition);
  for (const [key, value] of Object.entries(initialValues)) finite(value, `Initial value "${key}"`);
  const state: ResolutionSequenceState = {
    schema: 'nexus.resolution_sequence', version: 1, definition: structuredClone(definition), status: 'pending',
    currentStepId: null, values: structuredClone(initialValues), visits: {}, transitions: 0,
    pendingManualDice: null, resolvedSteps: [], events: [],
  };
  event(state, 'sequence_started', `${definition.name} started.`, { definitionId: definition.id });
  enterStep(state, definition.entryStepId);
  return state;
}

/** Add all currently available manual dice. Partial submissions remain explicitly pending. */
export function supplyManualDice(state: ResolutionSequenceState, rolls: number[]): ResolutionSequenceState {
  const next = structuredClone(state);
  if (next.status !== 'pending' || !next.pendingManualDice) throw new Error('The current step is not waiting for manual dice.');
  for (const roll of rolls) {
    if (!Number.isInteger(roll)) throw new Error('Manual dice must be finite integers.');
  }
  if (next.pendingManualDice.rolls.length + rolls.length > next.pendingManualDice.required) throw new Error('Too many manual dice were supplied.');
  next.pendingManualDice.rolls.push(...rolls);
  event(next, 'manual_dice_added', `Recorded ${rolls.length} manual dice.`, {
    stepId: next.pendingManualDice.stepId,
    supplied: next.pendingManualDice.rolls.length,
    required: next.pendingManualDice.required,
  });
  return next;
}

/** Resolve only the current step. Previously resolved steps can never be rerun. */
export function resolveSequenceStep(state: ResolutionSequenceState, outcome: ResolvedStepOutcome): ResolutionSequenceState {
  const next = structuredClone(state);
  if (next.status !== 'pending' || !next.currentStepId) throw new Error('The resolution sequence is already complete.');
  finite(outcome.score, 'Outcome score');
  finite(outcome.margin, 'Outcome margin');
  if (outcome.successes !== undefined) finite(outcome.successes, 'Outcome successes');
  if (outcome.damage !== undefined) finite(outcome.damage, 'Outcome damage');
  if (next.pendingManualDice && next.pendingManualDice.rolls.length !== next.pendingManualDice.required) {
    throw new Error(`Step "${next.currentStepId}" still needs ${next.pendingManualDice.required - next.pendingManualDice.rolls.length} manual dice.`);
  }
  const step = stepById(next, next.currentStepId);
  const manualDice = next.pendingManualDice?.rolls ?? [];
  for (const binding of step.bindings ?? []) {
    const value = outcome[binding.source];
    if (value === undefined) throw new Error(`Outcome for step "${step.id}" is missing ${binding.source}.`);
    next.values[binding.key] = value;
  }
  next.resolvedSteps.push({ stepId: step.id, outcome: structuredClone(outcome), manualDice: [...manualDice] });
  event(next, 'step_resolved', `${step.name}: ${outcome.kind}.`, { stepId: step.id, outcome: outcome.kind, score: outcome.score, margin: outcome.margin });
  const destination = step.next[outcome.kind];
  if (destination === undefined) throw new Error(`Step "${step.id}" has no ${outcome.kind} branch.`);
  next.pendingManualDice = null;
  enterStep(next, destination);
  return next;
}

export interface CoverMeasurement {
  fraction: number;
}

export type CoverEffect =
  | { kind: 'numeric_modifier'; modifier: number }
  | { kind: 'success_pool'; diceDelta: number }
  | { kind: 'eligibility'; eligibleWhen: 'covered' | 'clear' };

export interface CoverBinding {
  minimumFraction: number;
  effect: CoverEffect;
}

export interface CoverApplication {
  covered: boolean;
  eligible: boolean;
  numericModifier: number;
  successPoolDiceDelta: number;
}

export function validateCoverBinding(binding:CoverBinding):CoverBinding{applyCoverBinding({fraction:0},binding);return structuredClone(binding);}

/** Cover has no mechanical effect unless the author supplies a binding. */
export function applyCoverBinding(measurement: CoverMeasurement, binding?: CoverBinding): CoverApplication {
  finite(measurement.fraction, 'Cover fraction');
  if (measurement.fraction < 0 || measurement.fraction > 1) throw new Error('Cover fraction must be from 0 to 1.');
  if (!binding) return { covered: false, eligible: true, numericModifier: 0, successPoolDiceDelta: 0 };
  finite(binding.minimumFraction, 'Cover threshold');
  if (binding.minimumFraction < 0 || binding.minimumFraction > 1) throw new Error('Cover threshold must be from 0 to 1.');
  const covered = measurement.fraction >= binding.minimumFraction;
  if (binding.effect.kind === 'numeric_modifier') {
    finite(binding.effect.modifier, 'Cover modifier');
    return { covered, eligible: true, numericModifier: covered ? binding.effect.modifier : 0, successPoolDiceDelta: 0 };
  }
  if (binding.effect.kind === 'success_pool') {
    if (!Number.isInteger(binding.effect.diceDelta)) throw new Error('Cover pool adjustment must be an integer.');
    return { covered, eligible: true, numericModifier: 0, successPoolDiceDelta: covered ? binding.effect.diceDelta : 0 };
  }
  return { covered, eligible: binding.effect.eligibleWhen === (covered ? 'covered' : 'clear'), numericModifier: 0, successPoolDiceDelta: 0 };
}

export type InjuryCondition = 'healthy' | 'wounded' | 'incapacitated' | 'eliminated';

export interface InjuryPolicy {
  woundedAtOrBelow: number;
  incapacitatedAtOrBelow: number;
  eliminatedAtOrBelow: number;
  maxHealingPerBattle: number;
  maxRecoveryUses: number;
  allowHealIncapacitated: boolean;
}

export interface InjuryState {
  maxHealth: number;
  health: number;
  condition: InjuryCondition;
  healingReceived: number;
  recoveryUses: number;
  appliedDamageIds: string[];
  events: ResolutionEvent[];
}

export interface DamageApplication {
  id: string;
  source: 'fixed' | 'rolled';
  amount: number;
  armor: number;
  penetration: number;
}

const injuryCondition = (health: number, policy: InjuryPolicy): InjuryCondition => {
  if (health <= policy.eliminatedAtOrBelow) return 'eliminated';
  if (health <= policy.incapacitatedAtOrBelow) return 'incapacitated';
  if (health <= policy.woundedAtOrBelow) return 'wounded';
  return 'healthy';
};

export function validateInjuryPolicy(policy: InjuryPolicy): InjuryPolicy {
  for (const [key, value] of Object.entries(policy)) if (typeof value === 'number') finite(value, key);
  if (!(policy.eliminatedAtOrBelow <= policy.incapacitatedAtOrBelow && policy.incapacitatedAtOrBelow <= policy.woundedAtOrBelow)) {
    throw new Error('Injury thresholds must progress from wounded to incapacitated to eliminated.');
  }
  if (policy.maxHealingPerBattle < 0 || !Number.isInteger(policy.maxRecoveryUses) || policy.maxRecoveryUses < 0) throw new Error('Healing limits are invalid.');
  return structuredClone(policy);
}

export function createInjuryState(maxHealth: number, health: number, policy: InjuryPolicy): InjuryState {
  validateInjuryPolicy(policy);
  finite(maxHealth, 'Maximum health'); finite(health, 'Health');
  if (maxHealth <= 0 || health > maxHealth) throw new Error('Initial health is outside its snapshot capacity.');
  return { maxHealth, health, condition: injuryCondition(health, policy), healingReceived: 0, recoveryUses: 0, appliedDamageIds: [], events: [] };
}

export function applyAttackDamage(state: InjuryState, input: DamageApplication, policy: InjuryPolicy): InjuryState {
  validateInjuryPolicy(policy);
  const next = structuredClone(state);
  for (const [key, value] of Object.entries(input)) if (typeof value === 'number') finite(value, key);
  if (input.amount < 0 || input.armor < 0 || input.penetration < 0) throw new Error('Damage, armor, and penetration cannot be negative.');
  if (next.appliedDamageIds.includes(input.id)) {
    event(next, 'damage_ignored', 'Duplicate damage application ignored.', { damageId: input.id });
    return next;
  }
  const mitigation = Math.max(0, input.armor - input.penetration);
  const applied = Math.max(0, input.amount - mitigation);
  next.appliedDamageIds.push(input.id);
  next.health = Math.max(policy.eliminatedAtOrBelow, next.health - applied);
  next.condition = injuryCondition(next.health, policy);
  next.events.push({ seq: next.events.length + 1, type: 'damage_applied', summary: `${applied} damage applied.`, details: {
    damageId: input.id, source: input.source, raw: input.amount, mitigation, applied, health: next.health, condition: next.condition,
  } });
  return next;
}

export function healInjury(state: InjuryState, amount: number, policy: InjuryPolicy): InjuryState {
  validateInjuryPolicy(policy); finite(amount, 'Healing amount');
  if (amount < 0) throw new Error('Healing amount cannot be negative.');
  if (state.condition === 'eliminated') throw new Error('Eliminated units cannot be healed without an explicit resurrection rule.');
  if (state.condition === 'incapacitated' && !policy.allowHealIncapacitated) throw new Error('This policy cannot heal incapacitated units.');
  if (state.recoveryUses >= policy.maxRecoveryUses) throw new Error('No recovery uses remain.');
  const next = structuredClone(state);
  const allowance = Math.max(0, policy.maxHealingPerBattle - next.healingReceived);
  const applied = Math.min(amount, allowance, next.maxHealth - next.health);
  next.health += applied;
  next.healingReceived += applied;
  next.recoveryUses += 1;
  next.condition = injuryCondition(next.health, policy);
  next.events.push({ seq: next.events.length + 1, type: 'healing_applied', summary: `${applied} health restored.`, details: { requested: amount, applied, health: next.health, condition: next.condition } });
  return next;
}

export type MoraleCondition = 'steady' | 'shaken' | 'routing';
export type MoraleTrigger = 'casualty' | 'damage' | 'status';

export interface MoralePolicy {
  failureState: 'shaken' | 'routing';
  criticalFailureState: 'shaken' | 'routing';
  retreatOnRouting: boolean;
  routingAllowedActions: string[];
}

export interface MoraleState {
  condition: MoraleCondition;
  handledTriggerIds: string[];
  pendingCheck: { triggerId: string; trigger: MoraleTrigger } | null;
  retreatPending: boolean;
  events: ResolutionEvent[];
}

export function validateMoralePolicy(policy:MoralePolicy):MoralePolicy{if(!policy||!['shaken','routing'].includes(policy.failureState)||!['shaken','routing'].includes(policy.criticalFailureState)||typeof policy.retreatOnRouting!=='boolean'||!Array.isArray(policy.routingAllowedActions)||policy.routingAllowedActions.some(action=>typeof action!=='string'||!action.trim()))throw Error('Morale policy is invalid.');return structuredClone(policy);}

export const createMoraleState = (): MoraleState => ({ condition: 'steady', handledTriggerIds: [], pendingCheck: null, retreatPending: false, events: [] });

export function triggerMoraleCheck(state: MoraleState, triggerId: string, trigger: MoraleTrigger): MoraleState {
  if (!triggerId) throw new Error('Morale triggers require a stable id.');
  if (state.handledTriggerIds.includes(triggerId)) return structuredClone(state);
  if (state.pendingCheck) throw new Error('Resolve the pending morale check before adding another trigger.');
  const next = structuredClone(state);
  next.pendingCheck = { triggerId, trigger };
  next.events.push({ seq: next.events.length + 1, type: 'morale_triggered', summary: `Morale check triggered by ${trigger}.`, details: { triggerId, trigger } });
  return next;
}

export function resolveMoraleCheck(state: MoraleState, outcome: SequenceOutcomeKind, policy: MoralePolicy): MoraleState {
  if (!state.pendingCheck) throw new Error('There is no pending morale check.');
  const next = structuredClone(state);
  const triggerId = state.pendingCheck.triggerId;
  if (outcome === 'success' || outcome === 'critical') next.condition = 'steady';
  else next.condition = outcome === 'failure' ? policy.failureState : policy.criticalFailureState;
  next.retreatPending = next.condition === 'routing' && policy.retreatOnRouting;
  next.handledTriggerIds.push(triggerId);
  next.pendingCheck = null;
  next.events.push({ seq: next.events.length + 1, type: 'morale_resolved', summary: `Morale resolved: ${next.condition}.`, details: { triggerId, outcome, condition: next.condition, retreatPending: next.retreatPending } });
  return next;
}

export function resolveRally(state: MoraleState, outcome: SequenceOutcomeKind): MoraleState {
  if (state.condition !== 'routing' || state.retreatPending) throw new Error('Rally requires a routing unit with no unresolved retreat.');
  const next = structuredClone(state);
  if (outcome === 'success' || outcome === 'critical') next.condition = 'steady';
  next.events.push({ seq: next.events.length + 1, type: 'rally_resolved', summary: `Rally resolved: ${next.condition}.`, details: { outcome, condition: next.condition } });
  return next;
}

export function completeManualRetreat(state: MoraleState, retreatId: string): MoraleState {
  if (!state.retreatPending) throw new Error('There is no pending manual retreat.');
  if (!retreatId) throw new Error('Manual retreat requires a stable resolution id.');
  const next = structuredClone(state);
  next.retreatPending = false;
  next.events.push({ seq: next.events.length + 1, type: 'retreat_completed', summary: 'Manual retreat completed.', details: { retreatId } });
  return next;
}

export function moraleAllowsAction(state: MoraleState, action: string, policy: MoralePolicy): boolean {
  return state.condition !== 'routing' || policy.routingAllowedActions.includes(action);
}
