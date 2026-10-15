import {useMemo} from 'react';
import {Edges} from '@react-three/drei';
import {buildSpatialGeometry,type SpatialConfig} from '../simulation/spatialGeometry';
import type {Board} from '../domain/model';

/** In battle view, render building and roofless ruin walls with authored apertures. */
export default function SpatialWalls({board,config,floors}:{board:Board;config:SpatialConfig;floors:Record<string,number>}){
 const walls=useMemo(()=>buildSpatialGeometry(board,config).walls.filter(w=>board.structures.some(s=>s.id===w.ownerId&&(s.type==='building'||s.type==='ruins'))),[board,config]);
 return <>{walls.flatMap(wall=>{
  const parent=board.structures.find(s=>s.id===wall.ownerId)!;
  const floorHeight=parent.height/parent.floors;
  const requested=floors[parent.id]??1;
  const level=board.structures.find(s=>s.id===wall.ownerId);
  if(!level)return [];
  // Exterior walls retain only the currently inspected floor, matching the editor cutaway.
  const base=walls.filter(w=>w.ownerId===wall.ownerId).reduce((z,w)=>Math.min(z,w.bottom),Infinity);
  if(wall.bottom<base+(requested-1)*floorHeight-.01||wall.bottom>=base+requested*floorHeight-.01)return [];
  const dx=wall.b.x-wall.a.x,dy=wall.b.y-wall.a.y,length=Math.hypot(dx,dy);if(length<=0)return [];
  const along=(p:{x:number;y:number})=>((p.x-wall.a.x)*dx+(p.y-wall.a.y)*dy)/length;
  const openings=wall.openings.map(o=>({start:Math.max(0,Math.min(along(o.a),along(o.b))),end:Math.min(length,Math.max(along(o.a),along(o.b))),bottom:o.bottom,top:o.top}));
  const xs=[...new Set([0,length,...openings.flatMap(o=>[o.start,o.end])])].sort((a,b)=>a-b),ys=[...new Set([wall.bottom,wall.top,...openings.flatMap(o=>[o.bottom,o.top])])].filter(y=>y>=wall.bottom&&y<=wall.top).sort((a,b)=>a-b);
  return xs.slice(1).flatMap((right,i)=>ys.slice(1).flatMap((top,j)=>{
   const left=xs[i],bottom=ys[j],x=(left+right)/2,z=(top+bottom)/2;
   if(openings.some(o=>x>o.start&&x<o.end&&z>o.bottom&&z<o.top))return [];
   return [<mesh key={`${wall.id}:${i}:${j}`} position={[wall.a.x+dx*x/length,z,wall.a.y+dy*x/length]} rotation={[0,-Math.atan2(dy,dx),0]}><boxGeometry args={[right-left,top-bottom,.12]}/><meshStandardMaterial color="#123237" transparent opacity={.7}/><Edges color={parent.color??board.types[parent.type].color}/></mesh>];
  }));
 })}</>;
}
