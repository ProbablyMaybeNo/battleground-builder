import type {Board} from '../domain/model';
import type {UnitPosition} from './deployment';
import type {SpatialConfig} from './spatialGeometry';

export interface ScenarioSpatialEffects {
  movementCostAdd:number;
  sightRangeMultiplier:number;
  hazards:Array<{id:string;markerId:string;movementCost:number;priority:number;stacking:'highest'|'additive'}>;
}

export function activeHazards(board:Board, effects:ScenarioSpatialEffects|undefined, position:UnitPosition) {
  if (!effects || Math.abs(position.z)>0.01) return [];
  const inside=effects.hazards.filter(hazard=>{
    const zone=board.markers.find(marker=>marker.id===hazard.markerId);
    return zone && position.x>zone.x && position.x<zone.x+zone.w && position.y>zone.y && position.y<zone.y+zone.d;
  }).sort((a,b)=>b.priority-a.priority || a.id.localeCompare(b.id));
  const highest=inside.find(hazard=>hazard.stacking==='highest');
  return inside.filter(hazard=>hazard.stacking==='additive'||hazard===highest);
}

/** Exact center-path partitions at zone edges, including thin zones between grid nodes. */
function partitions(board:Board, effects:ScenarioSpatialEffects, a:UnitPosition, b:UnitPosition):number[] {
  const values=new Set([0,1]);
  const split=(start:number,end:number,edge:number)=>{if(end!==start){const t=(edge-start)/(end-start);if(t>0&&t<1)values.add(t);}};
  for(const hazard of effects.hazards){const zone=board.markers.find(marker=>marker.id===hazard.markerId);if(!zone)continue;split(a.x,b.x,zone.x);split(a.x,b.x,zone.x+zone.w);split(a.y,b.y,zone.y);split(a.y,b.y,zone.y+zone.d);}
  split(a.z,b.z,-0.01);split(a.z,b.z,0.01);
  return [...values].sort((a,b)=>a-b);
}
const at=(a:UnitPosition,b:UnitPosition,t:number):UnitPosition=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});

export function scenarioPathEffects(board:Board, config:SpatialConfig, path:UnitPosition[]):{cost:number;entered:string[]} {
  const effects=config.scenario;
  if(!effects||path.length<2)return {cost:0,entered:[]};
  let cost=0,previous=new Set(activeHazards(board,effects,path[0]).map(hazard=>hazard.id));
  const entered=new Set<string>();
  const visit=(point:UnitPosition)=>{const live=activeHazards(board,effects,point);for(const hazard of live)if(!previous.has(hazard.id))entered.add(hazard.id);previous=new Set(live.map(hazard=>hazard.id));return live;};
  for(let index=1;index<path.length;index++){
    const a=path[index-1],b=path[index],dx=Math.abs(b.x-a.x),dy=Math.abs(b.y-a.y),dz=Math.abs(b.z-a.z);
    const distance=config.distance==='manhattan'?dx+dy+dz:config.distance==='chebyshev'?Math.max(dx,dy,dz):Math.hypot(dx,dy,dz);
    const cuts=partitions(board,effects,a,b);
    cost+=distance*effects.movementCostAdd;
    for(let i=1;i<cuts.length;i++){const hazards=visit(at(a,b,(cuts[i-1]+cuts[i])/2));cost+=distance*(cuts[i]-cuts[i-1])*hazards.reduce((sum,hazard)=>sum+hazard.movementCost,0);}
    visit(b);
  }
  return {cost,entered:[...entered]};
}
