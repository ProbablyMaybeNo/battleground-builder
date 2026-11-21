import {terrainSpans} from '../domain/terrainSurface';
import {type Board, bounds, elevation} from '../domain/model';
import {parseBoard} from '../domain/persistence';

export interface SceneEntity {
 id:string;
 position:{x:number;y:number;z:number};
 extents:{x:number;y:number;z:number};
 tags:string[];
 metadata:Record<string,unknown>;
}
export interface SimulationInput {
 schema:'nexus.simulation_input'; version:1;
 board:Board;
 scene:{
  schema:'wargame.scene';version:1;unit_system:'inches';handedness:'right';up_axis:'z';
  dimensions:{width:number;depth:number;height:number};
  terrain:SceneEntity[];units:SceneEntity[];spawn_zones:SceneEntity[];objectives:SceneEntity[];
 };
}

/** A read-only snapshot of the existing editor board, never a second editable board. */
export function simulationInput(source:Board):SimulationInput {
 const board=parseBoard(JSON.stringify(source));
 const terrain:SceneEntity[]=board.structures.map(s=>{
  const r=bounds(s);
  const spans=s.type==='road'||s.type==='water'?terrainSpans(board,s):undefined;
  const base=spans?Math.min(...spans.map(p=>Math.min(p.startHeight,p.endHeight))):elevation(board,s);
  const height=s.height+(spans?Math.max(...spans.map(p=>Math.max(p.startHeight,p.endHeight)))-base:0);
  return {id:s.id,position:{x:r.x+r.w/2,y:r.y+r.d/2,z:base+height/2},extents:{x:r.w,y:r.d,z:height},
   tags:['structure',s.type],metadata:{source:s,baseElevation:base,shape:s.type==='woods'?'circle':'rect_union',parts:s.parts,...(spans?{spans}:{})}};
 });
 for(const e of board.elements){
  const p=board.structures.find(s=>s.id===e.parentId)!;
  const floorHeight=p.height/p.floors, h=e.type==='window'?Math.min(.65,floorHeight*.3):e.type==='wall'?Math.min(2.7,floorHeight*.9):Math.min(1.6,floorHeight*.8);
  const horizontal=e.side==='north'||e.side==='south',thickness=e.type==='wall'?.22:.14;
  // Zero-thickness boundary apertures are represented by a narrow in-bounds envelope.
  const x=p.x+e.x,y=p.y+e.y;
  const w=horizontal?e.width:thickness,d=horizontal?thickness:e.width;
  terrain.push({id:e.id,position:{x:Math.max(w/2,Math.min(board.width-w/2,x)),y:Math.max(d/2,Math.min(board.depth-d/2,y)),z:elevation(board,p)+(e.floor-1)*floorHeight+(e.type==='window'?floorHeight*.55:h/2)},
   extents:{x:w,y:d,z:h},tags:['element',e.type],metadata:{source:e,anchor:{x,y},parentId:p.id,shape:'attached_element'}});
 }
 const marker=(m:Board['markers'][number]):SceneEntity=>({id:m.id,position:{x:m.x+m.w/2,y:m.y+m.d/2,z:.05},extents:{x:m.w,y:m.d,z:.1},tags:['marker',m.type],metadata:{source:m,shape:m.type==='objective'?'circle':'rectangle'}});
 return {schema:'nexus.simulation_input',version:1,board,scene:{schema:'wargame.scene',version:1,unit_system:'inches',handedness:'right',up_axis:'z',
  dimensions:{width:board.width,depth:board.depth,height:Math.max(12,...terrain.map(e=>e.position.z+e.extents.z/2+12))},
  terrain,units:[],spawn_zones:board.markers.filter(m=>m.type==='deployment').map(marker),objectives:board.markers.filter(m=>m.type!=='deployment').map(marker)}};
}
export function restoreSimulationBoard(input:SimulationInput):Board {
 if(input.schema!=='nexus.simulation_input'||input.version!==1)throw Error('Unsupported simulation snapshot.');
 return parseBoard(JSON.stringify(input.board));
}
