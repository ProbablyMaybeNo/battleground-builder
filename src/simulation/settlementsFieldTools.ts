import { elevation, makeStructure, placementError } from '../domain/model';
import type { DeployedUnit, UnitPosition } from './deployment';
import { footprintCoveredByRects, footprintDistance, footprintOverlapsStructure } from './footprint';
import { positionErrors } from './movement';
import type { SettlementsBattle } from './settlementsBattle';
import { buildSpatialGeometry, defaultSpatialConfig } from './spatialGeometry';
import { clearTerrainRay } from './visibility';

export const FOLDING_BARRICADE='V2-209';
export const CLIMBING_GEAR='V2-262';
const EPS=.001;
const thickness=.25;
const base=(unit:DeployedUnit)=>({shape:unit.baseShape,width:unit.baseDiameter,depth:unit.baseDepth,facing:unit.facing});

export function foldingBarricade(battle:SettlementsBattle,unit:DeployedUnit,start:UnitPosition,end:UnitPosition) {
  const board=battle.setup.board,spot=unit.position!, length=Math.hypot(end.x-start.x,end.y-start.y);
  if(![start.x,start.y,start.z,end.x,end.y,end.z].every(Number.isFinite)||Math.abs(start.z-spot.z)>EPS||Math.abs(end.z-spot.z)>EPS||
    length<.25||length>3+EPS||Math.abs(start.x-end.x)>EPS&&Math.abs(start.y-end.y)>EPS)throw Error('Place an axis-aligned barricade from ¼ to 3 inches long on the fighter’s level.');
  const horizontal=Math.abs(start.y-end.y)<=EPS;
  const area={x:Math.min(start.x,end.x)-(horizontal?0:thickness/2),y:Math.min(start.y,end.y)-(horizontal?thickness/2:0),
    w:horizontal?length:thickness,d:horizontal?thickness:length};
  const contact=footprintDistance(base(unit),spot.x,spot.y,{shape:'rectangle',width:area.w,depth:area.d},area.x+area.w/2,area.y+area.d/2);
  if(contact>.08)throw Error('Place the barricade in base contact.');
  const barrier={...makeStructure(board,'barrier',area),id:`folding-barricade-${battle.events.length+1}`,name:'Folding barricade',height:1,
    rules:{systemId:'settlements',cardId:FOLDING_BARRICADE}};
  const error=placementError(board,[barrier]);
  if(error)throw Error(error);
  if(Math.abs(elevation(board,barrier)-spot.z)>EPS)throw Error('The whole barricade needs a supported deck.');
  if(battle.setup.units.some(other=>other.position&&Math.abs(other.position.z-spot.z)<EPS&&footprintOverlapsStructure(base(other),other.position.x,other.position.y,barrier)))
    throw Error('Keep the deployed barricade clear of every base.');
  const geometry=battle.setup.spatial??defaultSpatialConfig(board);
  const next={board:{...board,structures:[...board.structures,barrier]},spatial:{...geometry,profiles:{...geometry.profiles,
    [barrier.id]:{...geometry.profiles.barrier,durability:0,cover:1}}}};
  if(battle.setup.units.some(other=>other.position&&positionErrors({...battle.setup,...next,units:[other]},next.spatial,other.id,other.position).length))
    throw Error('Leave enough clearance for the barricade’s thickness.');
  return next;
}

export function climbingLink(battle:SettlementsBattle,unit:DeployedUnit,to:UnitPosition) {
  const from=unit.position!, board=battle.setup.board, config=battle.setup.spatial??defaultSpatialConfig(board);
  if(positionErrors(battle.setup,config,unit.id,to).length||to.z<=from.z+EPS)throw Error('Choose a clear higher ledge that supports the whole base.');
  const geometry=buildSpatialGeometry(board,config);
  const ledge=geometry.surfaces.find(surface=>Math.abs(surface.z-to.z)<=EPS&&footprintCoveredByRects(base(unit),to.x,to.y,surface.rects));
  const structure=board.structures.find(item=>item.id===ledge?.ownerId);
  const baseHeight=structure?elevation(board,structure):NaN;
  if(!structure||structure.type!=='platform'&&structure.type!=='building'||Math.abs(baseHeight-from.z)>EPS||to.z>baseHeight+structure.height/structure.floors+EPS)
    throw Error('Climbing gear reaches one storey above its entry surface.');
  const cost=Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z);
  if(cost>unit.stats.move+EPS||!clearTerrainRay(battle.setup,config,from,to))throw Error('Set the ladder against a nearby ledge with a clear route.');
  return {...config,links:[...config.links,{id:`settlements-ladder-${battle.events.length+1}`,name:`Climbing gear · ${structure.name}`,from,to,cost,enabled:true}]};
}
