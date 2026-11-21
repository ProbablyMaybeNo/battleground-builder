import {onSpan,spanHeight,terrainSpans} from '../domain/terrainSurface';
import {useMemo,useRef} from 'react';
import {Html,Line} from '@react-three/drei';
import {useFrame,useThree} from '@react-three/fiber';
import {Vector3} from 'three';
import {useEditor} from '../state/editor';
import {useDisplay} from '../state/display';
import {bounds,exteriorEdges,elevation} from '../domain/model';
export default function SelectionGuides(){
 const selected=useEditor(s=>s.selected),board=useEditor(s=>s.board),guides=useDisplay(s=>s.guides);
 const s=selected.length===1?board.structures.find(s=>s.id===selected[0]):undefined;
 const {camera,gl}=useThree();const path=useRef<SVGPathElement>(null);const dot=useRef<SVGCircleElement>(null);
 const base=useMemo(()=>{
   if(!s)return 0;
   if(s.type==='road'||s.type==='water'){
     const r=bounds(s),x=r.x+r.w/2,y=r.y+r.d/2;
     const span=terrainSpans(board,s).find(p=>onSpan(p,x,y));
     if(span)return spanHeight(span,x,y);
   }
   return elevation(board,s);
 },[s,board]);
 const point=useMemo(()=>new Vector3(),[]);
 useFrame(()=>{if(!path.current||!dot.current||!s)return;const panel=document.querySelector('.inspector');if(!panel)return;const b=bounds(s),rect=gl.domElement.getBoundingClientRect(),p=panel.getBoundingClientRect();point.set(b.x+b.w/2,s.height+base+.05,b.y+b.d/2).project(camera);const x=(point.x+1)*rect.width/2,y=(1-point.y)*rect.height/2,tx=p.left-rect.left,ty=p.top-rect.top+30;const visible=point.z>=-1&&point.z<=1&&x>=0&&x<tx-15&&y>=0&&y<rect.height;path.current.style.visibility=dot.current.style.visibility=visible?'visible':'hidden';path.current.setAttribute('d',`M ${x} ${y} L ${x} ${ty+24} L ${tx-24} ${ty} L ${tx} ${ty}`);dot.current.setAttribute('cx',String(x));dot.current.setAttribute('cy',String(y));});
 if(!s)return null;const b=bounds(s),y=.15;
 return <><Html fullscreen calculatePosition={(_o,_c,size)=>[size.width/2,size.height/2]} zIndexRange={[2,0]} style={{pointerEvents:'none'}}><svg className="inspector-leader" width="100%" height="100%" aria-hidden="true"><path ref={path} fill="none"/><circle ref={dot} r="4"/></svg></Html>{guides&&<group position={[0,base,0]}><Line points={[[b.x,y,b.y+b.d+1],[b.x+b.w,y,b.y+b.d+1]]} color="#f1d873"/><Line points={[[b.x-1,y,b.y],[b.x-1,y,b.y+b.d]]} color="#f1d873"/><Line points={[[b.x-1,y,b.y],[b.x-1,s.height,b.y]]} color="#acf2c0"/>{[0,b.w].map(v=><Line key={`w${v}`} points={[[b.x+v,y,b.y+b.d+.6],[b.x+v,y,b.y+b.d+1.4]]} color="#f1d873"/>)}{[0,b.d].map(v=><Line key={`d${v}`} points={[[b.x-1.4,y,b.y+v],[b.x-.6,y,b.y+v]]} color="#f1d873"/>)}<Html position={[b.x+b.w/2,y,b.y+b.d+1.8]} center style={{pointerEvents:'none'}}><span className="measurement">W {b.w} IN</span></Html><Html position={[b.x-2,y,b.y+b.d/2]} center style={{pointerEvents:'none'}}><span className="measurement">D {b.d} IN</span></Html><Html position={[b.x-1,s.height+.5,b.y]} center style={{pointerEvents:'none'}}><span className="measurement">H {s.height} IN · X {b.x} Y {b.y}</span></Html>{Array.from({length:Math.max(0,Math.ceil(s.height)-1)},(_,i)=>i+1).flatMap(h=>exteriorEdges(s).map((e,i)=><Line key={`${h}-${i}`} points={[[s.x+e.x,h,s.y+e.y],[s.x+e.x+(e.side==='north'||e.side==='south'?e.length:0),h,s.y+e.y+(e.side==='east'||e.side==='west'?e.length:0)]]} color="#acf2c0" transparent opacity={.45} dashed dashSize={.15} gapSize={.12}/>))}</group>}</>;
}
