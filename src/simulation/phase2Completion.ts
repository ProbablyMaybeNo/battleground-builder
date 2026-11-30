import {validateMilestoneConfiguration,type MilestoneConfiguration} from './milestoneDefinitions';
import {validateBattleRuntime,startBattle,defaultBattleRules} from './battleRuntime';
/**
 * Phase 2 completion contracts.
 *
 * This module deliberately contains data contracts and deterministic helpers only.
 * It is the seam between the existing manual battle runtime and the later Phase 3
 * products. Nothing in here chooses an action or performs a simulation.
 */
import type { Board } from '../domain/model';
import { validateBattleSetup } from './deployment';
import type { BattleSetup, UnitPosition } from './deployment';
import type { BattleRuntime, BattleAction, BattleRules } from './battleRuntimeTypes';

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
  apCost?: number;
  resourceCosts?: Array<{statId:string;amount:number}>;
  payment?: 'attempt'|'success';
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
  deliveredBy?: string;
  /** Omitted until dropped; older saves locate uncarried objectives at their source marker. */
  droppedPosition?: UnitPosition;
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
  resetSnapshot?: {setup: BattleSetup; rules: BattleRules; seed: number};
  terrain: Record<string, TerrainRuntimeState>;
  hazardEnabled: Record<string, boolean>;
  environment: Record<string, { enabled: boolean; remaining: number | null; started?: boolean }>;
  terrainExecutionVersion?: 1;
  linkUses?: Record<string,number>;
  objectives: Record<string, ObjectiveRuntimeState>;
  reserves: Record<string, { reserve: boolean; undeployed: boolean; arrived: boolean; available?: boolean }>;
  score: Record<string, number>;
  scoringHistory: Array<{ objectiveId: string; teamId: string; points: number; eventKey: string }>;
  events: Phase2Event[];
  boundaryKeys: string[];
  lastProgressRound: number;
  progressSignature?: string;
  pendingObjective?: {actorId:string;objectiveId:string;operation:import('./objectiveInteractions').ObjectiveOperation};
  outcome?: {reason:string;winner:string|null};
}

import {validateObjectiveConfiguration,validateObjectiveRuntime} from './objectiveLifecycle';
import {validateTerrainConfiguration, scenarioEffects} from './scenarioTerrain';
import { validateScenarioDefinitions } from './scenarioRuntime';

const clone = <T>(value: T): T => structuredClone(value);
const text = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const refIds = (board: Board): Set<string> => new Set([...board.structures, ...board.elements, ...board.markers].map(item => item.id));

function fail(message: string): never { throw new Error(`Invalid Phase 2 configuration: ${message}`); }

export function validatePhase2Configuration(value: unknown, setup?: Pick<BattleSetup, 'board' | 'teamIds' | 'content'> & Partial<Pick<BattleSetup, 'units'>>): Phase2Configuration {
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
  for (const [index, objective] of (c.objectives ?? []).entries()) if (!text(objective.id) || objectiveIds.has(objective.id) || !text(objective.name) || !text(objective.markerId) || !['capture', 'hold', 'contest', 'pickup', 'carry', 'deliver'].includes(objective.kind) || !finite(objective.points) || objective.points <= 0 || !finite(objective.interactionRange) || objective.interactionRange < 0 || !['interaction', 'activation', 'team-turn', 'round', 'battle-end'].includes(objective.scoreBoundary) || (objective.kind === 'deliver' && !text(objective.deliveryMarkerId)) || (objective.carrierTags !== undefined && (!Array.isArray(objective.carrierTags) || objective.carrierTags.some(tag => !text(tag))))) fail(`objectives[${index}] is invalid`);
    else objectiveIds.add(objective.id);
  if (!c.victory || !['any', 'all'].includes(c.victory.mode) || (c.victory.threshold !== undefined && (!finite(c.victory.threshold) || c.victory.threshold < 0)) || !Number.isInteger(c.victory.noProgressRounds ?? 0) || (c.victory.noProgressRounds !== null && (c.victory.noProgressRounds! < 0))) fail('victory policy is invalid');
  if (setup) {
    const ids = refIds(setup.board);
    for (const link of c.terrainLinks) if (!ids.has(link.sourceId) || !ids.has(link.targetId)) fail(`terrain link ${link.id} references a missing board entity`);
    for (const hazard of c.hazards) if (!ids.has(hazard.markerId)) fail(`hazard ${hazard.id} references a missing marker`);
    for (const objective of c.objectives) {
      if (!setup.board.markers.some(marker => marker.id === objective.markerId) || (objective.deliveryMarkerId !== undefined && !setup.board.markers.some(marker => marker.id === objective.deliveryMarkerId))) fail(`objective ${objective.id} references a missing board marker`);
      if (objective.eligibleTeamIds !== undefined && (!Array.isArray(objective.eligibleTeamIds) || objective.eligibleTeamIds.some(teamId => !setup.teamIds.includes(teamId)))) fail(`objective ${objective.id} references an invalid eligible team`);
    }
    for (const scenario of c.scenarios) {
      if (scenario.boardId !== (setup as BattleSetup).id) fail(`scenario ${scenario.id} references board ${scenario.boardId}, expected ${(setup as BattleSetup).id}`);
      if (scenario.systemId !== c.systemId || scenario.systemVersion !== c.systemVersion) fail(`scenario ${scenario.id} is not frozen to the package system version`);
      for (const rule of scenario.deployment) if (!setup.teamIds.includes(rule.teamId)) fail(`deployment rule references team ${rule.teamId}`);
    }
  }
  validateScenarioDefinitions(c, setup);
  validateTerrainConfiguration(c, setup);
  validateObjectiveConfiguration(c);
  return c;
}

export function defaultPhase2Configuration(setup: BattleSetup, systemId = 'starter-system', systemVersion = 1, roundLimit = 0): Phase2Configuration {
  const terminal = setup.board.markers.find(marker => marker.type === 'terminal');
  const door = setup.board.elements.find(element => element.type === 'doorway');
  const objective = setup.board.markers.find(marker => marker.type === 'objective');
  const scenario: ScenarioDefinition = { id: 'standard-scenario', version: 1, name: 'Standard manual scenario', boardId: setup.id, systemId, systemVersion, deployment: setup.teamIds.map((teamId, order) => ({zoneId: 'board:ground', teamId, order, minUnits: 0, maxUnits: 500, allowReserves: true})), startingResources: {}, startingStatuses: [], reserves: [], roundLimit, resettable: true };
  return validatePhase2Configuration({schema: PHASE2_SCHEMA, version: 1, id: crypto.randomUUID(), revision: 1, name: 'Phase 2 scenario package', systemId, systemVersion, terrainLinks: terminal && door ? [{id: 'terminal-door-link', name: 'Terminal unlocks door', sourceId: terminal.id, trigger: 'hack', targetId: door.id, requiresSuccess: true, uses: null, cost: 0, effects: [{type: 'state', targetId: door.id, patch: {locked: false, open: true}}]}] : [], hazards: [], environment: [], scenarios: [scenario], activeScenarioId: scenario.id, objectives: objective ? [{id: objective.id, name: objective.name, markerId: objective.id, kind: 'capture', points: 1, interactionRange: 2, scoreBoundary: 'interaction', contestedBlocksScore: true}] : [], victory: {mode: 'any', threshold: 1, elimination: true, survival: true, extraction: false, drawOnSimultaneous: true, noProgressRounds: null} }, setup);
}

function phaseEvent(state: Phase2RuntimeState, runtime: BattleRuntime, type: Phase2Event['type'], summary: string, details: string[]): void { state.events.push({seq: state.events.length, round: runtime.round, type, summary, details}); }

export function createPhase2Runtime(runtime: BattleRuntime, configurationInput: Phase2Configuration): Phase2RuntimeState {
  const configuration = validatePhase2Configuration(configurationInput, runtime.setup);
  const scenario = configuration.scenarios.find(item => item.id === configuration.activeScenarioId)!;
  const terrain: Record<string, TerrainRuntimeState> = {};
  for (const [id, state] of Object.entries(runtime.setup.spatial?.states ?? {})) terrain[id] = clone(state);
  for (const link of configuration.terrainLinks) for (const effect of link.effects) if (!terrain[effect.targetId]) terrain[effect.targetId] = {};
  const objectives = Object.fromEntries(configuration.objectives.map(objective => [objective.id, {ownerId: null, carrierId: null, contested: false, heldBy: null, delivered: false} satisfies ObjectiveRuntimeState]));
  const reserves: Phase2RuntimeState['reserves'] = Object.fromEntries(runtime.setup.units.map(unit => [unit.id, {reserve: false, undeployed: !unit.position, arrived: !!unit.position}]));
  for (const reserve of scenario.reserves) for (const unitId of reserve.unitIds) if (reserves[unitId]) reserves[unitId] = {reserve: true, undeployed: true, arrived: false, available: reserve.arrivalBoundary === 'manual'};
  const state: Phase2RuntimeState = {schema: 'nexus.phase2_runtime', version: 1, configuration, scenarioId: scenario.id, initialSetup: clone(runtime.setup), terrain, hazardEnabled: Object.fromEntries(configuration.hazards.map(hazard => [hazard.id, true])), environment: Object.fromEntries(configuration.environment.map(item => [item.id, {enabled: false, remaining: item.duration, started: false}])), objectives, reserves, score: Object.fromEntries(runtime.teamOrder.map(team => [team, 0])), scoringHistory: [], events: [], boundaryKeys: [], lastProgressRound: runtime.round};
  phaseEvent(state, runtime, 'scenario', `Scenario ${scenario.name} started.`, [`Board snapshot ${runtime.setup.board.name}; system ${configuration.systemId} r${configuration.systemVersion}.`, `Reset is ${scenario.resettable ? 'available' : 'disabled'}.`]);
  return state;
}

export function validatePhase2Runtime(runtime: BattleRuntime): void {
  const state = runtime.phase2;
  if (!state) return;
  if (state.schema !== 'nexus.phase2_runtime' || state.version !== 1) throw Error('Invalid Phase 2 runtime schema.');
  validatePhase2Configuration(state.configuration, runtime.setup);
  if (!state.configuration.scenarios.some(scenario => scenario.id === state.scenarioId)) throw Error('Phase 2 runtime references a missing scenario.');
  const reserveIds = new Set(state.configuration.scenarios.find(scenario => scenario.id === state.scenarioId)!.reserves.flatMap(rule => rule.unitIds));
  if (state.scenarioId !== state.configuration.activeScenarioId) throw Error('Phase 2 active scenario does not match its runtime.');
  for (const unit of runtime.setup.units) {
    const live = state.reserves?.[unit.id];
    if (!live || [live.reserve, live.undeployed, live.arrived].some(value => typeof value !== 'boolean') || (live.available !== undefined && typeof live.available !== 'boolean')) throw Error(`Invalid reserve state for ${unit.id}.`);
    if (live.reserve !== reserveIds.has(unit.id)) throw Error(`Reserve membership does not match ${unit.id}.`);
    if (live.reserve && (live.undeployed && (live.arrived || unit.position !== null || runtime.eliminated.includes(unit.id)) || !live.undeployed && !live.arrived && !runtime.eliminated.includes(unit.id) || live.arrived && !runtime.eliminated.includes(unit.id) && !unit.position)) throw Error(`Reserve arrival state does not match ${unit.id}.`);
    if (live.available && (!live.undeployed || !live.reserve)) throw Error(`Reserve availability does not match ${unit.id}.`);
  }
  if (!Array.isArray(state.boundaryKeys) || state.boundaryKeys.some(key => !text(key)) || new Set(state.boundaryKeys).size !== state.boundaryKeys.length) throw Error('Invalid scenario boundary ledger.');
  if (state.resetSnapshot) {
    const snapshot = state.resetSnapshot;
    const original = validateBattleSetup(snapshot.setup);
    if (!snapshot.rules || !Number.isInteger(snapshot.seed) || snapshot.seed < 0 || snapshot.seed > 2147483647 || original.id !== runtime.setup.id) throw Error('Invalid scenario reset snapshot.');
  }
  for(const effect of state.configuration.environment){const live=state.environment[effect.id];if(!live||typeof live.enabled!=='boolean'||live.remaining!==null&&(!Number.isInteger(live.remaining)||live.remaining<0)||live.started!==undefined&&typeof live.started!=='boolean')throw Error('Invalid live environment state.');}
  for(const hazard of state.configuration.hazards){if(typeof state.hazardEnabled[hazard.id]!=='boolean')throw Error('Invalid live hazard state.');if(hazard.statusId&&!runtime.milestone?.configuration.system.statuses.some(status=>status.id===hazard.statusId))throw Error(`Hazard status ${hazard.statusId} is missing.`);}
  if(state.linkUses&&Object.entries(state.linkUses).some(([id,count])=>!state.configuration.terrainLinks.some(link=>link.id===id)||!Number.isInteger(count)||count<0))throw Error('Invalid terrain link use ledger.');
  if(state.terrainExecutionVersion!==undefined&&state.terrainExecutionVersion!==1)throw Error('Unknown terrain execution version.');
  if(state.terrainExecutionVersion===1&&JSON.stringify(runtime.setup.spatial?.scenario)!==JSON.stringify(scenarioEffects(runtime)))throw Error('Scenario spatial effects do not match their runtime definitions.');
  validateObjectiveRuntime(runtime);
  for (const objective of state.configuration.objectives) {
    const live = state.objectives[objective.id];
    if (!live) throw Error(`Phase 2 objective state is missing ${objective.id}.`);
    if (typeof live.delivered !== 'boolean' || typeof live.contested !== 'boolean' || (live.carrierId !== null && !runtime.setup.units.some(unit => unit.id === live.carrierId)) || [live.ownerId, live.heldBy].some(teamId => teamId !== null && !runtime.setup.teamIds.includes(teamId))) throw Error(`Invalid state for objective ${objective.id}.`);
    const position = live.droppedPosition;
    if (position !== undefined && (!position || !finite(position.x) || !finite(position.y) || !finite(position.z) || position.x < 0 || position.x > runtime.setup.board.width || position.y < 0 || position.y > runtime.setup.board.depth || position.z < 0 || live.carrierId !== null || live.delivered)) throw Error(`Invalid dropped position for objective ${objective.id}.`);
  }
  if (state.events.some((event, index) => event.seq !== index)) throw Error('Phase 2 event sequence is invalid.');
}

export { scenarioReadiness } from './scenarioRuntime';

export { updateObjectiveState } from './objectiveInteractions';

export {phase2Victory} from './objectiveLifecycle';

export interface Phase2Bundle { schema: typeof PHASE2_BUNDLE_SCHEMA; version: typeof PHASE2_BUNDLE_VERSION; exportedAt: string; package: Phase2Configuration; scenario: ScenarioDefinition; setup: BattleSetup; runtime?: BattleRuntime; system?: MilestoneConfiguration; rules?: BattleRules; manifest: {boardId: string; systemId: string; systemVersion: number; scenarioId: string; files: string[]}; }
export function createPhase2Bundle(setup: BattleSetup, configuration: Phase2Configuration, runtime?: BattleRuntime, system?: MilestoneConfiguration, rules?: BattleRules): Phase2Bundle {
 const packageValue=validatePhase2Configuration(configuration,setup),scenario=packageValue.scenarios.find(item=>item.id===packageValue.activeScenarioId)!;
 const frozenSystem=runtime?.milestone?.configuration??system;
 const frozenRules=clone(runtime?.rules??rules??{...defaultBattleRules(setup),phase2:packageValue,milestone:frozenSystem});
 return {schema:PHASE2_BUNDLE_SCHEMA,version:PHASE2_BUNDLE_VERSION,exportedAt:new Date().toISOString(),package:packageValue,scenario,setup:clone(setup),rules:frozenRules,...(frozenSystem?{system:clone(frozenSystem)}:{}),...(runtime?{runtime:clone(runtime)}:{}),manifest:{boardId:setup.id,systemId:packageValue.systemId,systemVersion:packageValue.systemVersion,scenarioId:scenario.id,files:['board','content','phase2-package','scenario','rules',...(frozenSystem?['system']:[]),...(runtime?['battle-runtime']:[]) ]}};
}
export function serializePhase2Bundle(bundle: Phase2Bundle): string { const checked = parsePhase2Bundle(JSON.stringify(bundle)); return JSON.stringify(checked, null, 2); }
export function parsePhase2Bundle(raw: string): Phase2Bundle {
 let value:unknown;try{value=JSON.parse(raw);}catch{throw Error('Phase 2 bundle is not valid JSON.');}
 if(removedReferencePointer(value))throw Error(REMOVED_REFERENCE_BATTLE_MESSAGE);
 const bundle=value as Phase2Bundle;if(!bundle||bundle.schema!==PHASE2_BUNDLE_SCHEMA||bundle.version!==PHASE2_BUNDLE_VERSION||!bundle.setup||!bundle.package||!bundle.scenario)throw Error('Expected a version 1 Phase 2 bundle.');
 const setup=validateBattleSetup(bundle.setup),packageValue=validatePhase2Configuration(bundle.package,setup),scenario=packageValue.scenarios.find(s=>s.id===packageValue.activeScenarioId)!;
 const expectedFiles=['board','content','phase2-package','scenario',...(bundle.rules?['rules']:[]),...(bundle.system?['system']:[]),...(bundle.runtime?['battle-runtime']:[])];
 if(bundle.manifest?.boardId!==setup.id||bundle.manifest.systemId!==packageValue.systemId||bundle.manifest.systemVersion!==packageValue.systemVersion||bundle.manifest.scenarioId!==scenario.id||JSON.stringify(bundle.manifest.files)!==JSON.stringify(expectedFiles)||JSON.stringify(bundle.scenario)!==JSON.stringify(scenario))throw Error('Phase 2 bundle manifest or scenario does not match its content.');
 const runtime=bundle.runtime?validateBattleRuntime(bundle.runtime):undefined;
 const system=bundle.system?validateMilestoneConfiguration(bundle.system):runtime?.milestone?.configuration;
 if(bundle.rules){if(JSON.stringify(bundle.rules.phase2)!==JSON.stringify(packageValue)||JSON.stringify(bundle.rules.milestone)!==JSON.stringify(system))throw Error('Portable rules do not match their frozen system or scenario.');if(runtime&&JSON.stringify(bundle.rules)!==JSON.stringify(runtime.rules))throw Error('Portable rules do not match the runtime.');if(!runtime)startBattle(setup,bundle.rules,42);}
 if(system&&(system.system.id!==packageValue.systemId||system.system.revision!==packageValue.systemVersion))throw Error('Portable system version does not match its scenario.');
 if(bundle.system&&runtime?.milestone&&JSON.stringify(system)!==JSON.stringify(runtime.milestone.configuration))throw Error('Portable system does not match its runtime snapshot.');
 if(!system&&packageValue.objectives.some(o=>o.interactionCheckId))throw Error('Objective checks require a frozen system in the portable bundle.');
 if(runtime&&(runtime.setup.id!==setup.id||JSON.stringify(runtime.setup.board)!==JSON.stringify(setup.board)||JSON.stringify(runtime.setup.content)!==JSON.stringify(setup.content)||JSON.stringify(runtime.phase2?.configuration)!==JSON.stringify(packageValue)))throw Error('Portable runtime does not match its board, content or scenario package.');
 return {...clone(bundle),setup,package:packageValue,scenario,...(runtime?{runtime}:{})};
}

export const REFERENCE_SYSTEMS = {
  'summed-roll-over': {id: 'reference-summed-roll-over', name: 'Summed roll-over', checkMode: 'sum', target: 7, turnMode: 'team', resourceRule: 'team command pool', scenario: 'capture-and-hold'},
  'success-pool': {id: 'reference-success-pool', name: 'Success pool', checkMode: 'count_successes', target: 2, turnMode: 'alternating-unit', resourceRule: 'activation tokens', scenario: 'pickup-and-deliver'},
} as const;
export type ReferenceSystemKind=keyof typeof REFERENCE_SYSTEMS;
export const REMOVED_REFERENCE_BATTLE_MESSAGE='The Opposed roll-under reference battle was removed. Load Summed roll-over or Success pool. A full saved or portable battle from that demo still opens.';
const REMOVED_REFERENCE_TOKENS=new Set(['opposed-roll-under','reference-opposed-roll-under','Opposed roll-under']);
/** A catalog pointer to the removed demo, rather than a frozen battle snapshot. */
export function removedReferencePointer(value:unknown):boolean{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const record=value as Record<string,unknown>;
 const tokens=[record.kind,record.referenceKind,record.reference,record.id,record.name];
 if(!tokens.some(item=>typeof item==='string'&&REMOVED_REFERENCE_TOKENS.has(item)))return false;
 if(record.schema==='nexus.battle'&&record.rules&&record.setup)return false;
 if(record.schema==='nexus.phase2_bundle'&&record.setup&&record.package)return false;
 return true;
}
export function referenceSystemContract(kind:ReferenceSystemKind){return {...REFERENCE_SYSTEMS[kind],supported:['manual dice','pending save/resume','linked terrain','reserves','objectives','event log','portable bundle'] as const,phase3Excluded:['automated players','headless batch simulation','replay analysis'] as const};}

export const PHASE2_SUPPORTED_OPERATIONS = [
  ['linked terrain', 'terminal hack, door state, ownership, durability and bounded propagation'],
  ['environment', 'hazard zones and time modifiers with explicit priority/stacking'],
  ['scenario setup', 'named snapshots, deployment rules, reserves and reset'],
  ['objectives', 'capture, hold, contest, pickup, carry, drop and deliver'],
  ['victory', 'threshold, elimination, survival, extraction, ties and no-progress boundary'],
  ['manual continuity', 'pending actions, deterministic dice, save/resume and event logs'],
] as const;

export function actionForPhase2Interaction(actorId: string, targetId: string, operation: 'hack'|'interact'|'repair'|'damage'): BattleAction { if(operation==='repair')throw Error('Repair requires an authored repair action or positive durability link; it cannot be mapped to demolition.'); return operation === 'hack' ? {type: 'hack', actorId, terrainId: targetId} : operation === 'interact' ? {type: 'interact', actorId, terrainId: targetId, operation: 'use'} : {type: 'demolish', actorId, terrainId: targetId}; }
