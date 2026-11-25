import { bounds, elevation, placementError, rects, supportedBy, type Board, type Element, type Marker, type Structure } from '../domain/model';
import type { UnitPosition, DeployedUnit } from './deployment';
import { defaultSpatialConfig, type SpatialConfig } from './spatialGeometry';
import type { SettlementsBattle } from './settlementsBattle';
import { positionErrors } from './movement';
import { footprintOverlapsStructure } from './footprint';

type ObjectRecord = Structure | Element | Marker;
export type MachineryHazard =
  | { kind: 'fall'; actorId: string; destination: UnitPosition; height: number }
  | { kind: 'crush'; actorId: string; destination: UnitPosition; noEscape?: true };
const DOORS = new Set(['V2-181', 'V2-182']);
export const MOVING_TERRAIN = new Set(['V2-183','V2-185','V2-188','V2-190']);
export const RETRACTABLE = new Set(['V2-184','V2-186']);
export const JUNCTION_BOX = 'V2-198';
export const SERVICE_HATCH = 'V2-199';
export const CONVEYOR = 'V2-195';
export const CRANE = 'V2-187';
export const COMPACTOR = 'V2-196';
export const GUIDED_TERRAIN = new Set([...DOORS, ...MOVING_TERRAIN, ...RETRACTABLE, 'V2-191', 'V2-192', CRANE, CONVEYOR, COMPACTOR, 'V2-197', JUNCTION_BOX, SERVICE_HATCH, 'V2-200']);

export function boardFeature(board: Board, id: string) {
  return [...board.elements, ...board.structures, ...board.markers].find(object => object.id === id);
}

export function terrainPosition(board: Board, object: ObjectRecord): UnitPosition {
  if ('parts' in object) {
    const area = bounds(object);
    return { x: area.x + area.w / 2, y: area.y + area.d / 2, z: elevation(board, object) };
  }
  if ('parentId' in object) {
    const parent = board.structures.find(item => item.id === object.parentId)!;
    return { x: parent.x + object.x, y: parent.y + object.y, z: elevation(board, parent) + (object.floor - 1) * parent.height / parent.floors };
  }
  return { x: object.x + object.w / 2, y: object.y + object.d / 2, z: object.elevation ?? 0 };
}

export function inContact(board: Board, unit: DeployedUnit, object: ObjectRecord) {
  if (!unit.position) return false;
  const center = terrainPosition(board, object);
  const areas = 'parts' in object ? rects(object) : 'parentId' in object ? [{ x: center.x - (['north', 'south'].includes(object.side) ? object.width / 2 : 0),
    y: center.y - (['east', 'west'].includes(object.side) ? object.width / 2 : 0), w: ['north', 'south'].includes(object.side) ? object.width : 0,
    d: ['east', 'west'].includes(object.side) ? object.width : 0 }] : [object];
  return Math.abs(center.z - unit.position.z) < .001 && areas.some(area => {
    const dx = Math.max(0, area.x - unit.position!.x, unit.position!.x - area.x - area.w);
    const dy = Math.max(0, area.y - unit.position!.y, unit.position!.y - area.y - area.d);
    return Math.hypot(dx, dy) <= unit.baseDiameter / 2 + .015;
  });
}

export function terrainControlLimits(control:Marker) {
  if(control.rules?.systemId==='settlements'&&control.rules.cardId===SERVICE_HATCH)return {count:2,range:3};
  return control.rules?.systemId==='settlements'&&control.rules.cardId===JUNCTION_BOX?{count:2,range:12}:{count:3,range:18};
}

export function hatchEnds(board:Board,hatch:Marker) {
  const markers=(hatch.rulesLinks??[]).map(id=>board.markers.find(marker=>marker.id===id));
  if(markers.length!==2||markers.some(marker=>!marker||marker.type!=='poi'||marker.rules)||markers[0]?.id===markers[1]?.id)return null;
  const start=terrainPosition(board,markers[0]!),end=terrainPosition(board,markers[1]!);
  const length=Math.hypot(start.x-end.x,start.y-end.y);
  if(length<=.001||length>3.001)return null;
  const center=terrainPosition(board,hatch),dx=end.x-start.x,dy=end.y-start.y;
  const t=((center.x-start.x)*dx+(center.y-start.y)*dy)/(length*length);
  if(t<=0||t>=1||Math.hypot(center.x-start.x-dx*t,center.y-start.y-dy*t)>.25)return null;
  return {start,end,length};
}

export function terrainControls(board: Board, control: Marker) {
  const origin = terrainPosition(board, control), {range}=terrainControlLimits(control);
  return (control.rulesLinks ?? []).flatMap(id => {
    const feature = boardFeature(board, id);
    if (!feature?.rules || feature.rules.systemId!=='settlements'||feature.type === 'terminal'||feature.id===control.id) return [];
    if(control.rules?.cardId===JUNCTION_BOX&&feature.rules.cardId===JUNCTION_BOX)return [];
    const point = terrainPosition(board, feature);
    return Math.hypot(point.x - origin.x, point.y - origin.y, point.z - origin.z) <= range ? [feature] : [];
  });
}

function overlaps(unit:DeployedUnit, structure:Structure){
  return !!unit.position&&footprintOverlapsStructure({shape:unit.baseShape,width:unit.baseDiameter,depth:unit.baseDepth,facing:unit.facing},unit.position.x,unit.position.y,structure);
}

function shiftStructure(battle:SettlementsBattle, object:Structure, owner:string, nextPosition:UnitPosition){
  const board=battle.setup.board;
  const before=terrainPosition(board,object);
  const dx=nextPosition.x-before.x,dy=nextPosition.y-before.y,dz=nextPosition.z-elevation(board,object)-object.height;
  const max=owner==='V2-185'?4:6;
  const vertical=owner==='V2-183'||owner==='V2-188';
  if(vertical&&object.type!=='platform')throw Error('Bind a lift or hoist to a Builder platform.');
  if (owner==='V2-185'&&object.type!=='platform')throw Error('Bind a walkway to a Builder platform.');
  if(owner==='V2-183'&&(Math.abs(dx)>.001||Math.abs(dy)>.001))throw Error('A lift moves vertically.');
  if(!vertical&&Math.abs(dz)>.001)throw Error('This supported track keeps the feature on its current level.');
  const amount=Math.hypot(dx,dy,dz);
  if(!Number.isFinite(amount)||amount<=.001||amount>max+.001||object.height+dz<.25||object.height+dz>36)throw Error(`Choose a legal track endpoint within ${max} inches.`);
  const attached=board.structures.filter(structure=>structure.id!==object.id&&object.type==='platform'&&supportedBy(structure,object));
  if(attached.length)throw Error('A platform with built-on structures requires table adjudication for this operation.');
  const riders=battle.setup.units.filter(unit=>unit.position&&Math.abs(unit.position.z-elevation(board,object)-object.height)<.001&&overlaps(unit,object));
  if(riders.some(unit=>{
    const state=battle.fighters[unit.id],partner=state.holding??state.heldBy;
    return partner&&!riders.some(rider=>rider.id===partner);
  }))throw Error('Resolve machinery movement that separates a grappled pair at the table.');
  const steps=Math.max(1,Math.ceil(amount*4));
  for(let i=1;i<=steps;i++){
    const t=i/steps, moving={...object,x:object.x+dx*t,y:object.y+dy*t,height:object.height+dz*t};
    const issue=placementError(board,[moving]);
    if(issue)throw Error(issue);
    if(battle.setup.units.some(unit=>unit.position&&!riders.includes(unit)&&overlaps(unit,moving)&&unit.position.z<elevation(board,moving)+moving.height))throw Error('The track is occupied. Resolve the feature’s escape or Displace rule at the table.');
  }
  const moved={...object,x:object.x+dx,y:object.y+dy,height:object.height+dz};
  battle.setup.board={...board,structures:board.structures.map(structure=>structure.id===object.id?moved:structure)};
  for(const unit of riders)unit.position={x:unit.position!.x+dx,y:unit.position!.y+dy,z:unit.position!.z+dz};
  const config=battle.setup.spatial??defaultSpatialConfig(battle.setup.board);
  for(const rider of riders){const issue=positionErrors(battle.setup,config,rider.id,rider.position!);if(issue.length)throw Error(issue.join(' '));}
  return `moves ${amount.toFixed(2)}″ with ${riders.length} riders on`;
}

export function operateTerrain(battle: SettlementsBattle, object: ObjectRecord, destination?:UnitPosition) {
  const board = battle.setup.board;
  const owner = object.rules?.systemId === 'settlements' ? object.rules.cardId : undefined;
  const spatial = battle.setup.spatial ??= defaultSpatialConfig(board);
  if (!owner || !GUIDED_TERRAIN.has(owner)) throw Error('This profile requires table adjudication in this build.');
  if(MOVING_TERRAIN.has(owner)){
    if(!('parts' in object)||!destination)throw Error('Choose a compatible structure and provide the declared track endpoint.');
    return shiftStructure(battle,object,owner,destination);
  }
  if(RETRACTABLE.has(owner)){
    if(!('parts' in object)||object.type!=='platform')throw Error('Bind this cover or bridge to a platform.');
    const area=bounds(object);
    if(owner==='V2-186'&&Math.max(area.w,area.d)>3.001)throw Error('A pit or vat cover may span up to 3 inches.');
    const isOpen=spatial.states[object.id]?.enabled===false;
    if(battle.setup.units.some(unit=>unit.position&&overlaps(unit,object)&&(isOpen||Math.abs(unit.position.z-object.height)<.001)))throw Error('Resolve escape, Fall or Displace before moving an occupied bridge or cover.');
    spatial.states[object.id]={...spatial.states[object.id],enabled:isOpen};
    return isOpen?'extends':'retracts';
  }
  if (DOORS.has(owner)) {
    if (object.type !== 'doorway' || !('parentId' in object)) throw Error('Attach the door profile to a doorway element.');
    const before = spatial.states[object.id] ?? {};
    if (before.destroyed || before.locked) throw Error('This entrance is destroyed or locked.');
    if (before.open && battle.setup.units.some(unit => unit.position && battle.fighters[unit.id].health !== 'down' && inContact(board, unit, object))) {
      throw Error('Closing across an occupied doorway needs the profile’s Displace procedure.');
    }
    spatial.states[object.id] = { ...before, open: !before.open };
    return before.open ? 'closed' : 'opened';
  }
  if (!('w' in object)) throw Error('Attach this terrain profile to a marker to define its control and zone.');
  if(owner===JUNCTION_BOX){
    const links=terrainControls(board,object);
    if(!links.length||links.length>2||links.length!==object.rulesLinks?.length)throw Error('Link one or two electronic features within 12 inches to this Junction box.');
    const powered=battle.terrainPower[object.id]===false;
    battle.terrainPower[object.id]=powered;
    for(const link of links){
      battle.terrainPower[link.id]=powered;
      if('w'in link)setTerrainMarkerActive(battle,link,!!battle.terrainActive[link.id]);
    }
    return `${powered?'restores':'cuts'} power to ${links.map(link=>link.name).join(' and ')} via`;
  }
  if(owner===SERVICE_HATCH&&!hatchEnds(board,object))throw Error('Link two passage ends no more than 3 inches apart, with the Service hatch between them.');
  const enabled = !battle.terrainActive[object.id];
  setTerrainMarkerActive(battle,object,enabled);
  if(owner===SERVICE_HATCH)return enabled?'opens':'closes';
  return enabled ? 'activated' : 'deactivated';
}

export function setTerrainMarkerActive(battle:SettlementsBattle,marker:Marker,enabled:boolean) {
  const owner=marker.rules?.cardId,point=terrainPosition(battle.setup.board,marker);
  battle.terrainActive[marker.id] = enabled;
  const powered=enabled&&battle.terrainPower[marker.id]!==false;
  if (owner==='V2-192') {
    battle.smoke=battle.smoke.filter(screen=>screen.id!==`vent:${marker.id}`);
    if(powered)battle.smoke.push({id:`vent:${marker.id}`,x:point.x,y:point.y,diameter:3,expires:1000});
  }
  if (powered && (owner === 'V2-191' || owner === 'V2-200')) {
    for (const unit of battle.setup.units) if (unit.position && Math.hypot(unit.position.x - point.x, unit.position.y - point.y, unit.position.z - point.z) <= 3) battle.fighters[unit.id].hidden = false;
  }
}

export function lit(battle: SettlementsBattle, position: UnitPosition) {
  return battle.setup.board.markers.some(marker => marker.rules?.systemId === 'settlements' && marker.rules.cardId === 'V2-191' &&
    battle.terrainActive[marker.id] && battle.terrainPower[marker.id]!==false && Math.hypot(position.x - marker.x - marker.w / 2, position.y - marker.y - marker.d / 2, position.z) <= 3);
}

export function terrainForMovement(battle: SettlementsBattle, config: SpatialConfig) {
  const flood = battle.setup.board.markers.filter(marker => marker.rules?.systemId === 'settlements' && marker.rules.cardId === 'V2-197' && battle.terrainActive[marker.id]);
  if (!flood.length) return config;
  const current = config.scenario ?? { movementCostAdd: 0, sightRangeMultiplier: 1, hazards: [] };
  config.scenario = { ...current, hazards: [...current.hazards, ...flood.map(marker => ({id: marker.id, markerId: marker.id, movementCost: 1, priority: 10, stacking: 'highest' as const}))] };
  return config;
}
