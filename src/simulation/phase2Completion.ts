/**
 * Phase 2 completion contracts.
 *
 * This module deliberately contains data contracts and deterministic helpers only.
 * It is the seam between the existing manual battle runtime and the later Phase 3
 * products. Nothing in here chooses an action or performs a simulation.
 */
import type { Board, Marker } from '../domain/model';
import type { BattleSetup, DeployedUnit, UnitPosition } from './deployment';
import type { BattleRuntime, BattleAction } from './battleRuntimeTypes';

export const PHASE2_SCHEMA = 'nexus.phase2' as const;
export const PHASE2_VERSION = 1 as const;
export const PHASE2_BUNDLE_SCHEMA = 'nexus.phase2_bundle' as const;
export const PHASE2_BUNDLE_VERSION = 1 as const;

export type Phase2Trigger = 'hack' | 'interact' | 'damage' | 'repair' | 'support-loss' | 'round-start' | 'team-turn-start';
export type TerrainEffect =
  | { type: 'state'; targetId: string; patch: Partial<TerrainRuntimeState> }
  | { type: 'ownership'; targetId: string; ownerId: string | null }
  | { type: 'enable'; targetId: string; enabled: boolean }
  | { type: 'durability'; targetId: string; delta: number }
  | { type: 'hazard'; targetId: string; enabled: boolean };

export interface TerrainLink {
  id: string;
  name: string;
  sourceId: string;
  trigger: Phase2Trigger;
  targetId: string;
  requiresSuccess?: boolean;
  requiredTags?: string[];
  uses?: number | null;
  cost?: number;
  effects: TerrainEffect[];
}

export interface TerrainRuntimeState {
  open?: boolean;
  locked?: boolean;
  destroyed?: boolean;
  used?: boolean;
  enabled?: boolean;
  ownerId?: string | null;
  durability?: number;
  hazardEnabled?: boolean;
}

export interface HazardDefinition {
  id: string;
  name: string;
  markerId: string;
  damage: number;
  movementCost: number;
  statusId?: string;
  priority: number;
  stacking: 'highest' | 'additive';
  trigger: 'enter' | 'end-activation' | 'round-start';
}

export interface EnvironmentModifier {
  id: string;
  name: string;
  tags: string[];
  boundary: 'battle-start' | 'round-start' | 'team-turn-start';
  duration: number | null;
  movementCostAdd: number;
  sightRangeMultiplier: number;
  checkModifier: number;
  enabled: boolean;
}

export interface DeploymentRule {
  zoneId: string;
  teamId: string;
  order: number;
  minUnits: number;
  maxUnits: number;
  allowReserves: boolean;
}

export interface ReserveRule {
  unitIds: string[];
  teamId: string;
  arrivalBoundary: 'battle-start' | 'round-start' | 'team-turn-start' | 'manual';
  entryZoneIds: string[];
  capacity: number;
  blockedArrival: 'remain-reserve' | 'choose-entry' | 'eliminate';
}

export interface ScenarioDefinition {
  id: string;
  version: number;
  name: string;
  boardId: string;
  systemId: string;
  systemVersion: number;
  deployment: DeploymentRule[];
  startingResources: Record<string, number>;
  startingStatuses: Array<{ unitId: string; statusId: string; magnitude: number }>;
  reserves: ReserveRule[];
  roundLimit: number;
  resettable: boolean;
}

export type ObjectiveKind = 'capture' | 'hold' | 'contest' | 'pickup' | 'carry' | 'deliver';
export interface ObjectiveDefinition {
  id: string;
  name: string;
  markerId: string;
  kind: ObjectiveKind;
  points: number;
  interactionRange: number;
  interactionCheckId?: string;
  carrierTags?: string[];
  eligibleTeamIds?: string[];
  scoreBoundary: 'interaction' | 'activation' | 'team-turn' | 'round' | 'battle-end';
  deliveryMarkerId?: string;
  contestedBlocksScore: boolean;
}

export interface VictoryCondition {
  mode: 'any' | 'all';
  threshold?: number;
  elimination: boolean;
  survival: boolean;
  extraction: boolean;
  drawOnSimultaneous: boolean;
  noProgressRounds: number | null;
}

export interface Phase2Configuration {
  schema: typeof PHASE2_SCHEMA;
  version: typeof PHASE2_VERSION;
  id: string;
  revision: number;
  name: string;
  systemId: string;
  systemVersion: number;
  terrainLinks: TerrainLink[];
  hazards: HazardDefinition[];
  environment: EnvironmentModifier[];
  scenarios: ScenarioDefinition[];
  activeScenarioId: string;
  objectives: ObjectiveDefinition[];
  victory: VictoryCondition;
}

export interface ObjectiveRuntimeState {
  ownerId: string | null;
  carrierId: string | null;
  contested: boolean;
  heldBy: string | null;
  delivered: boolean;
}

export interface Phase2Event {
  seq: number;
  round: number;
  type: 'terrain' | 'hazard' | 'environment' | 'reserve' | 'objective' | 'scenario';
  summary: string;
  details: string[];
}

export interface Phase2RuntimeState {
  schema: 'nexus.phase2_runtime';
  version: 1;
  configuration: Phase2Configuration;
  scenarioId: string;
  initialSetup: BattleSetup;
  terrain: Record<string, TerrainRuntimeState>;
  hazardEnabled: Record<string, boolean>;
  environment: Record<string, { enabled: boolean; remaining: number | null }>;
  objectives: Record<string, ObjectiveRuntimeState>;
  reserves: Record<string, { reserve: boolean; undeployed: boolean; arrived: boolean }>;
  score: Record<string, number>;
  scoringHistory: Array<{ objectiveId: string; teamId: string; points: number; eventKey: string }>;
  events: Phase2Event[];
  boundaryKeys: string[];
  lastProgressRound: number;
}

const clone = <T>(value: T): T => structuredClone(value);
const text = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const refIds = (board: Board): Set<string> => new Set([...board.structures, ...board.elements, ...board.markers].map(item => item.id));
const markers = (board: Board): Marker[] => board.markers;

function fail(message: string): never { throw new Error(`Invalid Phase 2 configuration: ${message}`); }

export function validatePhase2Configuration(value: unknown, setup?: Pick<BattleSetup, 'board' | 'teamIds' | 'content'>): Phase2Configuration {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('expected an object');
  const c = clone(value as Phase2Configuration);
  if (c.schema !== PHASE2_SCHEMA || c.version !== PHASE2_VERSION || !text(c.id) || !text(c.name) || !Number.isInteger(c.revision) || c.revision < 1) fail('expected a named version 1 package with a positive revision');
  if (!text(c.systemId) || !Number.isInteger(c.systemVersion) || c.systemVersion < 1) fail('system reference is invalid');
  for (const [index, link] of (c.terrainLinks ?? []).entries()) {
    if (!text(link.id) || !text(link.name) || !text(link.sourceId) || !text(link.targetId) || !Array.isArray(link.effects) || !['hack', 'interact', 'damage', 'repair', 'support-loss', 'round-start', 'team-turn-start'].includes(link.trigger)) fail(`terrainLinks[${index}] is invalid`);
    if (link.uses !== null && link.uses !== undefined && (!Number.isInteger(link.uses) || link.uses < 0)) fail(`terrainLinks[${index}].uses must be null or a non-negative integer`);
    if (link.cost !== undefined && (!finite(link.cost) || link.cost < 0)) fail(`terrainLinks[${index}].cost must be non-negative`);
    for (const effect of link.effects) if (!effect || !text(effect.targetId) || !['state', 'ownership', 'enable', 'durability', 'hazard'].includes(effect.type)) fail(`terrainLinks[${index}] has an invalid effect`);
  }
  for (const [index, hazard] of (c.hazards ?? []).entries()) if (!text(hazard.id) || !text(hazard.name) || !text(hazard.markerId) || !finite(hazard.damage) || hazard.damage < 0 || !finite(hazard.movementCost) || hazard.movementCost < 0 || !finite(hazard.priority) || !['highest', 'additive'].includes(hazard.stacking) || !['enter', 'end-activation', 'round-start'].includes(hazard.trigger)) fail(`hazards[${index}] is invalid`);
  for (const [index, environment] of (c.environment ?? []).entries()) if (!text(environment.id) || !text(environment.name) || !Array.isArray(environment.tags) || !['battle-start', 'round-start', 'team-turn-start'].includes(environment.boundary) || (environment.duration !== null && (!Number.isInteger(environment.duration) || environment.duration < 0)) || !finite(environment.movementCostAdd) || !finite(environment.sightRangeMultiplier) || environment.sightRangeMultiplier <= 0 || !finite(environment.checkModifier)) fail(`environment[${index}] is invalid`);
  const scenarioIds = new Set<string>();
  for (const [index, scenario] of (c.scenarios ?? []).entries()) {
    if (!text(scenario.id) || scenarioIds.has(scenario.id) || !text(scenario.name) || !text(scenario.boardId) || !text(scenario.systemId) || !Number.isInteger(scenario.systemVersion) || scenario.systemVersion < 1 || !Array.isArray(scenario.deployment) || !Array.isArray(scenario.reserves) || !Number.isInteger(scenario.roundLimit) || scenario.roundLimit < 0) fail(`scenarios[${index}] is invalid`);
    scenarioIds.add(scenario.id);
    for (const rule of scenario.deployment) if (!text(rule.zoneId) || !text(rule.teamId) || !Number.isInteger(rule.order) || rule.order < 0 || !Number.isInteger(rule.minUnits) || rule.minUnits < 0 || !Number.isInteger(rule.maxUnits) || rule.maxUnits < rule.minUnits) fail(`scenarios[${index}] has an invalid deployment rule`);
    for (const reserve of scenario.reserves) if (!text(reserve.teamId) || !Array.isArray(reserve.unitIds) || !Array.isArray(reserve.entryZoneIds) || !Number.isInteger(reserve.capacity) || reserve.capacity < 1 || !['battle-start', 'round-start', 'team-turn-start', 'manual'].includes(reserve.arrivalBoundary) || !['remain-reserve', 'choose-entry', 'eliminate'].includes(reserve.blockedArrival)) fail(`scenarios[${index}] has an invalid reserve rule`);
  }
  if (!scenarioIds.has(c.activeScenarioId)) fail('activeScenarioId does not reference a scenario');
  const objectiveIds = new Set<string>();
  for (const [index, objective] of (c.objectives ?? []).entries()) if (!text(objective.id) || objectiveIds.has(objective.id) || !text(objective.name) || !text(objective.markerId) || !['capture', 'hold', 'contest', 'pickup', 'carry', 'deliver'].includes(objective.kind) || !finite(objective.points) || objective.points <= 0 || !finite(objective.interactionRange) || objective.interactionRange < 0 || !['interaction', 'activation', 'team-turn', 'round', 'battle-end'].includes(objective.scoreBoundary) || (objective.kind === 'deliver' && !text(objective.deliveryMarkerId)) || (objective.carrierTags !== undefined && !Array.isArray(objective.carrierTags))) fail(`objectives[${index}] is invalid`);
    else objectiveIds.add(objective.id);
  if (!c.victory || !['any', 'all'].includes(c.victory.mode) || (c.victory.threshold !== undefined && (!finite(c.victory.threshold) || c.victory.threshold < 0)) || !Number.isInteger(c.victory.noProgressRounds ?? 0) || (c.victory.noProgressRounds !== null && (c.victory.noProgressRounds! < 0))) fail('victory policy is invalid');
  if (setup) {
    const ids = refIds(setup.board);
    for (const link of c.terrainLinks) if (!ids.has(link.sourceId) || !ids.has(link.targetId)) fail(`terrain link ${link.id} references a missing board entity`);
    for (const hazard of c.hazards) if (!ids.has(hazard.markerId)) fail(`hazard ${hazard.id} references a missing marker`);
    for (const objective of c.objectives) if (!ids.has(objective.markerId) || (objective.deliveryMarkerId && !ids.has(objective.deliveryMarkerId))) fail(`objective ${objective.id} references a missing board marker`);
    for (const scenario of c.scenarios) {
      if (scenario.boardId !== (setup as BattleSetup).id) fail(`scenario ${scenario.id} references board ${scenario.boardId}, expected ${(setup as BattleSetup).id}`);
      if (scenario.systemId !== c.systemId || scenario.systemVersion !== c.systemVersion) fail(`scenario ${scenario.id} is not frozen to the package system version`);
      for (const rule of scenario.deployment) if (!setup.teamIds.includes(rule.teamId)) fail(`deployment rule references team ${rule.teamId}`);
    }
  }
  return c;
}

export function defaultPhase2Configuration(setup: BattleSetup, systemId = 'starter-system', systemVersion = 1): Phase2Configuration {
  const terminal = setup.board.markers.find(marker => marker.type === 'terminal');
  const door = setup.board.elements.find(element => element.type === 'doorway');
  const objective = setup.board.markers.find(marker => marker.type === 'objective');
  const firstZone = setup.board.markers.find(marker => marker.type === 'deployment');
  const scenario: ScenarioDefinition = { id: 'standard-scenario', version: 1, name: 'Standard manual scenario', boardId: setup.id, systemId, systemVersion, deployment: setup.teamIds.map((teamId, order) => ({zoneId: firstZone?.id ?? 'board:ground', teamId, order, minUnits: 0, maxUnits: 500, allowReserves: true})), startingResources: {}, startingStatuses: [], reserves: [], roundLimit: 0, resettable: true };
  return validatePhase2Configuration({schema: PHASE2_SCHEMA, version: 1, id: crypto.randomUUID(), revision: 1, name: 'Phase 2 scenario package', systemId, systemVersion, terrainLinks: terminal && door ? [{id: 'terminal-door-link', name: 'Terminal unlocks door', sourceId: terminal.id, trigger: 'hack', targetId: door.id, requiresSuccess: true, uses: null, cost: 0, effects: [{type: 'state', targetId: door.id, patch: {locked: false, open: true}}]}] : [], hazards: [], environment: [], scenarios: [scenario], activeScenarioId: scenario.id, objectives: objective ? [{id: objective.id, name: objective.name, markerId: objective.id, kind: 'capture', points: 1, interactionRange: 2, scoreBoundary: 'interaction', contestedBlocksScore: true}] : [], victory: {mode: 'any', threshold: 1, elimination: true, survival: true, extraction: false, drawOnSimultaneous: true, noProgressRounds: null} }, setup);
}

function markerFor(setup: BattleSetup, id: string): Marker | undefined { return markers(setup.board).find(marker => marker.id === id); }
function inMarker(unit: DeployedUnit, marker: Marker): boolean { return !!unit.position && unit.position.x >= marker.x && unit.position.x <= marker.x + marker.w && unit.position.y >= marker.y && unit.position.y <= marker.y + marker.d; }
function phaseEvent(state: Phase2RuntimeState, runtime: BattleRuntime, type: Phase2Event['type'], summary: string, details: string[]): void { state.events.push({seq: state.events.length, round: runtime.round, type, summary, details}); }

export function createPhase2Runtime(runtime: BattleRuntime, configurationInput: Phase2Configuration): Phase2RuntimeState {
  const configuration = validatePhase2Configuration(configurationInput, runtime.setup);
  const scenario = configuration.scenarios.find(item => item.id === configuration.activeScenarioId)!;
  const terrain: Record<string, TerrainRuntimeState> = {};
  for (const [id, state] of Object.entries(runtime.setup.spatial?.states ?? {})) terrain[id] = clone(state);
  for (const link of configuration.terrainLinks) for (const effect of link.effects) if (!terrain[effect.targetId]) terrain[effect.targetId] = {};
  const objectives = Object.fromEntries(configuration.objectives.map(objective => [objective.id, {ownerId: null, carrierId: null, contested: false, heldBy: null, delivered: false} satisfies ObjectiveRuntimeState]));
  const reserves = Object.fromEntries(runtime.setup.units.map(unit => [unit.id, {reserve: false, undeployed: !unit.position, arrived: !!unit.position}]));
  for (const reserve of scenario.reserves) for (const unitId of reserve.unitIds) if (reserves[unitId]) reserves[unitId] = {reserve: true, undeployed: true, arrived: false};
  const state: Phase2RuntimeState = {schema: 'nexus.phase2_runtime', version: 1, configuration, scenarioId: scenario.id, initialSetup: clone(runtime.setup), terrain, hazardEnabled: Object.fromEntries(configuration.hazards.map(hazard => [hazard.id, true])), environment: Object.fromEntries(configuration.environment.map(item => [item.id, {enabled: item.enabled, remaining: item.duration}])), objectives, reserves, score: Object.fromEntries(runtime.teamOrder.map(team => [team, 0])), scoringHistory: [], events: [], boundaryKeys: [], lastProgressRound: runtime.round};
  phaseEvent(state, runtime, 'scenario', `Scenario ${scenario.name} started.`, [`Board snapshot ${runtime.setup.board.name}; system ${configuration.systemId} r${configuration.systemVersion}.`, `Reset is ${scenario.resettable ? 'available' : 'disabled'}.`]);
  return state;
}

export function validatePhase2Runtime(runtime: BattleRuntime): void {
  const state = runtime.phase2;
  if (!state) return;
  if (state.schema !== 'nexus.phase2_runtime' || state.version !== 1) throw Error('Invalid Phase 2 runtime schema.');
  validatePhase2Configuration(state.configuration, runtime.setup);
  if (!state.configuration.scenarios.some(scenario => scenario.id === state.scenarioId)) throw Error('Phase 2 runtime references a missing scenario.');
  for (const unit of runtime.setup.units) if (!state.reserves[unit.id]) throw Error(`Phase 2 reserve state is missing ${unit.id}.`);
  for (const objective of state.configuration.objectives) if (!state.objectives[objective.id]) throw Error(`Phase 2 objective state is missing ${objective.id}.`);
  if (state.events.some((event, index) => event.seq !== index)) throw Error('Phase 2 event sequence is invalid.');
}

export interface TerrainPropagationResult { state: Phase2RuntimeState; changed: string[]; details: string[]; }
export function propagateTerrain(runtime: BattleRuntime, stateInput: Phase2RuntimeState, sourceId: string, trigger: Phase2Trigger, success = true): TerrainPropagationResult {
  const state = clone(stateInput), links = state.configuration.terrainLinks.filter(link => link.sourceId === sourceId && link.trigger === trigger && (!link.requiresSuccess || success));
  const details: string[] = [], changed: string[] = [], queue = [...links], seen = new Set<string>();
  let processed = 0;
  while (queue.length && processed < 64) {
    const link = queue.shift()!; processed += 1;
    const usesKey = `link:${link.id}`;
    const uses = (state.terrain[usesKey] as TerrainRuntimeState | undefined)?.durability;
    if (link.uses !== null && link.uses !== undefined && uses !== undefined && uses >= link.uses) continue;
    if (seen.has(link.id)) continue; seen.add(link.id);
    for (const effect of link.effects) {
      const target = state.terrain[effect.targetId] ?? {};
      if (effect.type === 'state') Object.assign(target, effect.patch);
      if (effect.type === 'ownership') target.ownerId = effect.ownerId;
      if (effect.type === 'enable') target.enabled = effect.enabled;
      if (effect.type === 'durability') target.durability = Math.max(0, (target.durability ?? 0) + effect.delta);
      if (effect.type === 'hazard') target.hazardEnabled = effect.enabled;
      state.terrain[effect.targetId] = target; changed.push(effect.targetId); details.push(`${link.name}: ${effect.type} applied to ${effect.targetId}.`);
      const chained = state.configuration.terrainLinks.filter(candidate => candidate.sourceId === effect.targetId && candidate.trigger === 'support-loss' && !seen.has(candidate.id)); queue.push(...chained);
    }
    if (link.uses !== null && link.uses !== undefined) state.terrain[usesKey] = {durability: (uses ?? 0) + 1};
  }
  if (queue.length) details.push('Terrain propagation stopped at the bounded 64-link safety limit.');
  if (changed.length) phaseEvent(state, runtime, 'terrain', `${links.length} terrain link(s) propagated.`, details);
  return {state, changed: [...new Set(changed)], details};
}

export function applyEnvironmentBoundary(runtime: BattleRuntime, stateInput: Phase2RuntimeState, boundary: EnvironmentModifier['boundary'], key: string): {state: Phase2RuntimeState; details: string[]} {
  const state = clone(stateInput), details: string[] = [], boundaryKey = `${boundary}:${key}`;
  if (state.boundaryKeys.includes(boundaryKey)) return {state, details};
  for (const modifier of state.configuration.environment.filter(item => item.boundary === boundary)) {
    const live = state.environment[modifier.id]; if (!live) continue;
    if (modifier.duration !== null && live.remaining !== null && live.remaining <= 0) { live.enabled = false; continue; }
    live.enabled = modifier.enabled; if (live.remaining !== null) live.remaining = Math.max(0, live.remaining - 1); details.push(`${modifier.name} is ${live.enabled ? 'active' : 'inactive'}.`);
  }
  state.boundaryKeys.push(boundaryKey); if (details.length) phaseEvent(state, runtime, 'environment', `${boundary} environment applied.`, details); return {state, details};
}

export function applyHazards(runtime: BattleRuntime, stateInput: Phase2RuntimeState, unitId: string, trigger: HazardDefinition['trigger']): {state: Phase2RuntimeState; damage: number; movementCost: number; hazardIds: string[]; details: string[]} {
  const state = clone(stateInput), unit = runtime.setup.units.find(candidate => candidate.id === unitId), details: string[] = [], hazards: HazardDefinition[] = [];
  if (!unit?.position) return {state, damage: 0, movementCost: 0, hazardIds: [], details};
  for (const hazard of state.configuration.hazards.filter(item => item.trigger === trigger && state.hazardEnabled[item.id] !== false)) { const marker = markerFor(runtime.setup, hazard.markerId); if (marker && inMarker(unit, marker)) hazards.push(hazard); }
  const ordered = [...hazards].sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id)); const damage = ordered.reduce((sum, hazard) => sum + (hazard.stacking === 'additive' ? hazard.damage : sum ? 0 : hazard.damage), 0); const movementCost = ordered.reduce((sum, hazard) => sum + hazard.movementCost, 0); if (ordered.length) { for (const hazard of ordered) details.push(`${hazard.name}: +${hazard.damage} damage, +${hazard.movementCost} movement cost.`); phaseEvent(state, runtime, 'hazard', `Hazards applied to ${unit.profileSnapshot.name}.`, details); } return {state, damage, movementCost, hazardIds: ordered.map(hazard => hazard.id), details};
}

export interface ScenarioReadiness {ready: boolean; errors: string[]; warnings: string[];}
export function scenarioReadiness(runtime: BattleRuntime, state: Phase2RuntimeState): ScenarioReadiness { const scenario = state.configuration.scenarios.find(item => item.id === state.scenarioId); if (!scenario) return {ready: false, errors: ['Scenario definition is missing.'], warnings: []}; const errors: string[] = [], warnings: string[] = []; for (const rule of scenario.deployment) { const teamUnits = runtime.setup.units.filter(unit => unit.teamId === rule.teamId && unit.position); if (teamUnits.length < rule.minUnits) errors.push(`${rule.teamId} needs at least ${rule.minUnits} deployed unit(s).`); if (teamUnits.length > rule.maxUnits) errors.push(`${rule.teamId} exceeds the ${rule.maxUnits}-unit deployment limit.`); if (rule.zoneId !== 'board:ground' && !markerFor(runtime.setup, rule.zoneId)) errors.push(`Deployment zone ${rule.zoneId} is missing.`); } for (const unit of runtime.setup.units) if (state.reserves[unit.id]?.reserve && unit.position) warnings.push(`${unit.profileSnapshot.name} is marked reserve but already deployed.`); return {ready: errors.length === 0, errors, warnings}; }

export function deployReserve(runtime: BattleRuntime, stateInput: Phase2RuntimeState, unitId: string, zoneId: string): {state: Phase2RuntimeState; position: UnitPosition; details: string[]} {
  const state = clone(stateInput), unit = runtime.setup.units.find(candidate => candidate.id === unitId), zone = markerFor(runtime.setup, zoneId); if (!unit || !state.reserves[unitId]?.reserve) throw Error('Unit is not in reserve.'); if (!zone) throw Error(`Entry zone ${zoneId} was not found.`); if (!state.reserves[unitId].undeployed) throw Error('Reserve unit has already arrived.'); const occupants = runtime.setup.units.filter(candidate => candidate.position && candidate.position.x >= zone.x && candidate.position.x <= zone.x + zone.w && candidate.position.y >= zone.y && candidate.position.y <= zone.y + zone.d); const scenario = state.configuration.scenarios.find(item => item.id === state.scenarioId)!; const rule = scenario.reserves.find(candidate => candidate.unitIds.includes(unitId)); if (rule && occupants.length >= rule.capacity) { if (rule.blockedArrival === 'eliminate') throw Error('Entry zone is full; this reserve is eliminated by the scenario policy.'); throw Error('Entry zone is full; choose another legal entry zone.'); } const position = {x: zone.x + Math.min(zone.w / 2, Math.max(unit.baseDiameter / 2, .5)), y: zone.y + Math.min(zone.d / 2, Math.max(unit.baseDiameter / 2, .5)), z: 0}; state.reserves[unitId] = {reserve: true, undeployed: false, arrived: true}; const details = [`${unit.profileSnapshot.name} entered from reserve at ${zone.name}.`]; phaseEvent(state, runtime, 'reserve', 'Reserve reinforcement arrived.', details); return {state, position, details};
}

export function updateObjectiveState(runtime: BattleRuntime, stateInput: Phase2RuntimeState, unitId: string, objectiveId: string, operation: 'capture' | 'pickup' | 'drop' | 'deliver' | 'hold' | 'contest', eventKey: string): {state: Phase2RuntimeState; points: number; teamId: string; details: string[]} {
  const state = clone(stateInput), unit = runtime.setup.units.find(candidate => candidate.id === unitId), definition = state.configuration.objectives.find(candidate => candidate.id === objectiveId), objective = definition && state.objectives[objectiveId]; if (!unit || !definition || !objective) throw Error('Objective reference is missing.'); const teamId = unit.teamId; const marker = markerFor(runtime.setup, definition.markerId); if (!marker || !inMarker(unit, marker)) throw Error('Unit is not inside the objective area.'); if (definition.eligibleTeamIds && !definition.eligibleTeamIds.includes(teamId)) throw Error('That team is not eligible for this objective.'); if (definition.carrierTags?.length && !definition.carrierTags.every(tag => (unit.profileSnapshot.tags ?? []).includes(tag))) throw Error('This unit cannot carry the objective.'); const opposing = runtime.setup.units.some(candidate => candidate.id !== unitId && candidate.teamId !== teamId && inMarker(candidate, marker)); objective.contested = opposing; if (opposing && definition.contestedBlocksScore) throw Error('Objective is contested.'); if (operation === 'capture' || operation === 'hold') { objective.ownerId = teamId; objective.heldBy = teamId; } if (operation === 'pickup') objective.carrierId = unitId; if (operation === 'drop') objective.carrierId = null; if (operation === 'deliver') { if (!objective.carrierId || objective.carrierId !== unitId || (definition.deliveryMarkerId && !markerFor(runtime.setup, definition.deliveryMarkerId))) throw Error('The objective is not carried to a valid delivery point.'); objective.delivered = true; } let points = definition.points; if (operation === 'drop' || (operation === 'contest' && opposing)) points = 0; if (state.scoringHistory.some(item => item.eventKey === eventKey)) points = 0; if (points > 0 && definition.scoreBoundary === 'interaction') { state.score[teamId] = (state.score[teamId] ?? 0) + points; state.scoringHistory.push({objectiveId, teamId, points, eventKey}); } const details = [`${definition.name}: ${operation} by ${unit.profileSnapshot.name}.`, points > 0 ? `${teamId} scores ${points} point(s).` : 'No points awarded.']; phaseEvent(state, runtime, 'objective', `${definition.name} updated.`, details); return {state, points, teamId, details};
}

export function scenarioReset(runtime: BattleRuntime, stateInput: Phase2RuntimeState): {runtime: BattleRuntime; state: Phase2RuntimeState} { const state = clone(stateInput), next = clone(runtime); next.setup = clone(state.initialSetup); next.eliminated = []; next.scores = Object.fromEntries(next.teamOrder.map(team => [team, 0])); next.round = 1; next.turnIndex = 0; next.actions = Object.fromEntries(next.setup.units.map(unit => [unit.id, next.rules.actionsPerUnit])); next.status = 'playing'; next.winner = null; next.events = []; state.terrain = clone(state.initialSetup.spatial?.states ?? {}); state.score = Object.fromEntries(next.teamOrder.map(team => [team, 0])); state.scoringHistory = []; state.events = []; state.boundaryKeys = []; state.objectives = Object.fromEntries(state.configuration.objectives.map(objective => [objective.id, {ownerId: null, carrierId: null, contested: false, heldBy: null, delivered: false}])); phaseEvent(state, next, 'scenario', 'Scenario reset to its original snapshot.', [`${next.setup.units.length} unit state(s) restored.`]); return {runtime: next, state}; }

export function phase2Victory(runtime: BattleRuntime, state: Phase2RuntimeState): {status: 'playing'|'finished'; winner: string|null; tie: boolean; explanation: string[]} { const totals = state.score, highest = Math.max(...Object.values(totals), 0), leaders = Object.keys(totals).filter(team => totals[team] === highest), threshold = state.configuration.victory.threshold ?? Infinity, objectiveWin = highest >= threshold && threshold !== Infinity; const elimination = state.configuration.victory.elimination ? runtime.teamOrder.filter(team => runtime.setup.units.some(unit => unit.teamId === team && !runtime.eliminated.includes(unit.id))).length <= 1 : false; const tie = leaders.length !== 1 && (objectiveWin || elimination); return {status: objectiveWin || elimination ? 'finished' : 'playing', winner: tie ? null : objectiveWin || elimination ? leaders[0] ?? null : null, tie, explanation: [`Scores: ${Object.entries(totals).map(([team, score]) => `${team} ${score}`).join(', ') || 'none'}.`, objectiveWin ? `Threshold ${threshold} reached.` : elimination ? 'Elimination condition reached.' : 'Victory conditions remain unresolved.']}; }

export interface Phase2Bundle { schema: typeof PHASE2_BUNDLE_SCHEMA; version: typeof PHASE2_BUNDLE_VERSION; exportedAt: string; package: Phase2Configuration; scenario: ScenarioDefinition; setup: BattleSetup; runtime?: BattleRuntime; manifest: {boardId: string; systemId: string; systemVersion: number; scenarioId: string; files: string[]}; }
export function createPhase2Bundle(setup: BattleSetup, configuration: Phase2Configuration, runtime?: BattleRuntime): Phase2Bundle { const packageValue = validatePhase2Configuration(configuration, setup), scenario = packageValue.scenarios.find(item => item.id === packageValue.activeScenarioId)!; return {schema: PHASE2_BUNDLE_SCHEMA, version: PHASE2_BUNDLE_VERSION, exportedAt: new Date().toISOString(), package: packageValue, scenario, setup: clone(setup), ...(runtime ? {runtime: clone(runtime)} : {}), manifest: {boardId: setup.id, systemId: packageValue.systemId, systemVersion: packageValue.systemVersion, scenarioId: scenario.id, files: ['board', 'content', 'phase2-package', 'scenario', ...(runtime ? ['battle-runtime'] : [])]}}; }
export function serializePhase2Bundle(bundle: Phase2Bundle): string { const checked = parsePhase2Bundle(JSON.stringify(bundle)); return JSON.stringify(checked, null, 2); }
export function parsePhase2Bundle(raw: string): Phase2Bundle { let value: unknown; try { value = JSON.parse(raw); } catch { throw Error('Phase 2 bundle is not valid JSON.'); } const bundle = value as Phase2Bundle; if (!bundle || bundle.schema !== PHASE2_BUNDLE_SCHEMA || bundle.version !== PHASE2_BUNDLE_VERSION || !bundle.setup || !bundle.package || !bundle.scenario) throw Error('Expected a version 1 Phase 2 bundle.'); const packageValue = validatePhase2Configuration(bundle.package, bundle.setup); if (bundle.manifest?.boardId !== bundle.setup.id || bundle.manifest.systemId !== packageValue.systemId || bundle.manifest.scenarioId !== packageValue.activeScenarioId) throw Error('Phase 2 bundle manifest does not match its content.'); return {...clone(bundle), package: packageValue, scenario: packageValue.scenarios.find(item => item.id === packageValue.activeScenarioId)!}; }

export const REFERENCE_SYSTEMS = {
  'summed-roll-over': {id: 'reference-summed-roll-over', name: 'Summed roll-over', checkMode: 'sum', target: 7, turnMode: 'team', resourceRule: 'team command pool', scenario: 'capture-and-hold'},
  'success-pool': {id: 'reference-success-pool', name: 'Success pool', checkMode: 'count_successes', target: 2, turnMode: 'alternating-unit', resourceRule: 'activation tokens', scenario: 'pickup-and-deliver'},
  'opposed-roll-under': {id: 'reference-opposed-roll-under', name: 'Opposed roll-under', checkMode: 'opposed', target: 4, turnMode: 'initiative-unit', resourceRule: 'reaction reserve', scenario: 'extraction-and-contest'},
} as const;
export type ReferenceSystemKind=keyof typeof REFERENCE_SYSTEMS;
export function referenceSystemContract(kind:ReferenceSystemKind){return {...REFERENCE_SYSTEMS[kind],supported:['manual dice','pending save/resume','linked terrain','reserves','objectives','event log','portable bundle'] as const,phase3Excluded:['automated players','headless batch simulation','replay analysis'] as const};}

export const PHASE2_SUPPORTED_OPERATIONS = [
  ['linked terrain', 'terminal hack, door state, ownership, durability and bounded propagation'],
  ['environment', 'hazard zones and time modifiers with explicit priority/stacking'],
  ['scenario setup', 'named snapshots, deployment rules, reserves and reset'],
  ['objectives', 'capture, hold, contest, pickup, carry, drop and deliver'],
  ['victory', 'threshold, elimination, survival, extraction, ties and no-progress boundary'],
  ['manual continuity', 'pending actions, deterministic dice, save/resume and event logs'],
] as const;

export function actionForPhase2Interaction(actorId: string, targetId: string, operation: 'hack'|'interact'|'repair'|'damage'): BattleAction { return operation === 'hack' ? {type: 'hack', actorId, terrainId: targetId} : operation === 'interact' ? {type: 'interact', actorId, terrainId: targetId, operation: 'use'} : {type: 'demolish', actorId, terrainId: targetId}; }
