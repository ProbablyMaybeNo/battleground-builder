import {onSpan,spanCuts,spanHeight,type TerrainSpan} from '../domain/terrainSurface';
import {useMemo,useEffect} from 'react';
import {BufferGeometry,Float32BufferAttribute} from 'three';
import {type Structure,type Board,rects,intersects} from '../domain/model';
export default function TerrainMarkings({s,board,spans}:{s:Structure;board:Board;spans?:TerrainSpan[]}){
 const geometry=useMemo(()=>{const points:number[]=[];const line=(x:number,z:number,xx:number,zz:number)=>points.push(x,s.height+(s.type==='water'?.015:.045),z,xx,s.height+(s.type==='water'?.015:.045),zz);
 for(const p of s.parts){
  if(s.type==='road'){const horizontal=p.w>=p.d;for(let t=.6;t<(horizontal?p.w:p.d)-.2;t+=1.8){const end=Math.min(t+.8,(horizontal?p.w:p.d)-.2);line(p.x+(horizontal?t:p.w/2),p.y+(horizontal?p.d/2:t),p.x+(horizontal?end:p.w/2),p.y+(horizontal?p.d/2:end));}}
  if(s.type==='water'){
   // A low, pointed crest in a vertical plane, with long, gently sloping tails.
   const profile=[[0,0],[.16,0],[.4,.04],[.65,.12],[.82,.24],[.94,.4],[1.05,.25],[1.22,.14],[1.48,.06],[1.72,.015],[1.9,0]];
   const roads=board.structures.filter(a=>a.type==='road').flatMap(rects);
   for(let row=0,z=Math.min(.7,p.d/2);z<p.d-.1;row++,z+=2.2){
    for(let x=.15+(row%2)*Math.min(1.3,p.w/4);x<p.w-.35;x+=2.8){
     const scale=Math.min(1,(p.w-.15-x)/1.9);
     if(scale<.3)continue;
     const footprint={x:s.x+p.x+x,y:s.y+p.y+z-.05,w:1.9*scale,d:.1};
     if(roads.some(road=>intersects(footprint,road)))continue;
     for(let i=1;i<profile.length;i++){
      const a=profile[i-1],b=profile[i];
      points.push(p.x+x+a[0]*scale,s.height+.015+a[1]*scale,p.y+z,p.x+x+b[0]*scale,s.height+.015+b[1]*scale,p.y+z);
     }
    }
   }
  }
  if(s.type==='woods'){
   const r=p.w/2;
   // Two upright crowns keep the tree silhouette visible from either side of the board.
   const tree=(x:number,z:number,scale=1)=>{
    const base=s.height+.045, crown=base+.25*scale, tip=base+1.15*scale, half=.32*scale;
    const segment=(a:number[],b:number[])=>points.push(...a,...b);
    segment([x,base,z],[x,crown,z]);
    for(const [dx,dz] of [[half,0],[0,half]]){
     segment([x-dx,crown,z-dz],[x,tip,z]);
     segment([x,tip,z],[x+dx,crown,z+dz]);
     segment([x+dx,crown,z+dz],[x-dx,crown,z-dz]);
    }
   };
   if(r<1)tree(p.x+r,p.y+r,Math.min(1,r));
   else for(let z=.7;z<p.d;z+=1.5)for(let x=.7;x<p.w;x+=1.5)if(Math.hypot(x-r,z-r)<r-.45)tree(p.x+x,p.y+z);
  }
 }
 // Split painted lines at deck boundaries so dashes and waves follow the surface.
 const painted:number[]=[];
 if(spans)for(let i=0;i<points.length;i+=6){
   const [x,z,y,x2,z2,y2]=points.slice(i,i+6);
   const dx=x2-x,dy=y2-y;
   const ts=spanCuts(spans,{x:s.x+x,y:s.y+y},{x:s.x+x2,y:s.y+y2});
   for(let j=1;j<ts.length;j++){
     const mid=(ts[j-1]+ts[j])/2,px=s.x+x+dx*mid,py=s.y+y+dy*mid;
     const span=spans.find(p=>onSpan(p,px,py));
     if(span)for(const t of [ts[j-1],ts[j]]){
       const lx=x+dx*t,ly=y+dy*t;
       painted.push(lx,z+(z2-z)*t+spanHeight(span,s.x+lx,s.y+ly),ly);
     }
   }
 }
 return new BufferGeometry().setAttribute('position',new Float32BufferAttribute(spans?painted:points,3));},[s.parts,s.type,s.height,s.x,s.y,board.structures,spans]);useEffect(()=>()=>geometry.dispose(),[geometry]);return <lineSegments geometry={geometry}><lineBasicMaterial color={s.type==='water'?'#68dfed':s.type==='woods'?'#acf2c0':'#d6e3cf'} transparent opacity={.8}/></lineSegments>;
}
