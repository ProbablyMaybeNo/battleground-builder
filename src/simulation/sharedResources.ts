/** Serializable team/squad pools and atomic payment/recovery operations. */

export type SharedPoolScope = 'team' | 'squad';
export type ResourceBoundary = 'battle_start' | 'round_start' | 'team_turn_start' | 'activation_start' | 'rest';

export interface ResourceActor {
  unitId: string;
  teamId: string;
  squadIds: string[];
}

export interface SharedPoolDefinition {
  id: string;
  name: string;
  scope: SharedPoolScope;
  ownerId: string;
  initial: number;
  capacity: number;
  spendPolicy: 'owner_members' | 'listed_units';
  allowedUnitIds?: string[];
}

export interface SharedPoolState {
  id: string;
  definitionId: string;
  nameSnapshot: string;
  scope: SharedPoolScope;
  ownerId: string;
  balance: number;
  capacitySnapshot: number;
  spendPolicy: SharedPoolDefinition['spendPolicy'];
  allowedUnitIds: string[];
}

export interface UnitResourceState {
  balance: number;
  minimum: number;
  capacity: number;
}

export interface ResourceLedgerEvent {
  seq: number;
  type: 'pools_initialized' | 'payment' | 'grant' | 'drain' | 'transfer' | 'recovery' | 'recovery_skipped';
  summary: string;
  details: Record<string, string | number | boolean | null>;
}

export interface RecoveryUsageState {
  uses: number;
  lastOrdinal: number | null;
}

export interface SharedResourceState {
  schema: 'nexus.shared_resources';
  version: 1;
  actionPoints: Record<string, number>;
  unitResources: Record<string, Record<string, UnitResourceState>>;
  pools: Record<string, SharedPoolState>;
  appliedEffectIds: string[];
  appliedBoundaryKeys: string[];
  recoveryUsage: Record<string, RecoveryUsageState>;
  events: ResourceLedgerEvent[];
}

export interface CombinedPayment {
  id: string;
  actor: ResourceActor;
  actionPoints: number;
  unitCosts: Array<{ resourceId: string; amount: number }>;
  sharedCosts: Array<{ poolId: string; amount: number }>;
}

export interface PaymentQuote {
  affordable: boolean;
  reasons: string[];
}

export type ResourceTarget =
  | { kind: 'unit'; unitId: string; resourceId: string }
  | { kind: 'shared'; poolId: string };

export type ResourceEffect =
  | { id: string; type: 'grant' | 'drain'; target: ResourceTarget; amount: number; bound: 'clamp' | 'reject'; actor?: ResourceActor }
  | { id: string; type: 'transfer'; source: ResourceTarget; target: ResourceTarget; amount: number; bound: 'clamp' | 'reject'; actor: ResourceActor; allowCrossOwner?: boolean };

export interface RecoveryRule {
  id: string;
  target: ResourceTarget;
  amount: number;
  cap: number;
  boundary: ResourceBoundary;
  usesPerBattle?: number;
  cooldownBoundaries?: number;
}

export interface RecoveryBoundaryContext {
  type: ResourceBoundary;
  key: string;
  ordinal: number;
  actor?: ResourceActor;
}

const finite = (value: number, label: string): void => {
  if (!Number.isFinite(value)) throw new Error(`${label} must be finite.`);
};

const nonNegative = (value: number, label: string): void => {
  finite(value, label);
  if (value < 0) throw new Error(`${label} cannot be negative.`);
};

const pushEvent = (state: SharedResourceState, type: ResourceLedgerEvent['type'], summary: string, details: ResourceLedgerEvent['details']): void => {
  state.events.push({ seq: state.events.length + 1, type, summary, details });
};

function actorCanUsePool(actor: ResourceActor, pool: SharedPoolState): boolean {
  if (pool.spendPolicy === 'listed_units') return pool.allowedUnitIds.includes(actor.unitId);
  return pool.scope === 'team' ? actor.teamId === pool.ownerId : actor.squadIds.includes(pool.ownerId);
}

function targetOwner(state: SharedResourceState, target: ResourceTarget): string | null {
  if (target.kind === 'shared') return state.pools[target.poolId]?.ownerId ?? null;
  return null;
}

function targetSnapshot(state: SharedResourceState, target: ResourceTarget): UnitResourceState | SharedPoolState {
  if (target.kind === 'shared') {
    const pool = state.pools[target.poolId];
    if (!pool) throw new Error(`Shared pool "${target.poolId}" was not found.`);
    return pool;
  }
  const resource = state.unitResources[target.unitId]?.[target.resourceId];
  if (!resource) throw new Error(`Unit resource "${target.unitId}:${target.resourceId}" was not found.`);
  return resource;
}

const targetBalance = (target: UnitResourceState | SharedPoolState): number => target.balance;
const targetMinimum = (target: UnitResourceState | SharedPoolState): number => 'minimum' in target ? target.minimum : 0;
const targetCapacity = (target: UnitResourceState | SharedPoolState): number => 'capacitySnapshot' in target ? target.capacitySnapshot : target.capacity;

function setTargetBalance(state: SharedResourceState, target: ResourceTarget, balance: number): void {
  if (target.kind === 'shared') state.pools[target.poolId].balance = balance;
  else state.unitResources[target.unitId][target.resourceId].balance = balance;
}

const targetKey = (target: ResourceTarget): string => target.kind === 'shared' ? `shared:${target.poolId}` : `unit:${target.unitId}:${target.resourceId}`;

function authorizeTarget(state: SharedResourceState, target: ResourceTarget, actor?: ResourceActor): void {
  if (target.kind === 'unit') {
    if (actor && target.unitId !== actor.unitId) throw new Error(`Unit "${actor.unitId}" cannot alter unit resource "${target.unitId}".`);
    return;
  }
  const pool = state.pools[target.poolId];
  if (!pool) throw new Error(`Shared pool "${target.poolId}" was not found.`);
  if (actor && !actorCanUsePool(actor, pool)) throw new Error(`Unit "${actor.unitId}" is not authorized for shared pool "${target.poolId}".`);
}

export function createSharedResourceState(
  definitions: SharedPoolDefinition[],
  actionPoints: Record<string, number> = {},
  unitResources: SharedResourceState['unitResources'] = {},
): SharedResourceState {
  const state: SharedResourceState = {
    schema: 'nexus.shared_resources', version: 1, actionPoints: structuredClone(actionPoints),
    unitResources: structuredClone(unitResources), pools: {}, appliedEffectIds: [], appliedBoundaryKeys: [], recoveryUsage: {}, events: [],
  };
  for (const [unitId, amount] of Object.entries(state.actionPoints)) nonNegative(amount, `Action points for "${unitId}"`);
  for (const [unitId, resources] of Object.entries(state.unitResources)) for (const [resourceId, resource] of Object.entries(resources)) {
    nonNegative(resource.capacity, `Capacity for "${unitId}:${resourceId}"`);
    finite(resource.minimum, `Minimum for "${unitId}:${resourceId}"`);
    finite(resource.balance, `Balance for "${unitId}:${resourceId}"`);
    if (resource.minimum > resource.capacity || resource.balance < resource.minimum || resource.balance > resource.capacity) throw new Error(`Unit resource "${unitId}:${resourceId}" is outside its bounds.`);
  }
  for (const definition of definitions) {
    if (!definition.id || state.pools[definition.id]) throw new Error(`Shared pool id "${definition.id}" is missing or duplicated.`);
    nonNegative(definition.initial, `Initial amount for "${definition.id}"`);
    nonNegative(definition.capacity, `Capacity for "${definition.id}"`);
    if (definition.initial > definition.capacity) throw new Error(`Initial amount for "${definition.id}" exceeds its capacity.`);
    if (definition.spendPolicy === 'listed_units' && !(definition.allowedUnitIds?.length)) throw new Error(`Shared pool "${definition.id}" requires listed units.`);
    state.pools[definition.id] = {
      id: definition.id, definitionId: definition.id, nameSnapshot: definition.name, scope: definition.scope, ownerId: definition.ownerId,
      balance: definition.initial, capacitySnapshot: definition.capacity, spendPolicy: definition.spendPolicy,
      allowedUnitIds: [...new Set(definition.allowedUnitIds ?? [])],
    };
  }
  pushEvent(state, 'pools_initialized', `${definitions.length} shared pools initialized.`, { poolCount: definitions.length });
  return state;
}

export function quoteCombinedPayment(state: SharedResourceState, payment: CombinedPayment): PaymentQuote {
  const reasons: string[] = [];
  nonNegative(payment.actionPoints, 'Action-point cost');
  if ((state.actionPoints[payment.actor.unitId] ?? 0) < payment.actionPoints) reasons.push(`Needs ${payment.actionPoints} AP; ${state.actionPoints[payment.actor.unitId] ?? 0} available.`);
  const unitSeen = new Set<string>();
  for (const cost of payment.unitCosts) {
    nonNegative(cost.amount, `Unit cost "${cost.resourceId}"`);
    if (unitSeen.has(cost.resourceId)) throw new Error(`Duplicate unit cost "${cost.resourceId}".`);
    unitSeen.add(cost.resourceId);
    const resource = state.unitResources[payment.actor.unitId]?.[cost.resourceId];
    if (!resource) reasons.push(`Unit resource "${cost.resourceId}" is unavailable.`);
    else if (resource.balance - cost.amount < resource.minimum) reasons.push(`Needs ${cost.amount} ${cost.resourceId}; ${resource.balance - resource.minimum} spendable.`);
  }
  const poolSeen = new Set<string>();
  for (const cost of payment.sharedCosts) {
    nonNegative(cost.amount, `Shared cost "${cost.poolId}"`);
    if (poolSeen.has(cost.poolId)) throw new Error(`Duplicate shared cost "${cost.poolId}".`);
    poolSeen.add(cost.poolId);
    const pool = state.pools[cost.poolId];
    if (!pool) reasons.push(`Shared pool "${cost.poolId}" is unavailable.`);
    else if (!actorCanUsePool(payment.actor, pool)) reasons.push(`Unit "${payment.actor.unitId}" cannot spend ${pool.nameSnapshot}.`);
    else if (pool.balance < cost.amount) reasons.push(`Needs ${cost.amount} ${pool.nameSnapshot}; ${pool.balance} available.`);
  }
  return { affordable: reasons.length === 0, reasons };
}

/** Validate every AP, unit, and shared cost before mutating a cloned ledger. */
export function payCombinedResources(state: SharedResourceState, payment: CombinedPayment): SharedResourceState {
  if (!payment.id) throw new Error('Payments require a stable id.');
  if (state.appliedEffectIds.includes(payment.id)) return structuredClone(state);
  const quote = quoteCombinedPayment(state, payment);
  if (!quote.affordable) throw new Error(`Cannot pay combined cost: ${quote.reasons.join(' ')}`);
  const next = structuredClone(state);
  next.actionPoints[payment.actor.unitId] = (next.actionPoints[payment.actor.unitId] ?? 0) - payment.actionPoints;
  for (const cost of payment.unitCosts) next.unitResources[payment.actor.unitId][cost.resourceId].balance -= cost.amount;
  for (const cost of payment.sharedCosts) next.pools[cost.poolId].balance -= cost.amount;
  next.appliedEffectIds.push(payment.id);
  pushEvent(next, 'payment', `Combined payment "${payment.id}" completed.`, {
    paymentId: payment.id, unitId: payment.actor.unitId, actionPoints: payment.actionPoints,
    unitCostCount: payment.unitCosts.length, sharedCostCount: payment.sharedCosts.length,
  });
  return next;
}

function boundedAmount(current: number, delta: number, minimum: number, capacity: number, bound: 'clamp' | 'reject'): { next: number; applied: number } {
  const requested = current + delta;
  if (bound === 'reject' && (requested < minimum || requested > capacity)) throw new Error('Resource effect exceeds its snapshot bounds.');
  const next = Math.max(minimum, Math.min(capacity, requested));
  return { next, applied: next - current };
}

export function applyResourceEffect(state: SharedResourceState, effect: ResourceEffect): SharedResourceState {
  if (!effect.id) throw new Error('Resource effects require a stable id.');
  if (state.appliedEffectIds.includes(effect.id)) return structuredClone(state);
  nonNegative(effect.amount, 'Resource effect amount');
  const next = structuredClone(state);
  if (effect.type === 'grant' || effect.type === 'drain') {
    authorizeTarget(next, effect.target, effect.actor);
    const target = targetSnapshot(next, effect.target);
    const result = boundedAmount(targetBalance(target), effect.type === 'grant' ? effect.amount : -effect.amount, targetMinimum(target), targetCapacity(target), effect.bound);
    setTargetBalance(next, effect.target, result.next);
    next.appliedEffectIds.push(effect.id);
    pushEvent(next, effect.type, `${effect.type} applied.`, { effectId: effect.id, requested: effect.amount, applied: Math.abs(result.applied), balance: result.next });
    return next;
  }
  const transfer = effect as Extract<ResourceEffect, { type: 'transfer' }>;
  authorizeTarget(next, transfer.source, transfer.actor);
  if (targetKey(transfer.source) === targetKey(transfer.target)) throw new Error('A resource transfer requires distinct source and target balances.');
  const source = targetSnapshot(next, transfer.source);
  const target = targetSnapshot(next, transfer.target);
  const sourceOwner = targetOwner(next, transfer.source), destinationOwner = targetOwner(next, transfer.target);
  if (!transfer.allowCrossOwner && sourceOwner && destinationOwner && sourceOwner !== destinationOwner) throw new Error('Cross-owner transfer is not enabled.');
  const available = targetBalance(source) - targetMinimum(source);
  const room = targetCapacity(target) - targetBalance(target);
  if (transfer.bound === 'reject' && (available < transfer.amount || room < transfer.amount)) throw new Error('Transfer cannot satisfy its full amount within bounds.');
  const applied = Math.min(transfer.amount, available, room);
  setTargetBalance(next, transfer.source, targetBalance(source) - applied);
  setTargetBalance(next, transfer.target, targetBalance(target) + applied);
  next.appliedEffectIds.push(transfer.id);
  pushEvent(next, 'transfer', 'Resource transfer applied.', { effectId: transfer.id, requested: transfer.amount, applied });
  return next;
}

function recoveryMatchesTarget(state: SharedResourceState, target: ResourceTarget, actor?: ResourceActor): boolean {
  if (!actor) return true;
  if (target.kind === 'unit') return target.unitId === actor.unitId;
  const pool = state.pools[target.poolId];
  return !!pool && (pool.scope === 'team' ? pool.ownerId === actor.teamId : actor.squadIds.includes(pool.ownerId));
}

/** Apply each matching policy at most once for the caller's stable boundary key. */
export function applyRecoveryBoundary(state: SharedResourceState, rules: RecoveryRule[], boundary: RecoveryBoundaryContext): SharedResourceState {
  if (!boundary.key) throw new Error('Recovery boundaries require a stable key.');
  if (!Number.isInteger(boundary.ordinal) || boundary.ordinal < 0) throw new Error('Recovery boundary ordinal must be a non-negative integer.');
  const next = structuredClone(state);
  for (const rule of rules) {
    if (rule.boundary !== boundary.type || !recoveryMatchesTarget(next, rule.target, boundary.actor)) continue;
    nonNegative(rule.amount, `Recovery amount for "${rule.id}"`); nonNegative(rule.cap, `Recovery cap for "${rule.id}"`);
    if (rule.usesPerBattle !== undefined && (!Number.isInteger(rule.usesPerBattle) || rule.usesPerBattle < 0)) throw new Error(`Recovery use limit for "${rule.id}" is invalid.`);
    if (rule.cooldownBoundaries !== undefined && (!Number.isInteger(rule.cooldownBoundaries) || rule.cooldownBoundaries < 0)) throw new Error(`Recovery cooldown for "${rule.id}" is invalid.`);
    const marker = `${rule.id}:${boundary.type}:${boundary.key}`;
    if (next.appliedBoundaryKeys.includes(marker)) continue;
    next.appliedBoundaryKeys.push(marker);
    const usage = next.recoveryUsage[rule.id] ?? { uses: 0, lastOrdinal: null };
    const atLimit = rule.usesPerBattle !== undefined && usage.uses >= rule.usesPerBattle;
    const cooling = usage.lastOrdinal !== null && boundary.ordinal - usage.lastOrdinal <= (rule.cooldownBoundaries ?? 0);
    if (atLimit || cooling) {
      pushEvent(next, 'recovery_skipped', `Recovery "${rule.id}" skipped.`, { ruleId: rule.id, atLimit, coolingDown: cooling, boundaryKey: boundary.key });
      continue;
    }
    const target = targetSnapshot(next, rule.target);
    const effectiveCap = Math.min(rule.cap, targetCapacity(target));
    const before = targetBalance(target);
    const after = before >= effectiveCap ? before : Math.min(effectiveCap, before + rule.amount);
    setTargetBalance(next, rule.target, after);
    next.recoveryUsage[rule.id] = { uses: usage.uses + 1, lastOrdinal: boundary.ordinal };
    pushEvent(next, 'recovery', `Recovery "${rule.id}" applied.`, { ruleId: rule.id, amount: after - before, balance: after, boundaryKey: boundary.key });
  }
  return next;
}
