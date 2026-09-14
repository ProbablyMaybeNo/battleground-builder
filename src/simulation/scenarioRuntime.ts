import type { BattleRules, BattleRuntime } from './battleRuntimeTypes';
import type { BattleSetup, UnitPosition } from './deployment';
import {actionBudget} from './battleActionEconomy';
import { deploymentReadiness, previewPlacement } from './deployment';
import { footprintCoveredByRects } from './footprint';
import { positionErrors } from './movement';
import { defaultSpatialConfig } from './spatialGeometry';
import { applyResourceEffect, type ResourceTarget } from './sharedResources';
import { applyStatus } from './statusEffects';
import type { Phase2Configuration, Phase2RuntimeState, ReserveRule } from './phase2Completion';

type ScenarioSetup = Pick<BattleSetup, 'board' | 'teamIds' | 'content'> & Partial<Pick<BattleSetup, 'units'>>;
const clone = <T>(value: T): T => structuredClone(value);
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const text = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const scenarioFor = (state: Phase2RuntimeState) => state.configuration.scenarios.find(scenario => scenario.id === state.scenarioId)!;

export function validateScenarioDefinitions(configuration: Phase2Configuration, setup?: ScenarioSetup): void {
  for (const scenario of configuration.scenarios) {
    if (scenario.version !== 1 || typeof scenario.resettable !== 'boolean' || !record(scenario.startingResources) || !Array.isArray(scenario.startingStatuses)) throw Error('Scenario version, starting state or reset policy is invalid.');
    if ('alliances' in scenario || 'setupChoices' in scenario) throw Error('Scenario alliances and arbitrary setup choices are not supported. Use the existing opposing teams and explicit deployment rules.');
    for (const [id, amount] of Object.entries(scenario.startingResources)) if (!text(id) || !finite(amount)) throw Error('Scenario starting resources need named finite balances.');
    for (const status of scenario.startingStatuses) if (!status || !text(status.unitId) || !text(status.statusId) || !finite(status.magnitude)) throw Error('Scenario starting status is invalid.');
    const teams = new Set<string>(), orders = new Set<number>(), reserves = new Set<string>();
    for (const rule of scenario.deployment) {
      if (teams.has(rule.teamId) || orders.has(rule.order) || typeof rule.allowReserves !== 'boolean') throw Error('Use one deployment rule per team with a unique order and explicit reserve permission.');
      teams.add(rule.teamId); orders.add(rule.order);
      if (setup && rule.zoneId !== 'board:ground' && !setup.board.markers.some(marker => marker.id === rule.zoneId)) throw Error(`Deployment zone ${rule.zoneId} is missing.`);
    }
    if (setup && (teams.size !== setup.teamIds.length || setup.teamIds.some(id => !teams.has(id)))) throw Error('Every selected team needs exactly one deployment rule.');
    for (const rule of scenario.reserves) {
      if (!rule.unitIds.length || !rule.entryZoneIds.length || rule.unitIds.some(id => !text(id)) || rule.entryZoneIds.some(id => !text(id)) || new Set(rule.entryZoneIds).size !== rule.entryZoneIds.length) throw Error('Reserve rules need unique named units and entry zones.');
      const deployment = scenario.deployment.find(candidate => candidate.teamId === rule.teamId);
      if (!deployment?.allowReserves) throw Error(`Reserves are not allowed for team ${rule.teamId}.`);
      for (const id of rule.unitIds) {
        if (reserves.has(id)) throw Error(`Reserve ${id} is listed more than once.`);
        reserves.add(id);
        if (setup?.units && !setup.units.some(unit => unit.id === id && unit.teamId === rule.teamId)) throw Error(`Reserve ${id} does not belong to team ${rule.teamId}.`);
      }
      if (setup && rule.entryZoneIds.some(id => !setup.board.markers.some(marker => marker.id === id))) throw Error('A reserve entry zone is missing.');
    }
    if (setup?.units && scenario.startingStatuses.some(status => !setup.units!.some(unit => unit.id === status.unitId))) throw Error('A starting status references a missing unit.');
  }
}

export interface ScenarioReadiness { ready: boolean; errors: string[]; warnings: string[] }
export function scenarioReadiness(runtime: BattleRuntime, state: Phase2RuntimeState): ScenarioReadiness {
  const scenario = scenarioFor(state);
  if (!scenario) return { ready: false, errors: ['Scenario definition is missing.'], warnings: [] };
  const reserves = new Set(scenario.reserves.flatMap(rule => rule.unitIds));
  const errors = deploymentReadiness(runtime.setup, reserves);
  for (const id of reserves) if (runtime.setup.units.find(unit => unit.id === id)?.position) errors.push(`Reserve ${id} must begin off board.`);
  for (const rule of scenario.deployment) {
    const units = runtime.setup.units.filter(unit => unit.teamId === rule.teamId && unit.position && !reserves.has(unit.id));
    if (units.length < rule.minUnits || units.length > rule.maxUnits) errors.push(`${rule.teamId} needs ${rule.minUnits}–${rule.maxUnits} deployed units.`);
    const marker = runtime.setup.board.markers.find(candidate => candidate.id === rule.zoneId);
    if (rule.zoneId !== 'board:ground') for (const unit of units) if (!marker || !footprintCoveredByRects({ shape: unit.baseShape, width: unit.baseDiameter, depth: unit.baseDepth, facing: unit.facing }, unit.position!.x, unit.position!.y, [marker])) errors.push(`${unit.id} must fit entirely inside deployment zone ${rule.zoneId}.`);
  }
  return { ready: errors.length === 0, errors: [...new Set(errors)], warnings: [] };
}

function resourceTarget(runtime: BattleRuntime, key: string): { target: ResourceTarget; balance: number; min: number; max: number } {
  const resources = runtime.milestone?.resources;
  if (!resources) throw Error('Starting resources require a game-system resource definition.');
  const pool = resources.pools[key];
  if (pool) return { target: { kind: 'shared', poolId: key }, balance: pool.balance, min: 0, max: pool.capacitySnapshot };
  for (const [unitId, entries] of Object.entries(resources.unitResources)) for (const [resourceId, resource] of Object.entries(entries)) {
    if (`${unitId}:${resourceId}` === key) return { target: { kind: 'unit', unitId, resourceId }, balance: resource.balance, min: resource.minimum, max: resource.capacity };
  }
  throw Error(`Starting resource ${key} is missing. Use a shared pool ID or unitId:statId.`);
}

export function applyScenarioStartingState(runtime: BattleRuntime): BattleRuntime {
  if (!runtime.phase2) return runtime;
  const next = clone(runtime), state = next.phase2!, scenario = scenarioFor(state);
  const key = `scenario-start:${scenario.id}`;
  if (state.boundaryKeys.includes(key)) return runtime;
  const details: string[] = [];
  for (const [id, amount] of Object.entries(scenario.startingResources)) {
    const { target, balance, min, max } = resourceTarget(next, id);
    if (amount < min || amount > max) throw Error(`Starting resource ${id} must be within ${min}–${max}.`);
    next.milestone!.resources = applyResourceEffect(next.milestone!.resources, { id: `${key}:${id}`, target, type: amount >= balance ? 'grant' : 'drain', amount: Math.abs(amount - balance), bound: 'reject' });
    if (target.kind === 'unit') next.setup.units.find(unit => unit.id === target.unitId)!.stats[target.resourceId] = amount;
    details.push(`${id} starts at ${amount}.`);
  }
  for (const [index, status] of scenario.startingStatuses.entries()) {
    const definition = next.milestone?.configuration.system.statuses.find(candidate => candidate.id === status.statusId);
    if (!definition) throw Error(`Starting status ${status.statusId} is missing from the game system.`);
    const applied = applyStatus(next.milestone!.statuses, next.milestone!.configuration.system.statuses, { definitionRef: { collection: 'status', id: definition.id, version: definition.definitionVersion }, affectedUnitId: status.unitId, sourceId: key, magnitude: status.magnitude, contributionId: `${key}:${index}` });
    next.milestone!.statuses = applied.state;
    details.push(`${status.unitId}: ${definition.name} ${applied.applied ? 'applied' : applied.reason ?? 'not applied'}.`);
  }
  state.boundaryKeys.push(key);
  state.events.push({ seq: state.events.length, round: next.round, type: 'scenario', summary: 'Scenario starting state applied.', details });
  return next;
}

export function pendingScenarioChoice(runtime: BattleRuntime): boolean {
  if(runtime.phase2?.pendingObjective)return true;
  const state = runtime.milestone;
  return !!(runtime.reaction || state?.pendingInterrupt || state?.pendingArea || state?.pendingAction || state?.pendingMove || state?.sequence?.status === 'pending');
}

export function reserveIsAvailable(runtime: BattleRuntime, unitId: string): boolean {
  const state = runtime.phase2, live = state?.reserves[unitId];
  if (!state || !live?.reserve || !live.undeployed || runtime.eliminated.includes(unitId)) return false;
  const rule = scenarioFor(state).reserves.find(rule => rule.unitIds.includes(unitId));
  // Earlier saves had no timing ledger and exposed every undeployed reserve manually.
  // New battles always persist an explicit availability flag, including false before arrival.
  return !!rule && (live.available ?? true);
}

export function reservePlacementError(runtime: BattleRuntime, unitId: string, zoneId: string, position?: UnitPosition): string | null {
  const state = runtime.phase2, unit = runtime.setup.units.find(candidate => candidate.id === unitId);
  const rule = state && scenarioFor(state).reserves.find(candidate => candidate.unitIds.includes(unitId));
  if (!state || !unit || !rule || !state.reserves[unitId]?.reserve) return 'Choose a configured reserve unit.';
  if (!state.reserves[unitId].undeployed || runtime.eliminated.includes(unitId)) return 'This reserve has already arrived or been eliminated.';
  if (!rule.entryZoneIds.includes(zoneId)) return 'Choose an entry zone allowed for this reserve.';
  const zone = runtime.setup.board.markers.find(marker => marker.id === zoneId);
  if (!zone) return 'Entry zone is missing.';
  const occupants = runtime.setup.units.filter(candidate => candidate.id !== unitId && candidate.position && !runtime.eliminated.includes(candidate.id) && candidate.position.x >= zone.x && candidate.position.x <= zone.x + zone.w && candidate.position.y >= zone.y && candidate.position.y <= zone.y + zone.d);
  if (occupants.length >= rule.capacity) return 'Entry zone is at capacity.';
  if (!position) return 'Choose an entry position.';
  if (![position.x, position.y, position.z].every(finite)) return 'Entry coordinates must be finite.';
  if (!footprintCoveredByRects({ shape: unit.baseShape, width: unit.baseDiameter, depth: unit.baseDepth, facing: unit.facing }, position.x, position.y, [zone])) return 'Keep the entire base inside the entry zone.';
  return positionErrors(runtime.setup, runtime.setup.spatial ?? defaultSpatialConfig(runtime.setup.board), unitId, position).join(' ') || null;
}

export function defaultReservePosition(runtime: BattleRuntime, unitId: string, zoneId: string): UnitPosition | null {
  const zone = runtime.setup.board.markers.find(marker => marker.id === zoneId);
  if (!zone || reservePlacementError(runtime, unitId, zoneId) !== 'Choose an entry position.') return null;
  const candidate = (x: number, y: number) => {
    const preview = previewPlacement(runtime.setup, unitId, x, y);
    return preview.position && !reservePlacementError(runtime, unitId, zoneId, preview.position) ? preview.position : null;
  };
  const center = candidate(zone.x + zone.w / 2, zone.y + zone.d / 2);
  if (center) return center;
  // Bounded deterministic placement, with manual coordinates available for finer gaps.
  let attempts = 0;
  for (let y = zone.y + 0.5; y < zone.y + zone.d && attempts < 4096; y += 1) for (let x = zone.x + 0.5; x < zone.x + zone.w && attempts < 4096; x += 1) {
    attempts++;
    const position = candidate(x, y);
    if (position) return position;
  }
  return null;
}

function reserveEvent(runtime: BattleRuntime, summary: string, details: string[]): void {
  const state = runtime.phase2!;
  state.events.push({ seq: state.events.length, round: runtime.round, type: 'reserve', summary, details });
}

function arrive(runtime: BattleRuntime, unitId: string, position: UnitPosition): void {
  const unit = runtime.setup.units.find(unit => unit.id === unitId)!;
  unit.position = { ...position };
  runtime.phase2!.reserves[unitId] = { reserve: true, undeployed: false, arrived: true, available: false };
  const budget = actionBudget(runtime, unitId);
  (runtime.actionLimits ??= Object.fromEntries(runtime.setup.units.map(candidate => [candidate.id, runtime.rules.actionsPerUnit])))[unitId] = budget;
  runtime.actions[unitId] = (runtime.rules.turnMode ?? 'team') === 'team' && unit.teamId === runtime.teamOrder[runtime.turnIndex] ? budget : 0;
  reserveEvent(runtime, 'Reserve reinforcement arrived.', [`${unit.profileSnapshot.name} entered at ${position.x}, ${position.y}, height ${position.z}.`]);
}

function blocked(runtime: BattleRuntime, unitId: string, rule: ReserveRule): void {
  const live = runtime.phase2!.reserves[unitId];
  if (rule.blockedArrival === 'eliminate') {
    const unit = runtime.setup.units.find(unit => unit.id === unitId)!;
    unit.position = null;
    unit.stats[runtime.rules.healthStatId] = 0;
    runtime.actions[unitId] = 0;
    runtime.eliminated.push(unitId);
    live.undeployed = false; live.available = false;
    if (runtime.milestone) { runtime.milestone.injuries[unitId].health = 0; runtime.milestone.injuries[unitId].condition = 'eliminated'; }
    reserveEvent(runtime, 'Blocked reserve eliminated.', [`${unitId}: no automatic entry slot; scenario elimination policy applied.`]);
  } else {
    live.available = true;
    reserveEvent(runtime, 'Reserve arrival blocked.', [`${unitId}: ${rule.blockedArrival === 'choose-entry' ? 'choose another permitted entry position' : 'remains in reserve; retry when an entry becomes legal'}.`]);
  }
}

export function advanceReserveBoundary(runtime: BattleRuntime, boundary: Exclude<ReserveRule['arrivalBoundary'], 'manual'>, key: string, teamId?: string): BattleRuntime {
  if (!runtime.phase2) return runtime;
  const boundaryKey = `reserves:${boundary}:${key}`;
  if (runtime.phase2.boundaryKeys.includes(boundaryKey)) return runtime;
  const next = clone(runtime), state = next.phase2!;
  state.boundaryKeys.push(boundaryKey);
  for (const rule of scenarioFor(state).reserves.filter(rule => rule.arrivalBoundary === boundary && (boundary !== 'team-turn-start' || rule.teamId === teamId))) {
    for (const id of rule.unitIds) {
      const live = state.reserves[id];
      if (!live.undeployed || next.eliminated.includes(id) || (live.available && rule.blockedArrival === 'choose-entry')) continue;
      live.available = true;
      const entry = rule.entryZoneIds.map(zoneId => defaultReservePosition(next, id, zoneId)).find(position => position !== null);
      if (entry) arrive(next, id, entry); else blocked(next, id, rule);
    }
  }
  return next;
}

export function reserveDeploymentError(runtime: BattleRuntime, unitId: string): string | null {
  if (runtime.status !== 'playing') return 'Resume the battle before deploying reserves.';
  if (pendingScenarioChoice(runtime)) return 'Resolve the pending action or reaction before deploying reserves.';
  if (runtime.activation?.unitIds.length) return 'Finish the active group before deploying reserves.';
  const unit = runtime.setup.units.find(candidate => candidate.id === unitId);
  if (!unit || unit.teamId !== runtime.teamOrder[runtime.turnIndex]) return 'Only the active team may deploy its reserves.';
  if (!reserveIsAvailable(runtime, unitId)) return 'This reserve is not available at the current arrival boundary.';
  if (runtime.rules.turnMode === 'alternating-squad' && unit.squadId && runtime.setup.units.some(peer => peer.teamId === unit.teamId && peer.squadId === unit.squadId && runtime.activation?.completed.includes(peer.id))) return 'This squad has already activated. Deploy its reserve next round.';
  return null;
}

export function deployScenarioReserve(runtime: BattleRuntime, unitId: string, zoneId: string, position?: UnitPosition): BattleRuntime {
  const unavailable = reserveDeploymentError(runtime, unitId);
  if (unavailable) throw Error(unavailable);
  const rule = scenarioFor(runtime.phase2!).reserves.find(rule => rule.unitIds.includes(unitId))!;
  if (!rule.entryZoneIds.includes(zoneId)) throw Error('Choose an entry zone allowed for this reserve.');
  const target = position ?? defaultReservePosition(runtime, unitId, zoneId);
  if (!target && !position) {
    const next = clone(runtime);
    // Elimination is allowed only when no configured zone has an automatic entry slot.
    if (rule.entryZoneIds.some(id => defaultReservePosition(runtime, unitId, id))) throw Error('Choose another permitted entry zone or position.');
    blocked(next, unitId, rule);
    return next;
  }
  const error = reservePlacementError(runtime, unitId, zoneId, target ?? undefined);
  if (error) throw Error(error);
  const next = clone(runtime);
  arrive(next, unitId, target!);
  return next;
}

export function scenarioReset(runtime: BattleRuntime, restart: (setup: BattleSetup, rules: BattleRules, seed: number) => BattleRuntime): BattleRuntime {
  if (!runtime.phase2 || !scenarioFor(runtime.phase2).resettable) throw Error('This scenario does not allow reset.');
  const snapshot = runtime.phase2.resetSnapshot;
  if (!snapshot) throw Error('This older battle has no complete reset snapshot. Start a new battle from the original setup.');
  return restart(clone(snapshot.setup), clone(snapshot.rules), snapshot.seed);
}
