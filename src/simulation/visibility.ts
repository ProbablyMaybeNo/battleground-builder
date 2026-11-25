import { buildSpatialGeometry, type SpatialConfig, type SpatialSurface, type SpatialVolume, type SpatialWall } from './spatialGeometry';
import type { BattleSetup, DeployedUnit, UnitPosition } from './deployment';
import { footprintDistance, type FootprintSpec } from './footprint';

export type VisibilityOptions = {
  range: number;
  origin: 'center' | 'base';
  target: 'center' | 'silhouette';
  heavyCoverIds?: readonly string[];
};

export interface VisibilityRay {
  from: UnitPosition;
  to: UnitPosition;
  clear: boolean;
}

export interface VisibilityResult {
  visible: boolean;
  inRange: boolean;
  distance: number;
  cover: number;
  blockedBy: string[];
  explanation: string[];
  rays: VisibilityRay[];
}

const EPSILON = 0.000001;
const DEFAULT_SAMPLES = 8;

type Point2 = { x: number; y: number };
type Point3 = UnitPosition;
type Hit = { t: number; u: number };

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function assertOptions(options: VisibilityOptions): void {
  if (!options || !finite(options.range) || options.range < 0) throw new Error('Visibility range must be a finite number greater than or equal to zero.');
  if (options.origin !== 'center' && options.origin !== 'base') throw new Error('Visibility origin must be center or base.');
  if (options.target !== 'center' && options.target !== 'silhouette') throw new Error('Visibility target must be center or silhouette.');
}

function distance(a: Point3, b: Point3, policy: SpatialConfig['distance']): number {
  const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y), dz = Math.abs(a.z - b.z);
  if (policy === 'manhattan') return dx + dy + dz;
  if (policy === 'chebyshev') return Math.max(dx, dy, dz);
  return Math.hypot(dx, dy, dz);
}

function cross(a: Point2, b: Point2): number { return a.x * b.y - a.y * b.x; }
function subtract(a: Point2, b: Point2): Point2 { return { x: a.x - b.x, y: a.y - b.y }; }

function segmentIntersection(a: Point2, b: Point2, c: Point2, d: Point2): Hit | null {
  const r = subtract(b, a), s = subtract(d, c), denominator = cross(r, s), delta = subtract(c, a);
  if (Math.abs(denominator) < EPSILON) return null;
  const t = cross(delta, s) / denominator, u = cross(delta, r) / denominator;
  if (t <= EPSILON || t >= 1 - EPSILON || u <= EPSILON || u >= 1 - EPSILON) return null;
  return { t, u };
}

function unitHeight(unit: DeployedUnit): number { return unit.silhouette; }
function unitDepth(unit: DeployedUnit): number { return unit.baseShape === 'rectangle' ? (unit.baseDepth ?? unit.baseDiameter) : unit.baseDiameter; }
function footprint(unit: DeployedUnit): FootprintSpec { return { shape: unit.baseShape, width: unit.baseDiameter, depth: unitDepth(unit), facing: unit.facing ?? 0 }; }

function assertUnitGeometry(unit: DeployedUnit): void {
  const position = unit.position;
  if (!position || !finite(position.x) || !finite(position.y) || !finite(position.z)) throw new Error(`Visibility unit ${unit.id} must have a finite positioned location.`);
  if (!finite(unit.baseDiameter) || unit.baseDiameter <= 0 || !finite(unitDepth(unit)) || unitDepth(unit) <= 0 || !finite(unitHeight(unit)) || unitHeight(unit) <= 0) throw new Error(`Visibility unit ${unit.id} has invalid base or silhouette dimensions.`);
}

function unitPoint(unit: DeployedUnit, heightFraction: number): Point3 {
  const position = unit.position!;
  return { x: position.x, y: position.y, z: position.z + unitHeight(unit) * heightFraction };
}

function silhouettePoints(unit: DeployedUnit): Point3[] {
  const width = unit.baseDiameter / 2, depth = unitDepth(unit) / 2, center = unitPoint(unit, 0.5);
  const points: Point2[] = [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: -width, y: 0 }, { x: 0, y: depth }, { x: 0, y: -depth }];
  if (unit.baseShape === 'rectangle') {
    points.push({ x: width, y: depth }, { x: width, y: -depth }, { x: -width, y: depth }, { x: -width, y: -depth });
  } else {
    for (let index = 0; index < DEFAULT_SAMPLES; index += 1) {
      const angle = index * Math.PI / 4;
      points.push({ x: Math.cos(angle) * width, y: Math.sin(angle) * width });
    }
  }
  const heights = [0.08, 0.5, 0.92];
  const angle = (unit.facing ?? 0) * Math.PI / 180, sine = Math.sin(angle), cosine = Math.cos(angle);
  return points.flatMap(point => heights.map(height => ({ x: center.x + point.x * cosine - point.y * sine, y: center.y + point.x * sine + point.y * cosine, z: unit.position!.z + unitHeight(unit) * height })));
}

function wallLabel(setup: BattleSetup, wall: SpatialWall): string {
  const parent = setup.board.structures.find(structure => structure.id === wall.ownerId);
  if (parent) {
    if (wall.id === parent.id || wall.id.startsWith(`${parent.id}:exterior:`)) {
      const match = wall.id.match(/:exterior:(\d+):/);
      return `${parent.name} exterior wall${match ? ` (floor ${match[1]})` : ''}`;
    }
    return `${parent.name} interior wall`;
  }
  const element = setup.board.elements.find(candidate => candidate.id === wall.id);
  return element?.name ?? wall.id;
}

function openingAllowsSight(setup: BattleSetup, config: SpatialConfig, openingId: string): boolean {
  const element = setup.board.elements.find(candidate => candidate.id === openingId);
  if (!element) return false;
  if (element.type === 'window') return true;
  if (element.type !== 'doorway' && element.type !== 'access') return false;
  const state = config.states[element.id];
  return state?.destroyed === true || (state?.open === true && state.locked !== true);
}

function wallBlocks(setup: BattleSetup, config: SpatialConfig, wall: SpatialWall, from: Point3, to: Point3): boolean {
  if (Math.max(from.z, to.z) < wall.bottom + EPSILON || Math.min(from.z, to.z) > wall.top - EPSILON) return false;
  const hit = segmentIntersection(from, to, wall.a, wall.b);
  if (!hit) return false;
  const height = from.z + (to.z - from.z) * hit.t;
  if (height < wall.bottom - EPSILON || height > wall.top + EPSILON) return false;
  return !wall.openings.some(opening => {
    const openingHit = segmentIntersection(from, to, opening.a, opening.b);
    if (!openingHit || Math.abs(openingHit.t - hit.t) > 0.0001) return false;
    const openingHeight = from.z + (to.z - from.z) * openingHit.t;
    return openingHeight >= opening.bottom - EPSILON && openingHeight <= opening.top + EPSILON && openingAllowsSight(setup, config, opening.id);
  });
}

function rectContains(rect: { x: number; y: number; w: number; d: number }, point: Point2): boolean {
  return point.x > rect.x + EPSILON && point.x < rect.x + rect.w - EPSILON && point.y > rect.y + EPSILON && point.y < rect.y + rect.d - EPSILON;
}

function surfaceBlocks(surface: SpatialSurface, from: Point3, to: Point3): boolean {
  if (surface.id === 'board:ground' || Math.abs(to.z - from.z) < EPSILON) return false;
  const t = (surface.z - from.z) / (to.z - from.z);
  if (t <= EPSILON || t >= 1 - EPSILON) return false;
  const point = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
  return surface.rects.some(rect => rectContains(rect, point));
}

function surfaceLabel(setup: BattleSetup, surface: SpatialSurface): string {
  const owner = setup.board.structures.find(structure => structure.id === surface.ownerId);
  if (!owner) return surface.id;
  if (surface.id.endsWith(':roof')) return `${owner.name} roof`;
  if (surface.id.includes(':floor:')) return `${owner.name} floor ${surface.id.split(':floor:')[1]}`;
  return `${owner.name} surface`;
}

function volumeLabel(setup: BattleSetup, volume: SpatialVolume): string {
  const owner = setup.board.structures.find(structure => structure.id === volume.id);
  return owner ? `${owner.name} volume` : volume.id;
}

function rectangleInterval(from: Point2, to: Point2, rect: { x: number; y: number; w: number; d: number }): [number, number] | null {
  const delta = subtract(to, from);
  let start = 0, end = 1;
  for (const [origin, change, minimum, maximum] of [[from.x, delta.x, rect.x, rect.x + rect.w], [from.y, delta.y, rect.y, rect.y + rect.d]] as const) {
    if (Math.abs(change) < EPSILON) {
      if (origin <= minimum + EPSILON || origin >= maximum - EPSILON) return null;
      continue;
    }
    const first = (minimum - origin) / change, second = (maximum - origin) / change;
    start = Math.max(start, Math.min(first, second));
    end = Math.min(end, Math.max(first, second));
    if (end - start <= EPSILON) return null;
  }
  return [Math.max(0, start), Math.min(1, end)];
}

function volumeBlocks(volume: SpatialVolume, from: Point3, to: Point3): boolean {
  if (!volume.profile.blocksSight || volume.type === 'woods') return false;
  if (Math.max(from.z, to.z) < volume.bottom + EPSILON || Math.min(from.z, to.z) > volume.top - EPSILON) return false;
  const from2 = { x: from.x, y: from.y }, to2 = { x: to.x, y: to.y };
  for (const rect of volume.rects) {
    const interval = volume.circular ? circleInterval(from2, to2, { x: rect.x + rect.w / 2, y: rect.y + rect.d / 2 }, Math.min(rect.w, rect.d) / 2) : rectangleInterval(from2, to2, rect);
    if (!interval) continue;
    const startHeight = from.z + (to.z - from.z) * interval[0], endHeight = from.z + (to.z - from.z) * interval[1];
    if (Math.max(startHeight, endHeight) >= volume.bottom - EPSILON && Math.min(startHeight, endHeight) <= volume.top + EPSILON) return true;
  }
  return false;
}

function circleInterval(from: Point2, to: Point2, center: Point2, radius: number): [number, number] | null {
  const direction = subtract(to, from), offset = subtract(from, center), a = direction.x ** 2 + direction.y ** 2;
  if (a < EPSILON) return Math.hypot(offset.x, offset.y) <= radius ? [0, 1] : null;
  const b = 2 * (offset.x * direction.x + offset.y * direction.y), c = offset.x ** 2 + offset.y ** 2 - radius ** 2, discriminant = b ** 2 - 4 * a * c;
  if (discriminant < 0) return null;
  const root = Math.sqrt(discriminant);
  const first = Math.max(0, Math.min(1, (-b - root) / (2 * a))), second = Math.max(0, Math.min(1, (-b + root) / (2 * a)));
  return [Math.min(first, second), Math.max(first, second)];
}

function intervalUnion(intervals: Array<[number, number]>): number {
  const ordered = intervals.filter(([start, end]) => end - start > EPSILON).sort((a, b) => a[0] - b[0]);
  let total = 0, end = -Infinity;
  for (const [start, finish] of ordered) {
    if (start > end) total += finish - start;
    else if (finish > end) total += finish - end;
    end = Math.max(end, finish);
  }
  return Math.min(1, Math.max(0, total));
}

type WoodsResult = { cover: number; blocks: boolean; opticalDepth: number; volumeIds: string[] };

function woodsCover(volumes: SpatialVolume[], from: Point3, to: Point3): WoodsResult {
  const coverIntervals: Array<[number, number]> = [], blockingIntervals: Array<[number, number]> = [];
  let cover = 0, blockingDensity = 0;
  const volumeIds = new Set<string>();
  for (const volume of volumes) {
    if (volume.type !== 'woods' || volume.rects.length === 0 || (volume.profile.cover <= 0 && !volume.profile.blocksSight)) continue;
    for (const rect of volume.rects) {
      const radius = Math.min(rect.w, rect.d) / 2;
      const interval = circleInterval(from, to, { x: rect.x + rect.w / 2, y: rect.y + rect.d / 2 }, radius);
      if (!interval) continue;
      const startHeight = from.z + (to.z - from.z) * interval[0], endHeight = from.z + (to.z - from.z) * interval[1];
      if (Math.max(startHeight, endHeight) < volume.bottom - EPSILON || Math.min(startHeight, endHeight) > volume.top + EPSILON) continue;
      if (volume.profile.cover > 0) coverIntervals.push(interval);
      if (volume.profile.blocksSight && volume.profile.density > 0) {
        blockingIntervals.push(interval);
        blockingDensity = Math.max(blockingDensity, volume.profile.density);
        volumeIds.add(volume.id);
      }
      // Density attenuates the configured cover value. Merged intervals are
      // measured once below, so overlapping woods never multiply the penalty.
      cover = Math.max(cover, volume.profile.cover * volume.profile.density);
    }
  }
  const pathLength = Math.hypot(to.x - from.x, to.y - from.y);
  const coverFraction = intervalUnion(coverIntervals);
  const opticalLength = intervalUnion(blockingIntervals) * pathLength;
  const opticalDepth = blockingDensity * opticalLength;
  return { cover: coverFraction * cover, blocks: opticalDepth >= 1 - EPSILON, opticalDepth, volumeIds: [...volumeIds] };
}

function explanation(result: Omit<VisibilityResult, 'explanation'>, policy: SpatialConfig['distance'], woods: WoodsResult): string[] {
  const lines = [`Distance ${result.distance.toFixed(2)} inches (${policy} measurement).`, result.inRange ? 'Target is within range.' : 'Target is out of range.'];
  if (result.blockedBy.length) lines.push(`Blocked by ${result.blockedBy.join(', ')}.`);
  if (result.cover > EPSILON) lines.push(`Partial cover is ${Math.round(result.cover * 100)}%.`);
  if (woods.opticalDepth > EPSILON) lines.push(`Woods optical depth is ${woods.opticalDepth.toFixed(2)} (density × merged woods length).${woods.blocks ? ' Dense woods block this sight line.' : ''}`);
  lines.push(result.visible ? 'At least one measured sight line is clear.' : 'No measured sight line is clear.');
  return lines;
}

function rangeDistance(actor: DeployedUnit, target: DeployedUnit, from: Point3, to: Point3, options: VisibilityOptions, policy: SpatialConfig['distance']): number {
  if (options.origin !== 'base') return distance(from, to, policy);
  const horizontal = footprintDistance(footprint(actor), actor.position!.x, actor.position!.y, footprint(target), target.position!.x, target.position!.y);
  const vertical = Math.abs(to.z - from.z);
  if (policy === 'manhattan') return horizontal + vertical;
  if (policy === 'chebyshev') return Math.max(horizontal, vertical);
  return Math.hypot(horizontal, vertical);
}

/** Resolve a deterministic 3D range and visibility query from saved board geometry. */
export function queryVisibility(setup: BattleSetup, config: SpatialConfig, actorId: string, targetId: string, options?: VisibilityOptions): VisibilityResult {
  const baseOptions: VisibilityOptions = options ?? { range: config.budget, origin: 'center', target: 'center' };
  const resolvedOptions = {...baseOptions, range:baseOptions.range*(config.scenario?.sightRangeMultiplier??1)};
  assertOptions(resolvedOptions);
  if (!setup || !setup.board || !Array.isArray(setup.units)) throw new Error('Visibility requires a valid battle setup.');
  if (actorId === targetId) throw new Error('Visibility requires different actor and target units.');
  const actor = setup.units.find(unit => unit.id === actorId), target = setup.units.find(unit => unit.id === targetId);
  if (!actor) throw new Error(`Visibility actor ${actorId} was not found.`);
  if (!target) throw new Error(`Visibility target ${targetId} was not found.`);
  assertUnitGeometry(actor);
  assertUnitGeometry(target);
  const geometry = buildSpatialGeometry(setup.board, config);
  const from = unitPoint(actor, 0.5);
  const specifiedCover=new Set(resolvedOptions.heavyCoverIds??[]);
  const heavyCoverVolumes=geometry.volumes.filter(volume=>specifiedCover.has(volume.id));
  const proximityExceptions=new Set(heavyCoverVolumes.filter(volume=>volume.rects.some(rect=>
    Math.hypot(Math.max(rect.x-from.x,0,from.x-rect.x-rect.w),Math.max(rect.y-from.y,0,from.y-rect.y-rect.d))<=actor.baseDiameter/2+1+EPSILON)).map(volume=>volume.id));
  const rangeFrom = unitPoint(actor, resolvedOptions.origin === 'center' ? 0.5 : 0);
  const targets = resolvedOptions.target === 'center' ? [unitPoint(target, 0.5)] : silhouettePoints(target);
  const rays: VisibilityRay[] = [];
  const blockedNames = new Set<string>();
  let minimumDistance = Infinity, clearInRange = false, blockedInRange = 0, inRangeCount = 0, cover = 0;
  const woodsForResult: WoodsResult = { cover: 0, blocks: false, opticalDepth: 0, volumeIds: [] };
  for (const to of targets) {
    const rayDistance = rangeDistance(actor, target, rangeFrom, to, resolvedOptions, config.distance);
    minimumDistance = Math.min(minimumDistance, rayDistance);
    const blockers = geometry.walls.filter(wall => !proximityExceptions.has(wall.ownerId)&&wallBlocks(setup, config, wall, from, to));
    const surfaces = geometry.surfaces.filter(surface => surfaceBlocks(surface, from, to));
    const genericVolumes = geometry.volumes.filter(volume => !geometry.walls.some(wall => wall.ownerId === volume.id));
    const volumeBlockers = genericVolumes.filter(volume => !proximityExceptions.has(volume.id)&&volumeBlocks(volume, from, to));
    const rayWoods = woodsCover(geometry.volumes, from, to);
    const clear = blockers.length === 0 && surfaces.length === 0 && volumeBlockers.length === 0 && !rayWoods.blocks;
    rays.push({ from: { ...from }, to: { ...to }, clear });
    for (const blocker of blockers) blockedNames.add(wallLabel(setup, blocker));
    for (const surface of surfaces) blockedNames.add(surfaceLabel(setup, surface));
    for (const volume of volumeBlockers) blockedNames.add(volumeLabel(setup, volume));
    for (const id of rayWoods.volumeIds) blockedNames.add(volumeLabel(setup, geometry.volumes.find(volume => volume.id === id)!));
    woodsForResult.cover = Math.max(woodsForResult.cover, rayWoods.cover);
    woodsForResult.opticalDepth = Math.max(woodsForResult.opticalDepth, rayWoods.opticalDepth);
    woodsForResult.blocks ||= rayWoods.blocks;
    if (rayDistance <= resolvedOptions.range + EPSILON) {
      inRangeCount += 1;
      if (clear) clearInRange = true;
      else blockedInRange += 1;
      const heavy=heavyCoverVolumes.some(volume=>!proximityExceptions.has(volume.id)&&volumeBlocks(volume,from,to));
      cover = Math.max(cover, rayWoods.cover, heavy?.5:0);
    }
  }
  const inRange = inRangeCount > 0;
  const structuralCover = inRangeCount > 0 ? blockedInRange / inRangeCount : 0;
  cover = Math.min(1, Math.max(cover, structuralCover));
  const resultWithoutExplanation = { visible: inRange && clearInRange, inRange, distance: minimumDistance, cover, blockedBy: [...blockedNames], rays };
  return { ...resultWithoutExplanation, explanation: explanation(resultWithoutExplanation, config.distance, woodsForResult) };
}

/** Tests a rules effect ray without unit bodies or cover sampling. */
export function clearTerrainRay(setup: BattleSetup, config: SpatialConfig, from: UnitPosition, to: UnitPosition): boolean {
  const geometry = buildSpatialGeometry(setup.board, config);
  return !geometry.walls.some(wall => wallBlocks(setup, config, wall, from, to)) &&
    !geometry.surfaces.some(surface => surfaceBlocks(surface, from, to)) &&
    !geometry.volumes.some(volume => !geometry.walls.some(wall => wall.ownerId === volume.id) && volumeBlocks(volume, from, to));
}
