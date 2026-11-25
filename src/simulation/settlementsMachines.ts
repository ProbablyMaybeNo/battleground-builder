import { bounds, elevation, inside, intersects, rects, visibleInteriorWall, type Board, type Element, type Marker, type Rect, type Structure } from '../domain/model';
import type { DeployedUnit, UnitPosition } from './deployment';
import { footprintBounds, footprintCoveredByRects, footprintOverlaps } from './footprint';
import { checkMovementPath, positionErrors } from './movement';
import type { SettlementsBattle } from './settlementsBattle';
import { buildSpatialGeometry, defaultSpatialConfig } from './spatialGeometry';
import { COMPACTOR, CRANE, terrainPosition, type MachineryHazard } from './settlementsTerrain';
import { clearTerrainRay } from './visibility';

const EPS = .001;
export type CraneOperation =
  | { operation: 'pickup' | 'drop' }
  | { operation: 'move'; destination: UnitPosition };

export interface MachinePlan {
  id: string;
  ownerId: typeof CRANE | typeof COMPACTOR;
  board: Board;
  active: boolean;
  hazards: Extract<MachineryHazard,{kind:'crush'}>[];
  description: string;
}

const base = (unit: DeployedUnit) => ({shape:unit.baseShape,width:unit.baseDiameter,depth:unit.baseDepth,facing:unit.facing});
const distance = (a:UnitPosition,b:UnitPosition) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const at = (marker:Marker,point:UnitPosition):Marker => ({...marker,x:point.x-marker.w/2,y:point.y-marker.d/2,elevation:point.z});

export function craneLinks(board:Board,crane:Marker) {
  const links=(crane.rulesLinks??[]).map(id=>board.markers.find(marker=>marker.id===id));
  const ends=links.filter((marker):marker is Marker=>marker?.type==='poi'&&!marker.rules).map(marker=>terrainPosition(board,marker));
  const cargo=links.filter((marker):marker is Marker=>marker?.type==='loot');
  if(ends.length!==2||cargo.length!==1||distance(ends[0],ends[1])<=EPS)return null;
  return {start:ends[0],end:ends[1],cargo:cargo[0]};
}

function crush(battle:SettlementsBattle,board:Board,area:Rect,z:number,clearance:number,movingWalls:readonly string[] = []):MachinePlan['hazards'] {
  const config=battle.setup.spatial??defaultSpatialConfig(board);
  const target={shape:'rectangle' as const,width:area.w,depth:area.d};
  const endangered=battle.setup.units.filter(unit=>unit.position&&Math.abs(unit.position.z-z)<EPS&&
    footprintOverlaps(base(unit),unit.position.x,unit.position.y,target,area.x+area.w/2,area.y+area.d/2));
  const candidates=endangered.map(unit=>{
    const state=battle.fighters[unit.id];
    if(state.holding||state.heldBy||state.carrying||state.carriedBy||state.entangledBy)throw Error('Record a table ruling for linked fighters in the machinery footprint.');
    const origin=unit.position!, footprint=footprintBounds(base(unit));
    const options=(margin:number)=>[
      {...origin,x:area.x-footprint.maxX-margin-EPS},
      {...origin,x:area.x+area.w-footprint.minX+margin+EPS},
      {...origin,y:area.y-footprint.maxY-margin-EPS},
      {...origin,y:area.y+area.d-footprint.minY+margin+EPS},
    ].sort((a,b)=>distance(a,origin)-distance(b,origin));
    return {unit,origin,options};
  });
  const affected=new Set(endangered.map(unit=>unit.id));
  const units=battle.setup.units.filter(unit=>!affected.has(unit.id));
  // Retracting walls can push fighters through the wall's former position.
  const routeBoard={...battle.setup.board,elements:battle.setup.board.elements.filter(element=>!movingWalls.includes(element.id))};
  const hazards:MachinePlan['hazards']=[];
  for(const {unit,origin,options} of candidates){
    const trialUnits=[...units,unit];
    const usable=(destination:UnitPosition)=>
      !positionErrors({...battle.setup,board,units:trialUnits},config,unit.id,destination).length&&
      Number.isFinite(checkMovementPath({...battle.setup,board:routeBoard,units:trialUnits},config,unit,[origin,destination]).cost);
    const escape=options(clearance).find(usable);
    const destination=escape??options(0).find(usable);
    if(!destination)throw Error('Choose an accessible edge for this Crush casualty at the table.');
    hazards.push({kind:'crush',actorId:unit.id,destination,...(!escape?{noEscape:true as const}:{})});
    units.push({...unit,position:destination});
  }
  return hazards;
}

export function planCrane(battle:SettlementsBattle,crane:Marker,operation?:CraneOperation):MachinePlan {
  const board=battle.setup.board, rig=craneLinks(board,crane);
  if(!rig)throw Error('Link two cable endpoints and one loot marker to the cargo crane.');
  if(!operation)throw Error('Choose a cargo crane operation.');
  const current=terrainPosition(board,crane),cargoPoint=terrainPosition(board,rig.cargo);
  const {start,end,cargo}=rig;
  const onCable=(point:UnitPosition)=>{
    const length=distance(start,end);
    const t=((point.x-start.x)*(end.x-start.x)+(point.y-start.y)*(end.y-start.y)+(point.z-start.z)*(end.z-start.z))/length**2;
    return t>=-EPS&&t<=1+EPS&&distance(point,{x:start.x+t*(end.x-start.x),y:start.y+t*(end.y-start.y),z:start.z+t*(end.z-start.z)})<=EPS;
  };
  if(!onCable(current))throw Error('Place the crane on its linked cable.');
  const loaded=!!battle.terrainActive[crane.id];
  if(loaded&&distance(current,cargoPoint)>EPS)throw Error('The held cargo must travel with the crane.');
  const config=battle.setup.spatial??defaultSpatialConfig(board);
  const replace=(nextCrane:Marker,nextCargo:Marker)=>({...board,markers:board.markers.map(marker=>marker.id===crane.id?nextCrane:marker.id===cargo.id?nextCargo:marker)});
  if(operation.operation==='move'){
    const next=operation.destination, length=distance(current,next), marker=at(crane,next), riding=at(cargo,next);
    if(!onCable(next)||!Number.isFinite(length)||length<=EPS||length>6+EPS||!inside(marker,board)||loaded&&!inside(riding,board))
      throw Error('Choose a position on the cable within 6 inches.');
    if(!clearTerrainRay(battle.setup,config,current,next))throw Error('The cable is obstructed.');
    return {id:crane.id,ownerId:CRANE,board:replace(marker,loaded?riding:cargo),active:loaded,hazards:[],description:`moves ${length.toFixed(2)}″ along`};
  }
  if(operation.operation==='pickup'){
    if(loaded||Math.hypot(current.x-cargoPoint.x,current.y-cargoPoint.y)>EPS||cargoPoint.z>=current.z-EPS||
      !clearTerrainRay(battle.setup,config,{...cargoPoint,z:cargoPoint.z+.08},current))
      throw Error('Move the empty crane above its linked cargo with a clear lift path.');
    return {id:crane.id,ownerId:CRANE,board:replace(crane,at(cargo,current)),active:true,hazards:[],description:'collects cargo with'};
  }
  if(!loaded)throw Error('Collect cargo before dropping it.');
  const cargoBase={shape:'rectangle' as const,width:cargo.w,depth:cargo.d,facing:0};
  const landing=buildSpatialGeometry(board,config).surfaces.filter(surface=>surface.z<current.z-EPS)
    .sort((a,b)=>b.z-a.z).find(surface=>footprintCoveredByRects(cargoBase,current.x,current.y,surface.rects));
  if(!landing||!clearTerrainRay(battle.setup,config,current,{...current,z:landing.z+.08}))throw Error('The cargo needs a clear drop to a supported footprint.');
  const rest=at(cargo,{...current,z:landing.z});
  if(board.structures.some(structure=>structure.type!=='platform'&&elevation(board,structure)<current.z-EPS&&
    elevation(board,structure)+structure.height>landing.z+EPS&&rects(structure).some(rect=>intersects(rest,rect))))
    throw Error('The cargo overlaps additional terrain. Record the landing as a table ruling.');
  return {id:crane.id,ownerId:CRANE,board:replace(crane,rest),active:false,
    hazards:crush(battle,board,rest,landing.z,1),description:'drops cargo from'};
}

export function compactorWalls(board:Board,room:Structure) {
  const walls=(room.rulesLinks??[]).map(id=>board.elements.find(element=>element.id===id));
  if(walls.length!==2||walls.some(wall=>!wall||wall.type!=='wall'||wall.placement!=='interior'||wall.parentId!==room.id||wall.floor!==1))return null;
  return walls.map(wall=>wall!) as [Element,Element];
}

export function planCompactor(battle:SettlementsBattle,room:Structure):MachinePlan {
  const board=battle.setup.board;
  const walls=compactorWalls(board,room), initial=compactorWalls(battle.start.board,room);
  if(room.type!=='building'||room.parts.length!==1||room.floors!==1||!walls||!initial)throw Error('Link two opposite interior walls in a single-storey rectangular building.');
  const area=bounds(room), [a,b]=initial.map(wall=>visibleInteriorWall(room,wall));
  const axis=a.side==='east'||a.side==='west'?'x':'y';
  const cross=axis==='x'?'y':'x';
  const length=axis==='x'?area.d:area.w;
  const low=Math.min(a[axis],b[axis]),high=Math.max(a[axis],b[axis]);
  const center=(low+high)/2;
  if((b.side==='east'||b.side==='west')!==(axis==='x')||high-low<=EPS||
    [a,b].some(wall=>wall.width<length-.601||Math.abs(room[cross]+wall[cross]-area[cross]-length/2)>EPS)||
    board.elements.some(element=>walls.some(wall=>element.wallId===wall.id)))throw Error('Use two parallel walls that span the enclosure without openings.');
  const closed=!!battle.terrainActive[room.id];
  const next={...board,elements:board.elements.map(element=>{
    const original=initial.find(wall=>wall.id===element.id);
    return original?{...element,[axis]:closed?original[axis]:center}:element;
  })};
  const sweep=axis==='x'?{...area,x:room.x+low,w:high-low}:{...area,y:room.y+low,d:high-low};
  if(board.structures.some(other=>other.id!==room.id&&rects(other).some(rect=>intersects(rect,sweep))))throw Error('Record the displaced scenery and casualties at the table.');
  const hazards=closed?[]:crush(battle,next,sweep,elevation(board,room),.12,walls.map(wall=>wall.id));
  if(closed){
    const config=battle.setup.spatial??defaultSpatialConfig(next);
    if(battle.setup.units.some(unit=>unit.position&&positionErrors({...battle.setup,board:next},config,unit.id,unit.position).length))
      throw Error('Clear the retracting walls before reopening the compactor.');
  }
  return {id:room.id,ownerId:COMPACTOR,board:next,active:!closed,hazards,description:closed?'reopens':'closes'};
}
