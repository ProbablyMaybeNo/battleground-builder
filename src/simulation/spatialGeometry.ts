import { terrainSpans, onSpan, spanHeight, type TerrainSpan } from '../domain/terrainSurface';
import {footprintBounds, footprintCoveredByRects, type FootprintSpec} from './footprint';
import type {ScenarioSpatialEffects} from './scenarioSpatial';
import type {Board, Element, Rect, Structure, StructureKind} from '../domain/model';
import {elevation, footprintTiles, visibleInteriorWall} from '../domain/model';

export interface SpatialConfig {
 distance: 'euclidean'|'manhattan'|'chebyshev';
 gridSize: number;
 mode: 'measured'|'grid';
 budget: number;
 profiles: Record<string, TerrainProfile>;
 states: Record<string, TerrainState>;
 links: AccessLink[];
 scenario?: ScenarioSpatialEffects;
}

export interface TerrainProfile {
 traversable: boolean;
 movementCost: number;
 dangerous: boolean;
 blocksSight: boolean;
 cover: number;
 density: number;
 priority: number;
 stacking: 'max'|'add';
 durability: number;
 bridge: boolean;
}

export interface TerrainState {
 open?: boolean;
 locked?: boolean;
 destroyed?: boolean;
 durability?: number;
 used?: boolean;
 enabled?: boolean;
 ownerId?: string|null;
}

export interface AccessLink {
 id: string;
 name: string;
 from: {x: number; y: number; z: number};
 to: {x: number; y: number; z: number};
 cost: number;
 enabled: boolean;
}

export interface SpatialSurface {id: string; ownerId: string; rects: Rect[]; z: number; road?: TerrainSpan; support?: Rect[]}
export function supportsRoadBase(surface: SpatialSurface,spec: FootprintSpec,x: number,y: number) {
 if (!surface.road || !onSpan(surface.road,x,y)) return false;
 const base=footprintBounds(spec);
 const nearby=(surface.support ?? surface.rects).filter(r=>r.x<x+base.maxX && r.x+r.w>x+base.minX && r.y<y+base.maxY && r.y+r.d>y+base.minY);
 return footprintCoveredByRects(spec,x,y,nearby);
}

export function roadElevationAt(geometry: SpatialGeometry,spec: FootprintSpec,x: number,y: number) {
 return Math.max(0,...geometry.surfaces.filter(s=>supportsRoadBase(s,spec,x,y)).map(s=>spanHeight(s.road!,x,y)));
}

export interface SpatialOpening {id: string; a: {x: number; y: number}; b: {x: number; y: number}; bottom: number; top: number; passable: boolean}
export interface SpatialWall {id: string; ownerId: string; a: {x: number; y: number}; b: {x: number; y: number}; bottom: number; top: number; openings: SpatialOpening[]}
export interface SpatialVolume {id: string; type: string; rects: Rect[]; circular: boolean; bottom: number; top: number; profile: TerrainProfile}
export interface SpatialGeometry {surfaces: SpatialSurface[]; walls: SpatialWall[]; volumes: SpatialVolume[]; links: AccessLink[]}

const STRUCTURE_KINDS: StructureKind[] = ['building', 'wall', 'barrier', 'platform', 'container', 'ruins', 'scatter', 'obstacle', 'road', 'water', 'woods'];
const MARKER_KINDS = ['objective', 'terminal', 'poi', 'loot', 'deployment'] as const;
const ELEMENT_KINDS = ['access', 'doorway', 'window'] as const;
const PROFILE_KEYS = [...STRUCTURE_KINDS, ...MARKER_KINDS, ...ELEMENT_KINDS];
const MAX_GRID_SIZE = 100_000;
const MAX_BUDGET = 1_000_000_000;
const MAX_PRIORITY = 1_000_000_000;

function clone<T>(value: T): T { return structuredClone(value); }
function finite(value: unknown, path: string): number {
 if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${path}: expected a finite number`);
 return value;
}
function numberIn(value: unknown, path: string, min: number, max: number): number {
 const number = finite(value, path);
 if (number < min || number > max) throw new Error(`${path}: expected a number from ${min} to ${max}`);
 return number;
}
function text(value: unknown, path: string): string {
 if (typeof value !== 'string' || value.trim().length === 0) throw new Error(`${path}: expected a non-empty string`);
 if (value.length > 100) throw new Error(`${path}: cannot exceed 100 characters`);
 return value;
}
function record(value: unknown, path: string): Record<string, unknown> {
 if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${path}: expected an object`);
 return value as Record<string, unknown>;
}
function exact(value: Record<string, unknown>, allowed: readonly string[], path: string): void {
 const keys = new Set(allowed);
 for (const key of Object.keys(value)) if (!keys.has(key)) throw new Error(`${path}.${key}: unsupported key`);
}
function bool(value: unknown, path: string): boolean {
 if (typeof value !== 'boolean') throw new Error(`${path}: expected a boolean`);
 return value;
}

function profileForKind(kind: string): TerrainProfile {
 const solid = ['building', 'wall', 'barrier', 'container', 'ruins', 'scatter', 'obstacle'].includes(kind);
 if (kind === 'platform') return {traversable: true, movementCost: 1, dangerous: false, blocksSight: false, cover: 0, density: 0, priority: 1, stacking: 'max', durability: 0, bridge: false};
 if (kind === 'road') return {traversable: true, movementCost: 1, dangerous: false, blocksSight: false, cover: 0, density: 0, priority: 2, stacking: 'max', durability: 0, bridge: false};
 if (kind === 'water') return {traversable: false, movementCost: 2, dangerous: true, blocksSight: false, cover: 0, density: 0, priority: 2, stacking: 'max', durability: 0, bridge: false};
 if (kind === 'woods') return {traversable: true, movementCost: 2, dangerous: false, blocksSight: true, cover: 0.5, density: 0.5, priority: 3, stacking: 'max', durability: 0, bridge: false};
 if (MARKER_KINDS.includes(kind as typeof MARKER_KINDS[number])) return {traversable: true, movementCost: 1, dangerous: false, blocksSight: false, cover: 0, density: 0, priority: 0, stacking: 'max', durability: 0, bridge: false};
 return {traversable: !solid, movementCost: 1, dangerous: false, blocksSight: solid, cover: solid ? 1 : 0, density: solid ? 1 : 0, priority: solid ? 10 : 0, stacking: 'max', durability: solid ? 1 : 0, bridge: false};
}

function parseProfile(value: unknown, path: string, fallback: TerrainProfile): TerrainProfile {
 const object = {...fallback, ...record(value, path)} as Record<string, unknown>;
 exact(object, ['traversable', 'movementCost', 'dangerous', 'blocksSight', 'cover', 'density', 'priority', 'stacking', 'durability', 'bridge'], path);
 return {
  traversable: bool(object.traversable, `${path}.traversable`),
  movementCost: numberIn(object.movementCost, `${path}.movementCost`, 0.000001, MAX_BUDGET),
  dangerous: bool(object.dangerous, `${path}.dangerous`),
  blocksSight: bool(object.blocksSight, `${path}.blocksSight`),
  cover: numberIn(object.cover, `${path}.cover`, 0, 1),
  density: numberIn(object.density, `${path}.density`, 0, 1),
  priority: numberIn(object.priority, `${path}.priority`, -MAX_PRIORITY, MAX_PRIORITY),
  stacking: object.stacking === 'max' || object.stacking === 'add' ? object.stacking : (() => { throw new Error(`${path}.stacking: expected max or add`); })(),
  durability: numberIn(object.durability, `${path}.durability`, 0, MAX_BUDGET),
  bridge: bool(object.bridge, `${path}.bridge`),
 };
}

function defaultProfiles(board: Board): Record<string, TerrainProfile> {
 const keys = new Set([...PROFILE_KEYS, ...Object.keys(board.types ?? {})]);
 return Object.fromEntries([...keys].map(key => [key, profileForKind(key)]));
}

export function defaultSpatialConfig(board: Board): SpatialConfig {
 return {distance: 'euclidean', gridSize: 1, mode: 'measured', budget: 6, profiles: defaultProfiles(board), states: {}, links: []};
}

function parseState(value: unknown, path: string): TerrainState {
 const object = record(value, path);
 exact(object, ['open', 'locked', 'destroyed', 'durability', 'used', 'enabled', 'ownerId'], path);
 const result: TerrainState = {};
 for (const key of ['open', 'locked', 'destroyed', 'used', 'enabled'] as const) if (object[key] !== undefined) result[key] = bool(object[key], `${path}.${key}`);
 if (object.ownerId !== undefined) result.ownerId = object.ownerId === null ? null : text(object.ownerId, `${path}.ownerId`);
 if (object.durability !== undefined) result.durability = numberIn(object.durability, `${path}.durability`, 0, MAX_BUDGET);
 return result;
}

function parsePoint(value: unknown, path: string, board: Board): {x: number; y: number; z: number} {
 const object = record(value, path);
 exact(object, ['x', 'y', 'z'], path);
 return {x: numberIn(object.x, `${path}.x`, 0, board.width), y: numberIn(object.y, `${path}.y`, 0, board.depth), z: finite(object.z, `${path}.z`)};
}

/** Validate a spatial policy while accepting the omitted fields from older saved setups. */
export function validateSpatialConfig(value: unknown, board: Board): SpatialConfig {
 const defaults = defaultSpatialConfig(board);
 const input = value === undefined || value === null ? {} : record(value, '$.spatial');
 exact(input, ['distance', 'gridSize', 'mode', 'budget', 'profiles', 'states', 'links', 'scenario'], '$.spatial');
 const distance = input.distance === undefined ? defaults.distance : input.distance;
 if (distance !== 'euclidean' && distance !== 'manhattan' && distance !== 'chebyshev') throw new Error('$.spatial.distance: unsupported distance policy');
 const mode = input.mode === undefined ? defaults.mode : input.mode;
 if (mode !== 'measured' && mode !== 'grid') throw new Error('$.spatial.mode: expected measured or grid');
 const gridSize = input.gridSize === undefined ? defaults.gridSize : numberIn(input.gridSize, '$.spatial.gridSize', 0.000001, MAX_GRID_SIZE);
 const budget = input.budget === undefined ? defaults.budget : numberIn(input.budget, '$.spatial.budget', 0, MAX_BUDGET);
 const profiles = defaultProfiles(board);
 if (input.profiles !== undefined) {
  const rawProfiles = record(input.profiles, '$.spatial.profiles');
  for (const [key, profile] of Object.entries(rawProfiles)) {
   text(key, '$.spatial.profiles key');
   profiles[key] = parseProfile(profile, `$.spatial.profiles.${key}`, profiles[key] ?? profileForKind(key));
  }
 }
 const validIds = new Set<string>([...board.structures.map(s => s.id), ...board.elements.map(e => e.id), ...board.markers.map(m => m.id)]);
 const states: Record<string, TerrainState> = {};
 if (input.states !== undefined) {
  const rawStates = record(input.states, '$.spatial.states');
  for (const [id, state] of Object.entries(rawStates)) {
   if (!validIds.has(id)) throw new Error(`$.spatial.states.${id}: references a missing board entity`);
   states[id] = parseState(state, `$.spatial.states.${id}`);
  }
 }
 const links: AccessLink[] = [];
 if (input.links !== undefined) {
  const rawLinks = input.links;
  if (!Array.isArray(rawLinks)) throw new Error('$.spatial.links: expected an array');
  const seen = new Set<string>();
  rawLinks.forEach((raw, index) => {
   const path = `$.spatial.links[${index}]`, object = record(raw, path);
   exact(object, ['id', 'name', 'from', 'to', 'cost', 'enabled'], path);
   const id = text(object.id, `${path}.id`);
   if (seen.has(id)) throw new Error(`${path}.id: duplicate link ID`);
   seen.add(id);
   links.push({id, name: text(object.name, `${path}.name`), from: parsePoint(object.from, `${path}.from`, board), to: parsePoint(object.to, `${path}.to`, board), cost: numberIn(object.cost, `${path}.cost`, 0, MAX_BUDGET), enabled: bool(object.enabled, `${path}.enabled`)});
  });
 }
 let scenario:ScenarioSpatialEffects|undefined;
 if(input.scenario!==undefined){
  const value=record(input.scenario,'$.spatial.scenario');exact(value,['movementCostAdd','sightRangeMultiplier','hazards'],'$.spatial.scenario');
  if(!Array.isArray(value.hazards)||value.hazards.length>64)throw Error('Invalid scenario hazards.');
  const ids=new Set<string>();
  const hazards=value.hazards.map((raw,index)=>{const h=record(raw,`scenario.hazards[${index}]`);exact(h,['id','markerId','movementCost','priority','stacking'],'scenario hazard');const id=text(h.id,'hazard.id'),markerId=text(h.markerId,'hazard.markerId');if(ids.has(id)||!board.markers.some(marker=>marker.id===markerId)||!['highest','additive'].includes(String(h.stacking)))throw Error('Invalid scenario hazard reference or stacking.');ids.add(id);return {id,markerId,movementCost:numberIn(h.movementCost,'hazard.movementCost',0,1000),priority:numberIn(h.priority,'hazard.priority',-1000,1000),stacking:h.stacking as 'highest'|'additive'};});
  scenario={movementCostAdd:numberIn(value.movementCostAdd,'scenario.movementCostAdd',0,64000),sightRangeMultiplier:numberIn(value.sightRangeMultiplier,'scenario.sightRangeMultiplier',0.000001,1000000),hazards};
 }
 return {distance, gridSize, mode, budget, profiles, states, links,...(scenario?{scenario}:{})};
}

interface Edge {a: {x: number; y: number}; b: {x: number; y: number}; side: 'north'|'east'|'south'|'west'}
interface WallDraft extends SpatialWall {structureId: string; floor: number; side?: Edge['side']}

function absoluteRects(structure: Structure): Rect[] { return structure.parts.map(part => ({x: structure.x + part.x, y: structure.y + part.y, w: part.w, d: part.d})); }
function edges(rects: Rect[]): Edge[] {
 return footprintTiles(rects).flatMap(tile => [
  tile.n && {a: {x: tile.x, y: tile.y}, b: {x: tile.x + tile.w, y: tile.y}, side: 'north' as const},
  tile.e && {a: {x: tile.x + tile.w, y: tile.y}, b: {x: tile.x + tile.w, y: tile.y + tile.d}, side: 'east' as const},
  tile.s && {a: {x: tile.x, y: tile.y + tile.d}, b: {x: tile.x + tile.w, y: tile.y + tile.d}, side: 'south' as const},
  tile.west && {a: {x: tile.x, y: tile.y}, b: {x: tile.x, y: tile.y + tile.d}, side: 'west' as const},
 ].filter(Boolean) as Edge[]);
}
function distancePointToSegment(p: {x: number; y: number}, a: {x: number; y: number}, b: {x: number; y: number}): number {
 const dx = b.x - a.x, dy = b.y - a.y, length2 = dx * dx + dy * dy;
 if (length2 === 0) return Math.hypot(p.x - a.x, p.y - a.y);
 const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length2));
 return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
function pointAlong(a: {x: number; y: number}, b: {x: number; y: number}, point: {x: number; y: number}, width: number): {a: {x: number; y: number}; b: {x: number; y: number}} {
 const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy);
 if (length === 0) return {a, b};
 const t = Math.max(0, Math.min(length, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length));
 const half = Math.min(width, length) / 2, cx = a.x + dx * t / length, cy = a.y + dy * t / length;
 return {a: {x: cx - dx * half / length, y: cy - dy * half / length}, b: {x: cx + dx * half / length, y: cy + dy * half / length}};
}
function floorHeight(structure: Structure): number { return structure.floors > 0 ? structure.height / structure.floors : structure.height; }
function destroyed(config: SpatialConfig, id: string): boolean { return config.states[id]?.destroyed === true || config.states[id]?.enabled === false; }
function profile(config: SpatialConfig, type: string, id: string): TerrainProfile { return config.profiles[id] ?? config.profiles[type] ?? profileForKind(type); }
function lineForElement(element: Element, parent: Structure, candidates: WallDraft[]): WallDraft | undefined {
 const x = element.x + parent.x, y = element.y + parent.y, point = {x, y};
 if (element.wallId) return candidates.find(candidate => candidate.id === element.wallId);
 return candidates.filter(candidate => candidate.structureId === parent.id && candidate.floor === element.floor && candidate.side === element.side).sort((a, b) => distancePointToSegment(point, a.a, a.b) - distancePointToSegment(point, b.a, b.b))[0];
}
/** Build gameplay geometry from board data, independently of presentation meshes. */
export function buildSpatialGeometry(board: Board, configInput: unknown = undefined): SpatialGeometry {
 const config = validateSpatialConfig(configInput, board);
 const surfaces: SpatialSurface[] = [{id: 'board:ground', ownerId: 'board', rects: [{x: 0, y: 0, w: board.width, d: board.depth}], z: 0}];
 const walls: WallDraft[] = [];
 const volumes: SpatialVolume[] = [];
 const elementsByParent = new Map<string, Element[]>();
 for (const element of board.elements) elementsByParent.set(element.parentId, [...(elementsByParent.get(element.parentId) ?? []), element]);
 const activeBoard = {...board, structures:board.structures.filter(s => !destroyed(config,s.id))};
 for (const structure of activeBoard.structures) {
  const rects = absoluteRects(structure), terrain = profile(config, structure.type, structure.id), base = elevation(activeBoard, structure);
  // Buildings and roofless ruins have walkable interiors represented by floor
  // surfaces and wall shells. Keeping a non-traversable volume here would make
  // every interior position look occupied to consumers that evaluate terrain
  // volumes, so only terrain/solid structures get a volume.
  const top = base + (structure.type === 'woods' ? Math.max(structure.height, 2) : structure.height);
  if (structure.type === 'road' || structure.type === 'water') {
   const spans = terrainSpans(activeBoard,structure);
   for (const [i,span] of spans.entries()) {
    volumes.push({id:structure.id,type:structure.type,rects:[span],circular:false,bottom:Math.min(span.startHeight,span.endHeight),top:Math.max(span.startHeight,span.endHeight)+structure.height,profile:terrain});
    if (structure.type !== 'road') continue;
    if (span.kind !== 'surface' || span.startHeight > 0) {
     const lane = spans.filter(p => p.axis===span.axis && (p.axis==='x' ? p.y===span.y && p.d===span.d : p.x===span.x && p.w===span.w));
     const support: Rect[] = [...lane];
     const axis=span.axis, length=axis==='x'?'w':'d';
     // At a road end the base can extend onto the ground or an adjoining landing.
     // Limit the ground extension to the lane width so the sides stay unsupported.
     for(const [end,sign] of [[lane[0],-1],[lane[lane.length-1],1]] as const){
       const z=sign<0?end.startHeight:end.endHeight;
       if(z===0) support.push({...end,[axis]:sign<0?0:end[axis]+end[length],[length]:sign<0?end[axis]:(axis==='x'?board.width:board.depth)-end[axis]-end[length]});
       else {
         const edge=end[axis]+(sign>0?end[length]:0);
         for(const p of activeBoard.structures)if(p.type==='platform' && p.height===z){
           support.push(...absoluteRects(p).filter(r=>r[axis]<=edge && r[axis]+r[length]>=edge && (axis==='x'
             ? r.y<end.y+end.d && r.y+r.d>end.y : r.x<end.x+end.w && r.x+r.w>end.x)));
         }
       }
     }
     surfaces.push({id:`${structure.id}:${i}:${span.kind}`,ownerId:structure.id,rects:[span],z:span.startHeight,road:span,support});
    }
    if (terrain.bridge && span.startHeight===span.endHeight) surfaces.push({id:spans.length===1 ? `${structure.id}:bridge` : `${structure.id}:${i}:deck:bridge`,ownerId:structure.id,rects:[span],z:span.startHeight+structure.height});
   }
  } else if (structure.type !== 'building' && structure.type !== 'ruins') volumes.push({id: structure.id, type: structure.type, rects, circular: structure.type === 'woods', bottom: base, top, profile: clone(terrain)});
  if (structure.type === 'platform') surfaces.push({id: `${structure.id}:surface`, ownerId: structure.id, rects, z: top});
  if (structure.type === 'building' || structure.type === 'ruins') {
   const height = floorHeight(structure);
   for (let floor = 1; floor <= Math.max(1, structure.floors); floor += 1) surfaces.push({id: `${structure.id}:floor:${floor}`, ownerId: structure.id, rects, z: base + (floor - 1) * height});
   if (structure.type === 'building') surfaces.push({id: `${structure.id}:roof`, ownerId: structure.id, rects, z: top});
  }
  const solid = structure.type === 'building' || (terrain.blocksSight && !['woods', 'water', 'road', 'platform'].includes(structure.type));
  if (solid) {
   const levelCount = structure.type === 'building' || structure.type === 'ruins' ? Math.max(1, structure.floors) : 1, level = floorHeight(structure);
   for (let floor = 1; floor <= levelCount; floor += 1) for (const [index, edge] of edges(rects).entries()) walls.push({id: `${structure.id}:exterior:${floor}:${index}`, ownerId: structure.id, a: edge.a, b: edge.b, bottom: base + (floor - 1) * level, top: base + floor * level, openings: [], structureId: structure.id, floor, side: edge.side});
  }
  for (const element of elementsByParent.get(structure.id) ?? []) {
   if (destroyed(config, element.id)) continue;
   const level = floorHeight(structure), bottom = base + (element.floor - 1) * level;
   if (element.type === 'wall' && element.placement === 'interior') {
    const visible = visibleInteriorWall(structure,element);
    const x = visible.x + structure.x, y = visible.y + structure.y, horizontal = element.side === 'north' || element.side === 'south';
    const a = horizontal ? {x: x - visible.width / 2, y} : {x, y: y - visible.width / 2}, b = horizontal ? {x: x + visible.width / 2, y} : {x, y: y + visible.width / 2};
    walls.push({id: element.id, ownerId: structure.id, a, b, bottom, top: bottom + Math.min(2.7, level * 0.9), openings: [], structureId: structure.id, floor: element.floor, side: element.side});
   }
  }
 }
 for (const element of board.elements) {
  if (element.type === 'wall') continue;
 const parent = board.structures.find(structure => structure.id === element.parentId);
  if (!parent || destroyed(config, parent.id)) continue;
  // An access point is a semantic interaction/transition marker. It does not
  // cut a wall by itself; a doorway or an explicit AccessLink must authorize
  // the corresponding transition.
  if (element.type === 'access') continue;
  const candidates = walls.filter(wall => wall.structureId === parent.id && wall.floor === element.floor);
  const wall = lineForElement(element, parent, candidates);
  if (!wall) continue;
  const point = {x: element.x + parent.x, y: element.y + parent.y}, segment = pointAlong(wall.a, wall.b, point, element.width);
  const floorHeightValue = floorHeight(parent);
  const isDoor = element.type === 'doorway';
  const state = config.states[element.id];
  const passable = isDoor && (state?.destroyed === true || state?.enabled === false || (state?.open === true && state?.locked !== true));
  const openingHeight = isDoor ? Math.min(1.6, floorHeightValue * 0.8) : Math.min(0.65, floorHeightValue * 0.3);
  const openingBottom = isDoor ? wall.bottom : wall.bottom + floorHeightValue * 0.55 - openingHeight / 2;
  const openingTop = Math.min(wall.top, isDoor ? openingBottom + openingHeight : openingBottom + openingHeight);
  wall.openings.push({id: element.id, a: segment.a, b: segment.b, bottom: openingBottom, top: openingTop, passable});
 }
 const markerVolumes: SpatialVolume[] = board.markers.filter(marker => !destroyed(config, marker.id)).map(marker => ({id: marker.id, type: marker.type, rects: [{x: marker.x, y: marker.y, w: marker.w, d: marker.d}], circular: marker.type === 'objective', bottom: 0, top: 0.01, profile: clone(profile(config, marker.type, marker.id))}));
 return {surfaces, walls: walls.map(({structureId: _structureId, floor: _floor, side: _side, ...wall}) => wall), volumes: [...volumes, ...markerVolumes], links: clone(config.links)};
}
