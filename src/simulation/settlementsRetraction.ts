import { bounds, supportedBy, type Structure } from '../domain/model';
import type { DeployedUnit, UnitPosition } from './deployment';
import { footprintCoveredByRects, footprintOverlapsStructure } from './footprint';
import { positionErrors } from './movement';
import type { SettlementsBattle } from './settlementsBattle';
import { buildSpatialGeometry, defaultSpatialConfig } from './spatialGeometry';
import { clearTerrainRay } from './visibility';
import { terrainPosition, type MachineryHazard } from './settlementsTerrain';

type Fall = Extract<MachineryHazard,{kind:'fall'}>;
export interface RetractionPlan {
  featureId: string;
  ownerId: string;
  exits: { id:string; name:string; position:UnitPosition }[];
  riders: { fall:Fall; canRoll:boolean; exitIds:string[] }[];
}

const EPS = 1e-5;

function base(unit:DeployedUnit) {
  return {shape:unit.baseShape,width:unit.baseDiameter,depth:unit.baseDepth,facing:unit.facing};
}

export function retractedSpatial(battle:SettlementsBattle,id:string) {
  const spatial=battle.setup.spatial??defaultSpatialConfig(battle.setup.board);
  return {...spatial,states:{...spatial.states,[id]:{...spatial.states[id],enabled:false}}};
}

export function planRetraction(battle:SettlementsBattle,feature:Structure):RetractionPlan|null {
  if(battle.setup.spatial?.states[feature.id]?.enabled===false||feature.type!=='platform')return null;
  const board=battle.setup.board;
  const occupants=battle.setup.units.filter(unit=>unit.position&&Math.abs(unit.position.z-feature.height)<EPS&&
    footprintOverlapsStructure(base(unit),unit.position.x,unit.position.y,feature));
  if(!occupants.length)return null;
  if(feature.parts.length!==1)throw Error('Bind the retractable cover to one rectangular footprint before resolving rider escapes.');
  if(occupants.some(unit=>{
    const state=battle.fighters[unit.id];return state.holding||state.heldBy||state.carrying||state.capturedBy;
  })||board.structures.some(item=>item.id!==feature.id&&supportedBy(item,feature)))throw Error('Resolve attached fighters or objects on a retracting surface at the table.');

  const ownerId=feature.rules!.cardId;
  const area=bounds(feature);
  if(ownerId==='V2-186'&&Math.max(area.w,area.d)>3+EPS)throw Error('A pit or vat cover may span up to 3 inches.');
  const isConscious=(unit:DeployedUnit)=>['standing','pinned'].includes(battle.fighters[unit.id].health);
  const consciousRiders=occupants.filter(isConscious);
  if(consciousRiders.length>2)throw Error('This occupied surface needs separate clear exit positions for all riders. Resolve crowded escape regions at the table.');
  const exits=(feature.rulesLinks??[]).flatMap(id=>{
    const marker=board.markers.find(item=>item.id===id&&item.type==='poi'&&Math.abs((item.elevation??0)-feature.height)<EPS);
    return marker?[{id:marker.id,name:marker.name,position:terrainPosition(board,marker)}]:[];
  });
  if(consciousRiders.length){
    const opposite=(axis:'x'|'y',size:number)=>exits.length===2&&exits.some(exit=>exit.position[axis]<area[axis])&&exits.some(exit=>exit.position[axis]>area[axis]+size);
    if(!opposite('x',area.w)&&!opposite('y',area.d))throw Error('Link two elevated Point of Interest markers at opposite ends of the retractable surface.');
  }

  const config=retractedSpatial(battle,feature.id);
  const surfaces=buildSpatialGeometry(board,config).surfaces.sort((a,b)=>b.z-a.z);
  const occupantIds=new Set(occupants.map(unit=>unit.id));
  const stationary=battle.setup.units.filter(unit=>!occupantIds.has(unit.id));
  const riders=occupants.map(unit=>{
    const origin=unit.position!;
    const setup={...battle.setup,units:[...stationary,unit]};
    const landing=surfaces.find(surface=>surface.z<origin.z-EPS&&footprintCoveredByRects(base(unit),origin.x,origin.y,surface.rects));
    if(!landing)throw Error('Every rider needs a supported landing below the retractable surface.');
    const destination={...origin,z:landing.z};
    if(positionErrors(setup,config,unit.id,destination).length||!clearTerrainRay(setup,config,{...origin,z:origin.z+.08},{...destination,z:destination.z+.08}))throw Error('A possible fall landing is occupied or obstructed. Resolve that landing at the table.');
    const canRoll=isConscious(unit);
    const exitIds=canRoll?exits.filter(exit=>!positionErrors(setup,config,unit.id,exit.position).length).map(exit=>exit.id):[];
    if(canRoll&&!exitIds.length)throw Error('A rider has no safe escape position at either marked end.');
    const fall:Fall={kind:'fall',actorId:unit.id,destination,height:origin.z-landing.z};
    return {fall,canRoll,exitIds};
  });
  const possible=riders.filter(rider=>rider.canRoll);
  if(possible.length===2&&!possible[0].exitIds.some(a=>possible[1].exitIds.some(b=>b!==a)))throw Error('The riders need two separate legal exit positions.');
  // Validate every possible fall destination together before committing the operation.
  const fallen=occupants.map(unit=>({...unit,position:riders.find(rider=>rider.fall.actorId===unit.id)!.fall.destination}));
  const allFalls={...battle.setup,units:[...stationary,...fallen]};
  if(fallen.some(unit=>positionErrors(allFalls,config,unit.id,unit.position).length))throw Error('Riders have overlapping fall landings. Resolve this configuration at the table.');
  return {featureId:feature.id,ownerId,exits,riders};
}
