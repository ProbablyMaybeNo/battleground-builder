import {previewMovement} from './movement';
import {defaultSpatialConfig} from './spatialGeometry';
import type {BattleRuntime} from './battleRuntimeTypes';
import type {UnitPosition} from './deployment';
const d=(a:UnitPosition,b:UnitPosition)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const key=(p:UnitPosition)=>`${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}`;
const cache=new WeakMap<BattleRuntime,Map<string,UnitPosition|null>>();

/** Deterministic bounded A*; movement legality and link costs come from the existing geometry engine. */
export function routeDestination(r:BattleRuntime,actorId:string):UnitPosition|null{
  let saved=cache.get(r);if(!saved){saved=new Map();cache.set(r,saved);}if(saved.has(actorId))return saved.get(actorId)!;
  const actor=r.setup.units.find(u=>u.id===actorId)!;if(!actor.position)return null;
  const goals=(r.phase2?.configuration.objectives??[]).flatMap(o=>{
    const live=r.phase2!.objectives[o.id];if(live?.deliveredBy)return [];
    const marker=r.setup.board.markers.find(m=>m.id===(live?.carrierId===actorId?o.deliveryMarkerId:o.markerId));
    return marker?[{x:marker.x+marker.w/2,y:marker.y+marker.d/2,z:0}]:[];
  });
  if(!r.phase2&&r.rules.objectiveId){const m=r.setup.board.markers.find(m=>m.id===r.rules.objectiveId);if(m)goals.push({x:m.x+m.w/2,y:m.y+m.d/2,z:0});}
  if(!goals.length)for(const enemy of r.setup.units)if(enemy.position&&enemy.teamId!==actor.teamId&&!r.eliminated.includes(enemy.id))goals.push(enemy.position);
  const start=actor.position,heuristic=(p:UnitPosition)=>goals.length?Math.min(...goals.map(g=>d(p,g))):0;
  if(!goals.length||heuristic(start)<=1.5){saved.set(actorId,null);return null;}
  const base=r.setup.spatial??defaultSpatialConfig(r.setup.board),budget=r.rules.movementStatId?actor.stats[r.rules.movementStatId]??r.rules.moveAllowance:r.rules.moveAllowance;
  type Node={p:UnitPosition;g:number;path:UnitPosition[]};
  const open:Node[]=[{p:start,g:0,path:[]}],costs=new Map([[key(start),0]]);let result:Node|undefined;
  for(let visited=0;open.length&&visited<256;visited++){
    open.sort((a,b)=>a.g+heuristic(a.p)-b.g-heuristic(b.p)||key(a.p).localeCompare(key(b.p)));
    const node=open.shift()!;if(heuristic(node.p)<=1.5){result=node;break;}
    const destinations:UnitPosition[]=[];
    for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]])destinations.push({x:node.p.x+x,y:node.p.y+y,z:node.p.z});
    for(const link of base.links)if(link.enabled){if(d(node.p,link.from)<1.1)destinations.push(link.to);if(d(node.p,link.to)<1.1)destinations.push(link.from);}
    const setup={...r.setup,units:r.setup.units.map(u=>u.id===actorId?{...u,position:node.p}:u)};
    for(const end of destinations){
      if(end.x<0||end.y<0||end.x>r.setup.board.width||end.y>r.setup.board.depth)continue;
      const previous=costs.get(key(end));if(previous!==undefined&&previous<=node.g+d(node.p,end))continue;
      const preview=previewMovement(setup,{...base,budget:Math.max(0,budget)},actorId,end);
      if(!preview.legal)continue;const g=node.g+preview.cost;if(previous!==undefined&&previous<=g)continue;
      costs.set(key(end),g);open.push({p:end,g,path:[...node.path,end]});
    }
  }
  let destination:UnitPosition|null=null;
  if(result)for(const end of result.path)if(previewMovement(r.setup,{...base,budget:Math.max(0,budget)},actorId,end).legal)destination=end;else break;
  saved.set(actorId,destination);return destination;
}
export function isRouteDestination(r:BattleRuntime,id:string,p:UnitPosition){const route=cache.get(r)?.get(id);return !!route&&key(route)===key(p);}
