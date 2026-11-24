import {onSpan, spanCuts, spanHeight, type TerrainSpan} from '../domain/terrainSurface';
import {scenarioPathEffects} from './scenarioSpatial';
import type { Board, Rect } from '../domain/model';
import type { BattleSetup, DeployedUnit, UnitPosition } from './deployment';
import { footprintBounds, footprintCoveredByRects, footprintOverlaps, footprintPolygon, polygonsOverlap, translatePolygon, type FootprintSpec } from './footprint';
import { buildSpatialGeometry, supportsRoadBase, type SpatialConfig } from './spatialGeometry';

export interface MovementResult {
  legal: boolean;
  path: UnitPosition[];
  cost: number;
  distance: number;
  errors: string[];
  warnings: string[];
}

const EPS = 1e-6;
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const eq = (a: number, b: number) => Math.abs(a - b) <= 1e-5;
type Geometry = ReturnType<typeof buildSpatialGeometry>;

function unitSpec(unit: DeployedUnit): FootprintSpec {
  return { shape: unit.baseShape, width: unit.baseDiameter, depth: unit.baseDepth, facing: unit.facing ?? 0 };
}

function polygon(spec: FootprintSpec, x: number, y: number): { x: number; y: number }[] {
  return translatePolygon(footprintPolygon(spec, spec.shape === 'rectangle' ? 4 : 32), x, y);
}

function rectPolygon(r: Rect): { x: number; y: number }[] {
  return [{ x: r.x, y: r.y }, { x: r.x + r.w, y: r.y }, { x: r.x + r.w, y: r.y + r.d }, { x: r.x, y: r.y + r.d }];
}

function volumeHit(volume: Geometry['volumes'][number], spec: FootprintSpec, x: number, y: number): boolean {
  if (!volume.circular) return volume.rects.some(r => overlaps(spec, x, y, r));
  const rect = volume.rects[0];
  const radius = Math.min(rect.w, rect.d) / 2;
  const unitRadius = Math.max(spec.width, spec.depth ?? spec.width) / 2;
  return Math.hypot(x - (rect.x + rect.w / 2), y - (rect.y + rect.d / 2)) < radius + unitRadius - EPS;
}

/** Full base extent along an aperture's tangent, respecting rectangle facing. */
function apertureSpan(unit: DeployedUnit, a: { x: number; y: number }, b: { x: number; y: number }): number {
  if (unit.baseShape !== 'rectangle') return unit.baseDiameter;
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length <= EPS) return Math.max(unit.baseDiameter, unit.baseDepth ?? unit.baseDiameter);
  const tangent = { x: (b.x - a.x) / length, y: (b.y - a.y) / length };
  const facing = ((unit.facing ?? 0) * Math.PI) / 180;
  const right = { x: Math.cos(facing), y: -Math.sin(facing) };
  const forward = { x: Math.sin(facing), y: Math.cos(facing) };
  return Math.abs(tangent.x * right.x + tangent.y * right.y) * unit.baseDiameter
    + Math.abs(tangent.x * forward.x + tangent.y * forward.y) * (unit.baseDepth ?? unit.baseDiameter);
}

function overlaps(spec: FootprintSpec, x: number, y: number, r: Rect): boolean {
  return polygonsOverlap(polygon(spec, x, y), rectPolygon(r));
}

function footprintInside(spec: FootprintSpec, x: number, y: number, board: Board): boolean {
  const b = footprintBounds(spec);
  return x + b.minX >= -EPS && y + b.minY >= -EPS && x + b.maxX <= board.width + EPS && y + b.maxY <= board.depth + EPS;
}

function lineDistance(a: UnitPosition, b: UnitPosition, metric: SpatialConfig['distance'] = 'euclidean'): number {
  const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y), dz = Math.abs(b.z - a.z);
  if (metric === 'manhattan') return dx + dy + dz;
  if (metric === 'chebyshev') return Math.max(dx, dy, dz);
  return Math.hypot(dx, dy, dz);
}

function segmentDistance(a: { x: number; y: number }, b: { x: number; y: number }, p: { x: number; y: number }): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  if (Math.abs(dx) < EPS && Math.abs(dy) < EPS) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function segmentHitsRect(a: { x: number; y: number }, b: { x: number; y: number }, rect: Rect): boolean {
  let t0 = 0, t1 = 1;
  const dx = b.x - a.x, dy = b.y - a.y;
  for (const [origin, delta, min, max] of [[a.x, dx, rect.x, rect.x + rect.w], [a.y, dy, rect.y, rect.y + rect.d]] as const) {
    if (Math.abs(delta) <= EPS) { if (origin < min - EPS || origin > max + EPS) return false; continue; }
    const near = (min - origin) / delta, far = (max - origin) / delta;
    const enter = Math.min(near, far), exit = Math.max(near, far);
    t0 = Math.max(t0, enter); t1 = Math.min(t1, exit);
    if (t0 > t1 + EPS) return false;
  }
  return t1 > t0 + EPS && t1 >= -EPS && t0 <= 1 + EPS;
}

function segmentHitsBlockedVolume(unit: DeployedUnit, a: UnitPosition, b: UnitPosition, volume: Geometry['volumes'][number], geometry: Geometry): boolean {
  if (volume.profile.traversable !== false || a.z < volume.bottom - EPS || a.z > volume.top + EPS) return false;
  const spec = unitSpec(unit), radius = Math.max(spec.width, spec.depth ?? spec.width) / 2;
  if (volume.type === 'water' && [a, b, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: a.z }].every(point => onBridge(unit, point, geometry))) return false;
  if (volume.circular) {
    const rect = volume.rects[0], center = { x: rect.x + rect.w / 2, y: rect.y + rect.d / 2 };
    return segmentDistance(a, b, center) < Math.min(rect.w, rect.d) / 2 + radius - EPS;
  }
  return volume.rects.some(rect => segmentHitsRect(a, b, { x: rect.x - radius, y: rect.y - radius, w: rect.w + radius * 2, d: rect.d + radius * 2 }));
}

function standingOn(surface: Geometry['surfaces'][number], spec: FootprintSpec, position: UnitPosition): boolean {
  const {x,y,z} = position;
  if (!surface.road) return eq(z,surface.z) && footprintCoveredByRects(spec,x,y,surface.rects);
  const span = surface.road;
  return eq(z,spanHeight(span,x,y)) && supportsRoadBase(surface,spec,x,y);
}

function supported(unit: DeployedUnit, position: UnitPosition, geometry: Geometry): boolean {
  const spec = unitSpec(unit);
  return geometry.surfaces.some(surface => standingOn(surface,spec,position));
}

function onBridge(unit: DeployedUnit, position: UnitPosition, geometry: Geometry): boolean {
  const spec = unitSpec(unit);
  return geometry.surfaces.some(surface => surface.id.endsWith(':bridge') && standingOn(surface,spec,position));
}

function accessLink(config: SpatialConfig, from: UnitPosition, to: UnitPosition): boolean {
  const links = config.links;
  return links.some(link => {
    if (!link.enabled) return false;
    const matches = (p: UnitPosition, e: UnitPosition) => Math.hypot(p.x - e.x, p.y - e.y) <= EPS && eq(p.z, e.z);
    return (matches(from, link.from) && matches(to, link.to)) || (matches(from, link.to) && matches(to, link.from));
  });
}

function linkCost(config: SpatialConfig, from: UnitPosition, to: UnitPosition): number | undefined {
  if (eq(from.z, to.z)) return undefined;
  const matches = (point: UnitPosition, endpoint: UnitPosition) => Math.hypot(point.x - endpoint.x, point.y - endpoint.y) <= EPS && eq(point.z, endpoint.z);
  return config.links.find(link => link.enabled && ((matches(from, link.from) && matches(to, link.to)) || (matches(from, link.to) && matches(to, link.from))))?.cost;
}

function blockedAt(setup: BattleSetup, unit: DeployedUnit, position: UnitPosition, geometry: Geometry): { blocked: boolean; dangerous: boolean } {
  const board = setup.board, spec = unitSpec(unit);
  if (!finite(position.x) || !finite(position.y) || !finite(position.z) || !footprintInside(spec, position.x, position.y, board)) return { blocked: true, dangerous: false };
  if (!supported(unit, position, geometry)) return { blocked: true, dangerous: false };
  const standingSurfaces = geometry.surfaces.filter(surface => !surface.road && eq(surface.z, position.z) && surface.ownerId !== 'board' && footprintCoveredByRects(spec, position.x, position.y, surface.rects));
  for (const standing of standingSurfaces) {
    const ceiling = geometry.surfaces
      .filter(surface => !surface.road && surface.ownerId === standing.ownerId && surface.z > position.z + EPS)
      .sort((a, b) => a.z - b.z)[0];
    if (ceiling && position.z + unit.silhouette > ceiling.z + EPS) return { blocked: true, dangerous: false };
  }
  let dangerous = false;
  const bridge = onBridge(unit, position, geometry);
  const baseRadius = Math.max(unit.baseDiameter, unit.baseDepth ?? unit.baseDiameter) / 2;
  for (const volume of geometry.volumes) {
    if (position.z < volume.bottom - EPS || position.z > volume.top + EPS) continue;
    const hit = volumeHit(volume, spec, position.x, position.y);
    if (!hit) continue;
    if (bridge && volume.type === 'water' && volume.top <= position.z + EPS) continue;
    dangerous ||= volume.profile.dangerous;
    const interiorFloor = volume.type === 'building' && geometry.surfaces.some(surface => surface.ownerId === volume.id && eq(surface.z, position.z) && footprintCoveredByRects(spec, position.x, position.y, surface.rects));
    if (volume.profile.traversable === false && !interiorFloor) return { blocked: true, dangerous };
  }
  for (const wall of geometry.walls) {
    if (position.z < wall.bottom - EPS || position.z > wall.top + EPS) continue;
    const near = segmentDistance(wall.a, wall.b, { x: position.x, y: position.y }) <= baseRadius + 0.06;
    if (near && !wall.openings.some(opening => opening.passable && position.z >= opening.bottom - EPS && position.z + unit.silhouette <= opening.top + EPS && Math.hypot(opening.b.x - opening.a.x, opening.b.y - opening.a.y) + EPS >= apertureSpan(unit, wall.a, wall.b) && segmentDistance(opening.a, opening.b, { x: position.x, y: position.y }) <= baseRadius + 0.06)) return { blocked: true, dangerous };
  }
  for (const other of setup.units) {
    if (other.id === unit.id || !other.position || !eq(other.position.z, position.z)) continue;
    if (footprintOverlaps(spec, position.x, position.y, unitSpec(other), other.position.x, other.position.y)) return { blocked: true, dangerous };
  }
  return { blocked: false, dangerous };
}

function segmentsCross(a: {x:number;y:number}, b: {x:number;y:number}, c: {x:number;y:number}, d: {x:number;y:number}): boolean {
  const cross = (p:{x:number;y:number}, q:{x:number;y:number}, r:{x:number;y:number}) => (q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
  const within = (p:{x:number;y:number}, q:{x:number;y:number}, r:{x:number;y:number}) => r.x >= Math.min(p.x,q.x)-EPS && r.x <= Math.max(p.x,q.x)+EPS && r.y >= Math.min(p.y,q.y)-EPS && r.y <= Math.max(p.y,q.y)+EPS;
  const ac = cross(a,b,c), ad = cross(a,b,d), ca = cross(c,d,a), cb = cross(c,d,b);
  return ((ac * ad < -EPS || Math.abs(ac) <= EPS && within(a,b,c) || Math.abs(ad) <= EPS && within(a,b,d)) && (ca * cb < -EPS || Math.abs(ca) <= EPS && within(c,d,a) || Math.abs(cb) <= EPS && within(c,d,b)));
}

function crossedClosedWall(geometry: Geometry, a: UnitPosition, b: UnitPosition, unit: DeployedUnit): boolean {
  return geometry.walls.some(wall => {
    if (Math.max(a.z,b.z) < wall.bottom - EPS || Math.min(a.z,b.z) > wall.top + EPS || !segmentsCross(a,b,wall.a,wall.b)) return false;
    return !wall.openings.some(opening => opening.passable && Math.min(a.z, b.z) >= opening.bottom - EPS && Math.max(a.z, b.z) + unit.silhouette <= opening.top + EPS && Math.hypot(opening.b.x - opening.a.x, opening.b.y - opening.a.y) + EPS >= apertureSpan(unit, wall.a, wall.b) && segmentsCross(a,b,opening.a,opening.b));
  });
}

function segmentLegal(setup: BattleSetup, unit: DeployedUnit, a: UnitPosition, b: UnitPosition, config: SpatialConfig, geometry: Geometry): { legal: boolean; dangerous: boolean } {
  if (!eq(a.z, b.z)) {
    if (accessLink(config,a,b)) {
      const from = blockedAt(setup,unit,a,geometry), to = blockedAt(setup,unit,b,geometry);
      return {legal:!from.blocked && !to.blocked,dangerous:from.dangerous || to.dangerous};
    }
    const onGrade = geometry.surfaces.some(({road}) => road && onSpan(road,a.x,a.y) && onSpan(road,b.x,b.y)
      && eq(a.z,spanHeight(road,a.x,a.y)) && eq(b.z,spanHeight(road,b.x,b.y)));
    if (!onGrade) return {legal:false,dangerous:false};
  }
  if (eq(a.z,b.z) && geometry.volumes.some(volume => segmentHitsBlockedVolume(unit, a, b, volume, geometry))) return { legal: false, dangerous: false };
  if (crossedClosedWall(geometry, a, b, unit)) return { legal: false, dangerous: false };
  const distance = Math.max(Math.hypot(b.x - a.x, b.y - a.y), Math.abs(b.z - a.z));
  const samples = Math.max(1, Math.ceil(distance / Math.max(.1, (config.gridSize ?? 1) / 4)));
  let dangerous = false;
  for (let i = 0; i <= samples; i += 1) {
    const t = i / samples, point = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
    const status = blockedAt(setup, unit, point, geometry);
    if (status.blocked) return { legal: false, dangerous };
    dangerous ||= status.dangerous;
  }
  return { legal: true, dangerous };
}

function terrainCost(setup: BattleSetup, unit: DeployedUnit, path: UnitPosition[], config: SpatialConfig, geometry: Geometry): { cost: number; dangerous: boolean } {
  let cost = scenarioPathEffects(setup.board, config, path).cost, dangerous = false;
  for (let i = 1; i < path.length; i += 1) {
    const status = segmentLegal(setup, unit, path[i - 1], path[i], config, geometry);
    if (!status.legal) return { cost: Infinity, dangerous };
    const segmentLength = lineDistance(path[i - 1], path[i], config.distance);
    const sampleCount = Math.max(1, Math.ceil(segmentLength / Math.max(.1, config.gridSize / 2)));
    let weightedFactor = 0;
    for (let sample = 1; sample <= sampleCount; sample += 1) {
      const t = (sample - .5) / sampleCount, x = path[i - 1].x + (path[i].x - path[i - 1].x) * t, y = path[i - 1].y + (path[i].y - path[i - 1].y) * t, z = path[i - 1].z + (path[i].z - path[i - 1].z) * t;
      const bridge = onBridge(unit, {x, y, z}, geometry);
      const active = geometry.volumes.filter(volume => volumeHit(volume, unitSpec(unit), x, y) && z >= volume.bottom - EPS && z <= volume.top + EPS && !(bridge && volume.type === 'water' && volume.top <= z + EPS));
      const priority = active.length ? Math.max(...active.map(volume => volume.profile.priority)) : -Infinity;
      const selected = active.filter(volume => volume.profile.priority === priority);
      let factor = 1, additive = 0;
      for (const volume of selected) {
        dangerous ||= volume.profile.dangerous;
        if (volume.profile.stacking === 'add') additive += Math.max(0, volume.profile.movementCost - 1);
        else factor = Math.max(factor, volume.profile.movementCost);
      }
      weightedFactor += factor + additive;
    }
    const link = linkCost(config, path[i - 1], path[i]);
    const baseCost = link ?? segmentLength;
    cost += baseCost * weightedFactor / sampleCount;
    dangerous ||= status.dangerous;
  }
  return { cost, dangerous };
}

/** Break a straight traverse at each change of road grade. */
function roadPath(a: UnitPosition, b: UnitPosition, geometry: Geometry): UnitPosition[] {
  const grades = geometry.surfaces.map(s=>s.road).filter((p): p is TerrainSpan => !!p && p.kind!=='surface');
  const waypoints = spanCuts(grades,a,b).slice(1,-1).map(t=>{
    const x=a.x+t*(b.x-a.x), y=a.y+t*(b.y-a.y);
    const span=grades.find(p=>onSpan(p,x,y))!;
    return {x,y,z:spanHeight(span,x,y)};
  });
  return [a,...waypoints,b];
}

function pathDistance(path: UnitPosition[], metric: SpatialConfig['distance']): number {
  return path.slice(1).reduce((total, point, index) => total + lineDistance(path[index], point, metric), 0);
}

/** Check a supplied path without substituting a route for an attached model. */
export function checkMovementPath(setup: BattleSetup, config: SpatialConfig, unit: DeployedUnit, path: UnitPosition[]) {
  const geometry = buildSpatialGeometry(setup.board, config);
  if (!path.length || !path.every(point => supported(unit, point, geometry))) {
    return { cost: Infinity, dangerous: false };
  }
  return terrainCost(setup, unit, path, config, geometry);
}

/** Standing legality used by setup persistence; this intentionally ignores budget and path search. */
export function positionErrors(setup: BattleSetup, config: SpatialConfig, unitId: string, position: UnitPosition): string[] {
  const unit = setup.units.find(candidate => candidate.id === unitId);
  if (!unit) return [`Unit "${unitId}" was not found.`];
  if (![position.x, position.y, position.z].every(finite)) return ['Position coordinates must be finite.'];
  const geometry = buildSpatialGeometry(setup.board, config), errors: string[] = [];
  if (!footprintInside(unitSpec(unit), position.x, position.y, setup.board)) errors.push('Keep the entire model base inside the board.');
  if (!supported(unit, position, geometry)) errors.push('The model must stand on a configured surface.');
  const status = blockedAt(setup, unit, position, geometry);
  if (status.blocked && !errors.some(error => /inside|surface/.test(error))) errors.push('The model base overlaps blocked geometry.');
  return errors;
}

export function previewMovement(setup: BattleSetup, config: SpatialConfig, unitId: string, destination: UnitPosition): MovementResult {
  const errors: string[] = [], warnings: string[] = [];
  const unit = setup.units.find(candidate => candidate.id === unitId);
  if (!unit) return { legal: false, path: [], cost: 0, distance: 0, errors: [`Unit "${unitId}" was not found.`], warnings };
  if (!unit.position) return { legal: false, path: [], cost: 0, distance: 0, errors: ['The unit must have a starting position.'], warnings };
  if (![destination.x, destination.y, destination.z].every(finite)) return { legal: false, path: [], cost: 0, distance: 0, errors: ['Destination coordinates must be finite.'], warnings };
  const start = { ...unit.position }, target = { ...destination }, metric = config.distance ?? 'euclidean';
  if (config.mode === 'grid') {
    const grid = Math.max(EPS, config.gridSize);
    if (Math.abs((target.x - start.x) / grid - Math.round((target.x - start.x) / grid)) > EPS || Math.abs((target.y - start.y) / grid - Math.round((target.y - start.y) / grid)) > EPS) {
      return { legal: false, path: [], cost: 0, distance: lineDistance(start, target, metric), errors: ['Grid movement destinations must align to the configured grid size from the unit position.'], warnings };
    }
  }
  const geometry = buildSpatialGeometry(setup.board, config);
  const startErrors = positionErrors(setup, config, unitId, start);
  if (startErrors.length) return { legal: false, path: [], cost: 0, distance: 0, errors: startErrors, warnings };
  if (!['euclidean', 'manhattan', 'chebyshev'].includes(metric)) errors.push('Unsupported distance metric.');
  if (!supported(unit, target, geometry)) errors.push('Destination has no configured supporting surface.');
  const targetStatus = blockedAt(setup, unit, target, geometry);
  if (targetStatus.blocked) errors.push('Destination is blocked or outside the board.');
  if (errors.length) return { legal: false, path: [], cost: 0, distance: lineDistance(start, target, metric), errors, warnings };
  const samePoint = eq(start.x, target.x) && eq(start.y, target.y) && eq(start.z, target.z);
  const direct = config.mode === 'grid' && !samePoint ? { legal: false, dangerous: false } : segmentLegal(setup, unit, start, target, config, geometry);
  const directPath = direct.legal ? [start,target] : config.mode==='measured' ? roadPath(start,target,geometry) : [];
  const directCost = directPath.length ? terrainCost(setup, unit, directPath, config, geometry).cost : Infinity;
  let path: UnitPosition[] = directCost <= config.budget + EPS ? directPath : [];
  if (!path.length) {
    const step = config.gridSize > 0 ? config.gridSize : 1;
    const maxNodes = 5000;
    const open = [{ key: `${start.x},${start.y},${start.z}`, point: start, g: 0, f: lineDistance(start, target, metric) }];
    const closed = new Set<string>(), previous = new Map<string, {parent:string; via:UnitPosition[]}>();
    const pointByKey = new Map<string, UnitPosition>([[`${start.x},${start.y},${start.z}`, start]]);
    const gScore = new Map<string, number>([[`${start.x},${start.y},${start.z}`, 0]]); let inspected = 0;
    while (open.length && inspected < maxNodes) {
      open.sort((a, b) => a.f - b.f); const current = open.shift()!; if (closed.has(current.key)) continue;
      closed.add(current.key); inspected += 1;
      if (Math.hypot(current.point.x - target.x, current.point.y - target.y) <= step / 2 && eq(current.point.z, target.z) && segmentLegal(setup, unit, current.point, target, config, geometry).legal && Number.isFinite(terrainCost(setup, unit, [current.point, target], config, geometry).cost)) {
        const points: UnitPosition[] = [target]; let key = current.key, startKey = `${start.x},${start.y},${start.z}`;
        while (true) {
          const point = pointByKey.get(key)!;
          if (!eq(point.x, target.x) || !eq(point.y, target.y) || !eq(point.z, target.z) || points.length > 1) points.unshift(point);
          if (key === startKey) break;
          const parent = previous.get(key); if (!parent) { points.length = 0; break; } points.unshift(...parent.via); key = parent.parent;
        }
        if (points.length) path = points; break;
      }
      const candidates: Array<{ point: UnitPosition; diagonal: boolean }> = [];
      for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) if (dx !== 0 || dy !== 0) candidates.push({ point: { x: current.point.x + dx * step, y: current.point.y + dy * step, z: current.point.z }, diagonal: dx !== 0 && dy !== 0 });
      for (const candidate of [...candidates]) {
        const {x,y,z}=candidate.point;
        if(z>0 && geometry.surfaces.some(({road})=>road?.kind==='ramp' && onSpan(road,current.point.x,current.point.y))) candidates.push({point:{x,y,z:0},diagonal:candidate.diagonal});
        for(const {road} of geometry.surfaces)if(road && onSpan(road,x,y)){
          const height=spanHeight(road,x,y);
          if(!eq(z,height))candidates.push({point:{x,y,z:height},diagonal:candidate.diagonal});
        }
      }
      for (const link of config.links.filter(candidate => candidate.enabled)) {
        // Walk to the exact endpoint before taking the vertical transition. This
        // keeps the committed audit path honest and prevents a nearby shortcut.
        if (Math.hypot(current.point.x - link.from.x, current.point.y - link.from.y) <= 1.25 && eq(current.point.z, link.from.z)) {
          if (!eq(current.point.x, link.from.x) || !eq(current.point.y, link.from.y)) candidates.push({ point: { ...link.from }, diagonal: false });
          else candidates.push({ point: { ...link.to }, diagonal: false });
        }
        if (Math.hypot(current.point.x - link.to.x, current.point.y - link.to.y) <= 1.25 && eq(current.point.z, link.to.z)) {
          if (!eq(current.point.x, link.to.x) || !eq(current.point.y, link.to.y)) candidates.push({ point: { ...link.to }, diagonal: false });
          else candidates.push({ point: { ...link.from }, diagonal: false });
        }
      }
      for (const candidateNode of candidates) {
        const next = candidateNode.point, key = `${next.x},${next.y},${next.z}`;
        if (closed.has(key)) continue;
        const one = segmentLegal(setup, unit, current.point, next, config, geometry);
        if (candidateNode.diagonal && (!segmentLegal(setup, unit, { x: current.point.x, y: current.point.y, z: current.point.z }, { x: next.x, y: current.point.y, z: current.point.z }, config, geometry).legal || !segmentLegal(setup, unit, { x: current.point.x, y: current.point.y, z: current.point.z }, { x: current.point.x, y: next.y, z: current.point.z }, config, geometry).legal)) continue;
        const edge=one.legal ? [current.point,next] : roadPath(current.point,next,geometry);
        if(!one.legal && edge.length===2)continue;
        const edgeCost = terrainCost(setup, unit, edge, config, geometry).cost;
        if (!Number.isFinite(edgeCost)) continue;
        const candidate = (gScore.get(current.key) ?? Infinity) + edgeCost, old = gScore.get(key) ?? Infinity;
        if (candidate >= old) continue;
        pointByKey.set(key, next); gScore.set(key, candidate); previous.set(key,{parent:current.key,via:edge.slice(1,-1)}); open.push({ key, point: next, g: candidate, f: candidate + lineDistance(next, target, metric) });
      }
    }
    if (!path.length) errors.push(inspected >= maxNodes ? 'Movement search reached its node limit.' : 'No legal path reaches the destination.');
  }
  if (!path.length) return { legal: false, path: [], cost: 0, distance: lineDistance(start, target, metric), errors, warnings };
  const scored = terrainCost(setup, unit, path, config, geometry);
  if (!Number.isFinite(scored.cost)) return { legal: false, path: [], cost: 0, distance: lineDistance(start, target, metric), errors: ['The path crosses blocked geometry.'], warnings };
  if (scored.cost > config.budget + EPS) errors.push(`Movement cost ${scored.cost} exceeds the budget.`);
  if (scored.dangerous) warnings.push('The path crosses dangerous terrain; no damage is applied by movement.');
  return { legal: errors.length === 0, path: errors.length ? [] : path, cost: scored.cost, distance: pathDistance(path, metric), errors, warnings };
}

export function commitMovement(setup: BattleSetup, config: SpatialConfig, unitId: string, destination: UnitPosition): BattleSetup {
  const result = previewMovement(setup, config, unitId, destination);
  if (!result.legal) throw new Error(result.errors.join(' '));
  const next = clone(setup) as BattleSetup & { spatial?: SpatialConfig };
  const unit = next.units.find(candidate => candidate.id === unitId);
  if (!unit) throw new Error(`Unit "${unitId}" was not found.`);
  unit.position = { ...destination };
  (next as BattleSetup & { spatial?: SpatialConfig }).spatial = clone(config);
  return next;
}
