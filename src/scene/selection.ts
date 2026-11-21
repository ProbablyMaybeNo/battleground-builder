import {terrainSpans,spanHeight} from '../domain/terrainSurface';
import {elevation,type Board,type Rect} from '../domain/model';
type Point={x:number;y:number};
type Project=(x:number,y:number,z:number)=>Point;
function hull(points:Point[]):Point[]{
 const sorted=[...points].sort((a,b)=>a.x-b.x||a.y-b.y);
 const cross=(a:Point,b:Point,c:Point)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 const half=(ps:Point[])=>{const out:Point[]=[];for(const p of ps){while(out.length>1&&cross(out[out.length-2],out[out.length-1],p)<=0)out.pop();out.push(p);}return out;};
 return [...half(sorted).slice(0,-1),...half(sorted.reverse()).slice(0,-1)];
}
export function touchesSelection(points:Point[],r:Rect):boolean{
 const polygon=hull(points);if(polygon.length<3)return false;
 const box=[{x:r.x,y:r.y},{x:r.x+r.w,y:r.y},{x:r.x+r.w,y:r.y+r.d},{x:r.x,y:r.y+r.d}];
 const axes=[{x:1,y:0},{x:0,y:1},...polygon.map((a,i)=>{const b=polygon[(i+1)%polygon.length];return {x:-(b.y-a.y),y:b.x-a.x};})];
 return axes.every(axis=>{const a=polygon.map(p=>p.x*axis.x+p.y*axis.y),b=box.map(p=>p.x*axis.x+p.y*axis.y);return Math.max(...a)>=Math.min(...b)&&Math.max(...b)>=Math.min(...a);});
}
export function marqueeIds(board:Board,r:Rect,project:Project,cutaway?:{id:string;floor:number}):string[]{
 const circle=(x:number,z:number,radius:number,bottom:number,top:number)=>[bottom,top].flatMap(y=>Array.from({length:32},(_,i)=>project(x+Math.cos(i*Math.PI/16)*radius,y,z+Math.sin(i*Math.PI/16)*radius)));
 const prism=(x:number,z:number,w:number,d:number,bottom:number,top:number)=>[bottom,top].flatMap(y=>[x,x+w].flatMap(px=>[z,z+d].map(pz=>project(px,y,pz))));
 return [...board.structures.filter(s=>{
  if(s.type==='road'||s.type==='water')return terrainSpans(board,s).some(p=>{
   const points=[p.x,p.x+p.w].flatMap(x=>[p.y,p.y+p.d].flatMap(y=>{
    const z=spanHeight(p,x,y)+(s.type==='road'?.07:.03);
    return [project(x,z,y),project(x,z+s.height,y)];
   }));
   return touchesSelection(points,r);
  });
  const floor=cutaway?.id===s.id?Math.min(cutaway.floor,s.floors):undefined;
  const base=elevation(board,s);const bottom=base+(floor?(floor-1)*s.height/s.floors+.03:.03),top=floor?bottom+.06:base+s.height+.03;
  return s.parts.some(p=>touchesSelection(s.type==='woods'?circle(s.x+p.x+p.w/2,s.y+p.y+p.d/2,p.w/2,bottom,top):prism(s.x+p.x,s.y+p.y,p.w,p.d,bottom,top),r));
 }).map(s=>s.id),...board.markers.filter(m=>{
  if(m.type==='objective')return touchesSelection(circle(m.x+m.w/2,m.y+m.d/2,m.w/2,.08,.08),r);
  const zone=m.type==='deployment';return touchesSelection(prism(zone?m.x:m.x+m.w/2-.53,zone?m.y:m.y+m.d/2-.53,zone?m.w:1.06,zone?m.d:1.06,.08,zone?.11:m.type==='terminal'?1.28:.93),r);
 }).map(m=>m.id)];
}
