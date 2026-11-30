import {validateSpatialConfig,defaultSpatialConfig,buildSpatialGeometry,roadElevationAt,type SpatialConfig} from './spatialGeometry';
import {positionErrors} from './movement';
import { type Board, type Structure } from '../domain/model';
import { parseBoard } from '../domain/persistence';
import {
  instantiateTeam,
  rosterSummary,
  validateContentDocument,
  type ContentDocument,
  type GameLibrary,
  type UnitInstance,
} from './content';
import { footprintBounds, footprintCoveredByRects, footprintDistance, footprintOverlaps, footprintOverlapsStructure, structureRects, type FootprintSpec } from './footprint';
import { guidedDeploymentIssue, validateSettlementsDeployment, type SettlementsDeployment } from './settlementsDeployment';
import { resolveProfileStats } from './statReferences';

export const BATTLE_SETUP_SCHEMA = 'nexus.battle_setup' as const;
export const BATTLE_SETUP_VERSION = 1 as const;
export const MAX_BATTLE_SETUP_BYTES = 5_000_000 as const;
export const MAX_DEPLOYMENT_UNITS = 500 as const;
const EPSILON = 0.00001;
type ShapeFields = { baseShape?: 'circle' | 'rectangle'; baseDepth?: number; facing?: number; squadId?: string; factionId?: string };
const shapeFields = (value: object): ShapeFields => value as ShapeFields;

function unitSpec(unit: Pick<DeployedUnit, 'baseDiameter' | 'baseShape' | 'baseDepth' | 'facing'>): FootprintSpec {
  return { shape: unit.baseShape, width: unit.baseDiameter, depth: unit.baseDepth, facing: unit.facing ?? 0 };
}

function validFacing(value: unknown): value is number {
  return finite(value) && value >= 0 && value < 360;
}

function profileShape(profile: ContentDocument['profiles'][number]): ShapeFields {
  return shapeFields(profile);
}

export interface UnitPosition { x: number; y: number; z: number }

/** A live copy of a content profile, with a nullable board position. */
export type DeployedUnit = UnitInstance & { position: UnitPosition | null };

export interface DeploymentRules {
  id: string;
  revision: number;
  sourceHash: string;
  seed?: number;
  fixture?: string;
  deployment?: SettlementsDeployment;
}

/** The immutable inputs and mutable unit instances for a deployment session. */
export interface BattleSetup {
  schema: typeof BATTLE_SETUP_SCHEMA;
  version: typeof BATTLE_SETUP_VERSION;
  id: string;
  board: Board;
  content: ContentDocument;
  teamIds: string[];
  units: DeployedUnit[];
  spatial?: SpatialConfig;
  rulesPack?: DeploymentRules;
}

export interface PlacementPreview {
  position: UnitPosition | null;
  error: string | null;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function text(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function fail(path: string, message: string): never {
  throw new Error(`Invalid battle setup: ${path}: ${message}`);
}

function validColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
}

function sameSnapshotField(actual: unknown, expected: unknown): boolean {
  if (expected === undefined) return actual === undefined;
  const normalize = (value: unknown): unknown => Array.isArray(value) ? value.map(normalize) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, entry]) => [key, normalize(entry)])) : value;
  return JSON.stringify(normalize(actual)) === JSON.stringify(normalize(expected));
}

function validatePosition(value: unknown, path: string): UnitPosition | null {
  if (value === null) return null;
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(path, 'expected null or a position object');
  const candidate = value as Record<string, unknown>;
  if (!finite(candidate.x) || !finite(candidate.y) || !finite(candidate.z)) fail(path, 'position coordinates must be finite numbers');
  return { x: candidate.x, y: candidate.y, z: candidate.z };
}

function expectedUnits(content: ContentDocument, teamIds: string[]): DeployedUnit[] {
  return teamIds.flatMap(teamId => instantiateTeam(content, teamId).map(unit => ({ ...unit, position: null })));
}

function deploymentQuantity(content: ContentDocument, teamIds: string[]): number {
  return teamIds.reduce((total, teamId) => total + (content.teams.find(team => team.id === teamId)?.units.reduce((count, member) => count + member.quantity, 0) ?? 0), 0);
}

function validateRosterSummaries(content: ContentDocument, teamIds: string[]): void {
  for (const teamId of teamIds) {
    const team = content.teams.find(candidate => candidate.id === teamId);
    if (!team) continue;
    const errors = rosterSummary(content, team).errors;
    if (errors.length > 0) throw new Error(`${team.name}: ${errors.join(' ')}`);
  }
}

/** The battle's content copy carries each missing stat at its minimum. The library document is a different object and stays sparse. */
function withResolvedProfiles(content: ContentDocument): ContentDocument {
  return {
    ...content,
    profiles: content.profiles.map(profile => ({
      ...profile,
      stats: resolveProfileStats(profile.stats, content.stats),
    })),
  };
}

function snapshotStatsMatch(snapshotStats: Record<string, unknown>, profileStats: Record<string, number>, definitions: Map<string, { min: number }>): boolean {
  for (const statId of Object.keys(snapshotStats)) {
    if (!Object.prototype.hasOwnProperty.call(profileStats, statId) || snapshotStats[statId] !== profileStats[statId]) return false;
  }
  for (const statId of Object.keys(profileStats)) {
    if (Object.prototype.hasOwnProperty.call(snapshotStats, statId)) continue;
    const definition = definitions.get(statId);
    if (!definition || profileStats[statId] !== definition.min) return false;
  }
  return true;
}

function validateUnit(value: unknown, index: number, content: ContentDocument, teams: Set<string>, profiles: Map<string, ContentDocument['profiles'][number]>): DeployedUnit {
  const path = `$.units[${index}]`;
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(path, 'expected an object');
  const source = value as Record<string, unknown>;
  for (const key of ['id', 'teamId', 'profileId']) if (!text(source[key])) fail(`${path}.${key}`, 'expected a non-empty string');
  if (!teams.has(source.teamId as string)) fail(`${path}.teamId`, `references unselected team "${source.teamId as string}"`);
  const profile = profiles.get(source.profileId as string);
  if (!profile) fail(`${path}.profileId`, `references missing profile "${source.profileId as string}"`);
  if (!source.profileSnapshot || typeof source.profileSnapshot !== 'object' || Array.isArray(source.profileSnapshot)) fail(`${path}.profileSnapshot`, 'expected a profile snapshot');
  const snapshot = source.profileSnapshot as Record<string, unknown>;
  if (!text(snapshot.id) || !text(snapshot.name) || snapshot.id !== profile.id || snapshot.name !== profile.name) fail(`${path}.profileSnapshot`, 'does not match its content profile');
  if (!validColor(snapshot.color) || !finite(snapshot.baseDiameter) || snapshot.baseDiameter <= 0 || !finite(snapshot.silhouette) || snapshot.silhouette <= 0) fail(`${path}.profileSnapshot`, 'has invalid appearance data');
  const statDefinitions = new Map(content.stats.map(stat => [stat.id, stat]));
  const snapshotStats = snapshot.stats as Record<string, unknown>;
  if (!snapshotStats || typeof snapshotStats !== 'object' || Array.isArray(snapshotStats) || !snapshotStatsMatch(snapshotStats, profile.stats, statDefinitions) || snapshot.baseDiameter !== profile.baseDiameter || snapshot.silhouette !== profile.silhouette || snapshot.color !== profile.color) fail(`${path}.profileSnapshot`, 'does not match its content profile');
  for (const field of ['factionId', 'baseShape', 'baseDepth', 'facing', 'tags', 'slots', 'loadout', 'baseCost'] as const) {
    if (!sameSnapshotField(snapshot[field], profile[field])) fail(`${path}.profileSnapshot.${field}`, 'does not match its content profile');
  }
  if (!source.stats || typeof source.stats !== 'object' || Array.isArray(source.stats)) fail(`${path}.stats`, 'expected an object');
  const stats: Record<string, number> = {};
  for (const [statId, valueForStat] of Object.entries(source.stats)) {
    const definition = statDefinitions.get(statId);
    if (!definition) fail(`${path}.stats.${statId}`, 'references a missing stat');
    if (!finite(valueForStat) || valueForStat < definition.min || valueForStat > definition.max) fail(`${path}.stats.${statId}`, 'is outside the stat range');
    stats[statId] = valueForStat;
  }
  for (const [statId, profileValue] of Object.entries(profile.stats)) {
    if (Object.hasOwn(stats, statId)) continue;
    const definition = statDefinitions.get(statId);
    if (!definition || profileValue !== definition.min) fail(`${path}.stats`, 'must contain every profile stat');
    stats[statId] = profileValue;
  }
  if (Object.keys(stats).length !== Object.keys(profile.stats).length || Object.keys(profile.stats).some(statId => !Object.hasOwn(stats, statId))) fail(`${path}.stats`, 'must contain every profile stat');
  const sourceShape = source.baseShape;
  const sourceDepth = source.baseDepth;
  const sourceFacing = source.facing;
  const expectedShape = profileShape(profile);
  if (expectedShape.baseShape === 'rectangle' && (!finite(expectedShape.baseDepth) || expectedShape.baseDepth <= 0)) fail(`${path}.profileSnapshot.baseDepth`, 'rectangle profiles require a positive base depth');
  if (expectedShape.baseShape !== 'rectangle' && expectedShape.baseDepth !== undefined) fail(`${path}.profileSnapshot.baseDepth`, 'base depth is only valid for rectangle profiles');
  if (sourceShape !== undefined && sourceShape !== 'circle' && sourceShape !== 'rectangle') fail(`${path}.baseShape`, 'expected circle or rectangle');
  if (sourceShape !== expectedShape.baseShape) fail(`${path}.baseShape`, 'does not match its profile');
  if (sourceDepth !== expectedShape.baseDepth) fail(`${path}.baseDepth`, 'does not match its profile');
  if (sourceShape === 'rectangle' && (!finite(sourceDepth) || sourceDepth <= 0)) fail(`${path}.baseDepth`, 'rectangle depth must be greater than zero');
  if (sourceFacing !== undefined && !validFacing(sourceFacing)) fail(`${path}.facing`, 'must be a finite degree from 0 inclusive to 360 exclusive');
  const baseDiameter = source.baseDiameter;
  const silhouette = source.silhouette;
  const color = source.color;
  if (!finite(baseDiameter) || baseDiameter !== profile.baseDiameter || !finite(silhouette) || silhouette !== profile.silhouette || !validColor(color) || color !== profile.color) fail(path, 'live appearance does not match its profile');
  const team = content.teams.find(candidate => candidate.id === source.teamId);
  const sourceSquadId = source.squadId;
  const squadIds = new Set((team?.squads ?? []).map(squad => squad.id));
  if (sourceSquadId !== undefined && (!text(sourceSquadId) || !squadIds.has(sourceSquadId as string))) fail(`${path}.squadId`, 'references a missing squad on its team');
  const result = {
    id: source.id as string,
    teamId: source.teamId as string,
    profileId: source.profileId as string,
    profileSnapshot: clone(profile),
    stats,
    baseDiameter,
    silhouette,
    color,
    position: validatePosition(source.position, `${path}.position`),
    ...(sourceShape === undefined ? {} : { baseShape: sourceShape as 'circle' | 'rectangle' }),
    ...(sourceDepth === undefined ? {} : { baseDepth: sourceDepth as number }),
    ...(sourceFacing === undefined ? {} : { facing: sourceFacing as number }),
    ...(sourceSquadId === undefined ? {} : { squadId: sourceSquadId as string }),
  } satisfies DeployedUnit;
  return result;
}

/** Validate and clone an unknown setup, including its exact board and content snapshots. */
export function validateBattleSetup(value: unknown): BattleSetup {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('$', 'expected an object');
  const source = value as Record<string, unknown>;
  if (source.schema !== BATTLE_SETUP_SCHEMA) fail('$.schema', `expected "${BATTLE_SETUP_SCHEMA}"`);
  if (source.version !== BATTLE_SETUP_VERSION) fail('$.version', `expected version ${BATTLE_SETUP_VERSION}`);
  if (!text(source.id)) fail('$.id', 'expected a non-empty string');
  const board = parseBoard(JSON.stringify(source.board));
  const content = withResolvedProfiles(validateContentDocument(source.content));
  const rawTeamIds = source.teamIds;
  if (!Array.isArray(rawTeamIds) || rawTeamIds.length === 0) fail('$.teamIds', 'must contain at least one team');
  const teamIds = rawTeamIds.map((teamId, index) => {
    if (!text(teamId)) fail(`$.teamIds[${index}]`, 'expected a non-empty string');
    if (rawTeamIds.slice(0, index).includes(teamId)) fail(`$.teamIds[${index}]`, 'team IDs must be unique');
    if (!content.teams.some(team => team.id === teamId)) fail(`$.teamIds[${index}]`, `references missing team "${teamId}"`);
    return teamId;
  });
  try { validateRosterSummaries(content, teamIds); } catch (error) { fail('$.teamIds', error instanceof Error ? error.message : 'selected roster is invalid'); }
  if (!Array.isArray(source.units)) fail('$.units', 'expected an array');
  if (source.units.length > MAX_DEPLOYMENT_UNITS) fail('$.units', `cannot contain more than ${MAX_DEPLOYMENT_UNITS} deployed units`);
  const teams = new Set(teamIds);
  const profiles = new Map(content.profiles.map(profile => [profile.id, profile]));
  if (deploymentQuantity(content, teamIds) > MAX_DEPLOYMENT_UNITS) fail('$.units', `selected teams cannot contain more than ${MAX_DEPLOYMENT_UNITS} deployed units`);
  const units = source.units.map((unit, index) => validateUnit(unit, index, content, teams, profiles));
  const expected = expectedUnits(content, teamIds);
  if (units.length !== expected.length) fail('$.units', `expected ${expected.length} instances for the selected teams`);
  const expectedById = new Map(expected.map(unit => [unit.id, unit]));
  const seen = new Set<string>();
  for (const unit of units) {
    if (seen.has(unit.id)) fail('$.units', `duplicate unit ID "${unit.id}"`);
    seen.add(unit.id);
    const expectedUnit = expectedById.get(unit.id);
    if (!expectedUnit || expectedUnit.teamId !== unit.teamId || expectedUnit.profileId !== unit.profileId) fail('$.units', `unit ID "${unit.id}" is not produced by its selected team`);
  }
  let rulesPack: DeploymentRules | undefined;
  if (source.rulesPack !== undefined) {
    const ref = source.rulesPack as Partial<DeploymentRules> | null;
    if (!ref || typeof ref.id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,99}$/.test(ref.id) ||
      !finite(ref.revision) || !Number.isSafeInteger(ref.revision) || ref.revision < 1 ||
      typeof ref.sourceHash !== 'string' || !/^[a-f0-9]{64}$/.test(ref.sourceHash) ||
      ref.seed !== undefined && (!Number.isInteger(ref.seed) || ref.seed < 0 || ref.seed > 0xffffffff) ||
      ref.fixture !== undefined && (typeof ref.fixture !== 'string' || !ref.fixture.trim() || ref.fixture.length > 100)) {
      fail('$.rulesPack', 'expected a rules pack identity and valid deployment settings');
    }
    rulesPack = {id:ref.id, revision:ref.revision, sourceHash:ref.sourceHash, seed:ref.seed, fixture:ref.fixture,
      ...(ref.id==='settlements'&&ref.deployment!==undefined?{deployment:ref.deployment}:{})};
  }
  const setup = { schema: BATTLE_SETUP_SCHEMA, version: BATTLE_SETUP_VERSION, id: source.id as string, board, content, teamIds, units,
    ...(source.spatial===undefined?{}:{spatial:validateSpatialConfig(source.spatial,board)}), ...(rulesPack?{rulesPack}:{}) } satisfies BattleSetup;
  if(rulesPack?.deployment!==undefined)rulesPack.deployment=validateSettlementsDeployment(rulesPack.deployment,setup);
  for (const unit of units) {
    if (!unit.position) continue;
    if(setup.spatial){const errors=positionErrors(setup,setup.spatial,unit.id,unit.position);if(errors.length)fail(`$.units[${units.indexOf(unit)}].position`,errors.join(" "));continue;}
    const preview = previewPlacementChecked(setup, unit, unit.position.x, unit.position.y);
    if (preview.error || !preview.position || Math.abs(preview.position.z - unit.position.z) > EPSILON) fail(`$.units[${units.indexOf(unit)}].position`, preview.error ?? 'elevation does not match the supporting platform');
  }
  return setup;
}

/** Create a repeatable deployment state from selected saved teams. */
export function setupFromTeams(board: Board, library: GameLibrary, teamIds: string[]): BattleSetup {
  if (!Array.isArray(teamIds) || teamIds.length === 0) throw new Error('Select at least one team for deployment.');
  const boardSnapshot = parseBoard(JSON.stringify(board));
  const contentSnapshot = validateContentDocument(library);
  const ids = teamIds.map(teamId => {
    if (!text(teamId)) throw new Error('Every selected team must have an ID.');
    if (!contentSnapshot.teams.some(team => team.id === teamId)) throw new Error(`Selected team "${teamId}" is missing from the content library.`);
    return teamId;
  });
  if (new Set(ids).size !== ids.length) throw new Error('Select each team only once.');
  validateRosterSummaries(contentSnapshot, ids);
  if (deploymentQuantity(contentSnapshot, ids) > MAX_DEPLOYMENT_UNITS) throw new Error(`Selected teams cannot contain more than ${MAX_DEPLOYMENT_UNITS} deployed units.`);
  const setup: BattleSetup = {
    schema: BATTLE_SETUP_SCHEMA,
    version: BATTLE_SETUP_VERSION,
    id: crypto.randomUUID(),
    board: boardSnapshot,
    content: contentSnapshot,
    teamIds: [...ids],
    units: expectedUnits(contentSnapshot, ids),
  };
  return validateBattleSetup(setup);
}

function fullySupportedBy(spec: FootprintSpec, centerX: number, centerY: number, platform: Structure): boolean {
  return footprintCoveredByRects(spec, centerX, centerY, structureRects(platform));
}

function platformAt(board: Board, x: number, y: number, spec: FootprintSpec): Structure | null {
  const platforms = board.structures.filter(structure => structure.type === 'platform');
  const supporting = platforms.filter(platform => fullySupportedBy(spec, x, y, platform));
  if (supporting.length === 0) return null;
  return supporting.reduce((highest, platform) => platform.height > highest.height ? platform : highest);
}

function overlapsStructure(x: number, y: number, spec: FootprintSpec, structure: Structure): boolean {
  return footprintOverlapsStructure(spec, x, y, structure);
}

function previewPlacementChecked(checked: BattleSetup, unit: DeployedUnit, x: number, y: number): PlacementPreview {
  if (!finite(x) || !finite(y)) return { position: null, error: 'Place the model at a finite board position.' };
  const spec = unitSpec(unit);
  const config=checked.spatial??defaultSpatialConfig(checked.board);
  const activeBoard={...checked.board,structures:checked.board.structures.filter(s=>!config.states[s.id]?.destroyed && config.states[s.id]?.enabled!==false)};
  const fullySupported=platformAt(activeBoard,x,y,spec);
  const roadHeight=activeBoard.structures.some(s=>s.type==='road') ? roadElevationAt(buildSpatialGeometry(checked.board,config),spec,x,y) : 0;
  const position={x,y,z:Math.max(fullySupported?.height??0,roadHeight)};
  const bounds = footprintBounds(spec);
  if (x + bounds.minX < -EPSILON || y + bounds.minY < -EPSILON || x + bounds.maxX > checked.board.width + EPSILON || y + bounds.maxY > checked.board.depth + EPSILON) return { position, error: 'Keep the entire model base inside the board.' };
  const platforms = activeBoard.structures.filter(structure => structure.type === 'platform');
  const touchingPlatform = platforms.some(platform => overlapsStructure(x, y, spec, platform));
  if (touchingPlatform && !fullySupported && roadHeight===0) return { position, error: 'The model base must fit entirely on a supporting platform.' };
  for (const structure of activeBoard.structures) {
    if (structure.type === 'platform' || structure.type === 'road' || structure.type === 'woods' || structure.type === 'water') continue;
    if (overlapsStructure(x, y, spec, structure)) return { position, error: 'Models cannot be placed on solid structures.' };
  }
  for (const other of checked.units) {
    if (other.id === unit.id || !other.position || Math.abs(other.position.z - position.z) > EPSILON) continue;
    if (footprintOverlaps(unitSpec(unit), x, y, unitSpec(other), other.position.x, other.position.y)) return { position, error: 'Model bases cannot overlap at the same elevation.' };
  }
  const spatialErrors=positionErrors({...checked,units:checked.units.map(candidate=>candidate.id===unit.id?{...candidate,position}:candidate)},checked.spatial??defaultSpatialConfig(checked.board),unit.id,position);
  if(spatialErrors.length) return { position, error: spatialErrors.join(' ') };
  return { position, error: null };
}

/** Return a placement diagnostic and the elevation a ghost token would use. */
export function previewPlacement(setup: BattleSetup, unitId: string, x: number, y: number, facing?: number): PlacementPreview {
  const unit = setup.units.find(candidate => candidate.id === unitId);
  if (!unit) return { position: null, error: `Unit "${unitId}" was not found.` };
  if (facing !== undefined && !validFacing(facing)) return { position: null, error: 'Facing must be a finite degree from 0 inclusive to 360 exclusive.' };
  const oriented=facing===undefined?unit:{...unit,facing};
  const preview=previewPlacementChecked(setup,oriented,x,y);
  return preview.error||!preview.position?preview:{...preview,error:guidedDeploymentIssue(setup,oriented,preview.position)};
}

export function placementError(setup: BattleSetup, unitId: string, x: number, y: number): string | null {
  return previewPlacement(setup, unitId, x, y).error;
}

/** Place one model and return a deeply independent setup clone. */
export function placeUnit(setup: BattleSetup, unitId: string, x: number, y: number): BattleSetup {
  const checked = validateBattleSetup(setup);
  const unit = checked.units.find(candidate => candidate.id === unitId);
  if (!unit) throw new Error(`Unit "${unitId}" was not found.`);
  const preview = previewPlacementChecked(checked, unit, x, y);
  if (preview.error || !preview.position) throw new Error(preview.error ?? 'Unable to place model.');
  const issue=guidedDeploymentIssue(checked,unit,preview.position);
  if(issue)throw Error(issue);
  const next={ ...checked, units: checked.units.map(unit => unit.id === unitId ? { ...unit, position: preview.position } : unit) };
  if(checked.rulesPack?.deployment&&!unit.position)checked.rulesPack.deployment.order.push(unitId);
  const errors=positionErrors(next,next.spatial??defaultSpatialConfig(next.board),unitId,preview.position);
  const placementErrors=errors.filter(error=>/inside|surface/.test(error));
  if(placementErrors.length) throw new Error(placementErrors.join(' '));
  return validateBattleSetup(next);
}

export const place = placeUnit;

/** Remove a model from the board while preserving its live state. */
export function removeUnitPosition(setup: BattleSetup, unitId: string): BattleSetup {
  const checked = validateBattleSetup(setup);
  if (!checked.units.some(unit => unit.id === unitId)) throw new Error(`Unit "${unitId}" was not found.`);
  const guided=checked.rulesPack?.deployment;
  if(guided&&guided.order.includes(unitId)){
    if(guided.order.at(-1)!==unitId)throw Error('Return the most recently placed fighter to reserve first.');
    guided.order.pop();
  }
  return validateBattleSetup({ ...checked, units: checked.units.map(unit => unit.id === unitId ? { ...unit, position: null } : unit) });
}

/** Update live stats only; the saved profile snapshot and content stay unchanged. */
export function updateUnitStats(setup: BattleSetup, unitId: string, changes: Record<string, number>): BattleSetup {
  const checked = validateBattleSetup(setup);
  const unit = checked.units.find(candidate => candidate.id === unitId);
  if (!unit) throw new Error(`Unit "${unitId}" was not found.`);
  return validateBattleSetup({ ...checked, units: checked.units.map(candidate => candidate.id === unitId ? { ...candidate, stats: { ...candidate.stats, ...changes } } : candidate) });
}

/** Update only a live model's orientation, retaining its saved profile snapshot. */
export function updateUnitFacing(setup: BattleSetup, unitId: string, degrees: number): BattleSetup {
  if (!validFacing(degrees)) throw new Error('Facing must be a finite degree from 0 inclusive to 360 exclusive.');
  const checked = validateBattleSetup(setup);
  const unit = checked.units.find(candidate => candidate.id === unitId);
  if (!unit) throw new Error(`Unit "${unitId}" was not found.`);
  const next = { ...checked, units: checked.units.map(candidate => candidate.id === unitId ? { ...candidate, facing: degrees } : candidate) };
  const changed = next.units.find(candidate => candidate.id === unitId)!;
  if (changed.position && !next.spatial) {
    const preview = previewPlacementChecked(next, changed, changed.position.x, changed.position.y);
    if (preview.error || !preview.position) throw new Error(preview.error ?? 'The rotated base cannot be placed here.');
  }
  return validateBattleSetup(next);
}

function unitDistance(a: DeployedUnit, b: DeployedUnit): number {
  if (!a.position || !b.position) return Infinity;
  return Math.hypot(footprintDistance(unitSpec(a), a.position.x, a.position.y, unitSpec(b), b.position.x, b.position.y), a.position.z - b.position.z);
}

/** Return setup issues while allowing an individual model to remain placeable. */
export function deploymentReadiness(setup: BattleSetup, reserveIds: Set<string> = new Set()): string[] {
  const checked = validateBattleSetup(setup);
  if (checked.units.length === 0) return ['No models are selected for deployment.'];
  const issues: string[] = [];
  if (checked.units.some(unit => !unit.position && !reserveIds.has(unit.id))) issues.push('Place every model before starting the battle.');
  const spatial=checked.spatial??defaultSpatialConfig(checked.board);
  for (const unit of checked.units) if (unit.position && !reserveIds.has(unit.id)) for (const error of positionErrors(checked,spatial,unit.id,unit.position)) issues.push(`${unit.profileSnapshot.name}: ${error}`);
  for (const teamId of checked.teamIds) {
    const team = checked.content.teams.find(candidate => candidate.id === teamId);
    if (!team) continue;
    for (const squad of team.squads ?? []) {
      const members = checked.units.filter(unit => unit.teamId === team.id && unit.squadId === squad.id);
      if (members.length === 0) continue;
      if (members.some(member => !member.position && !reserveIds.has(member.id))) {
        issues.push(`${squad.name}: place every squad member before starting the battle.`);
        continue;
      }
      if (squad.coherency === null) continue;
      const coherency = squad.coherency;
      const connected = new Set<string>([members[0].id]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const member of members) {
          if (connected.has(member.id)) continue;
           if (members.some(other => connected.has(other.id) && unitDistance(member, other) <= coherency + EPSILON)) { connected.add(member.id); changed = true; }
        }
      }
      if (connected.size !== members.length) issues.push(`${squad.name}: squad members must stay within ${coherency}″ coherency.`);
    }
  }
  return [...new Set(issues)];
}

export function serializeBattleSetup(setup: BattleSetup): string {
  const raw = JSON.stringify(validateBattleSetup(setup));
  if (raw.length > MAX_BATTLE_SETUP_BYTES) throw new Error('Saved battle setup exceeds the 5 MB limit.');
  return raw;
}

export function parseBattleSetup(raw: string): BattleSetup {
  if (typeof raw !== 'string' || raw.length > MAX_BATTLE_SETUP_BYTES) throw new Error('Saved battle setup exceeds the 5 MB limit.');
  let value: unknown;
  try { value = JSON.parse(raw); } catch { throw new Error('That saved battle setup is not valid JSON.'); }
  return validateBattleSetup(value);
}

export const BATTLE_SETUP_STORAGE_KEY = 'nexus.battle.setup.v1';

export function saveBattleSetup(setup: BattleSetup): void {
  const raw = serializeBattleSetup(setup);
  if (typeof localStorage === 'undefined') throw new Error('Browser storage is unavailable.');
  try { localStorage.setItem(BATTLE_SETUP_STORAGE_KEY, raw); } catch { throw new Error('Unable to save the battle setup. Export a copy to keep it.'); }
}

export function loadBattleSetup(): BattleSetup | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(BATTLE_SETUP_STORAGE_KEY);
    return raw ? parseBattleSetup(raw) : null;
  } catch { return null; }
}
