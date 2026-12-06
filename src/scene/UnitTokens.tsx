import {Edges,Html,Line} from '@react-three/drei';
import type {UnitInstance} from '../simulation/content';
import {useLayoutEffect,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import type {Group} from 'three';
import {MOTION_MS,pointAlongPath,type BattleVisual} from '../state/battleVisuals';
import {markerText, type RingStyle} from '../simulation/battleSetupFlow';

export interface TokenPosition {x:number;y:number;z:number}

function ringPoints(radius:number, segments=40): [number,number,number][] {
 return Array.from({length:segments+1},(_,index)=>{
  const angle=index/segments*Math.PI*2;
  return [Math.cos(angle)*radius,.04,Math.sin(angle)*radius];
 });
}

/** Roster ring in a fixed light ink so the pattern, not a new colour, tells rosters apart. The facing cone stays at the front; the number sits up and back. */
function TokenRing({radius,ring}:{radius:number;ring:RingStyle}) {
 const ink='#f4f5ef';
 const outer=ringPoints(radius);
 if(ring==='double') return <>
  <Line points={outer} color={ink} lineWidth={2}/>
  <Line points={ringPoints(radius+0.14)} color={ink} lineWidth={2}/>
 </>;
 const dashed=ring==='dashed'||ring==='dotted';
 return <Line points={outer} color={ink} lineWidth={2} dashed={dashed} dashSize={ring==='dotted' ? .06 : .16} gapSize={ring==='dotted' ? .1 : .1}/>;
}

export function UnitToken({unit,position,selected=false,preview=false,invalid=false,motion,ring,badge,rosterColor}:{unit:UnitInstance;position:TokenPosition;selected?:boolean;preview?:boolean;invalid?:boolean;motion?:BattleVisual;ring?:RingStyle;badge?:string;rosterColor?:string}){
 const group=useRef<Group>(null),invalidate=useThree(state=>state.invalidate);
 useLayoutEffect(()=>{if(motion?.movement)invalidate();},[motion,invalidate]);
 useFrame(()=>{
  if(!group.current)return;
  const progress=motion?(performance.now()-motion.started)/MOTION_MS:1;
  const p=motion?.movement&&progress<1?pointAlongPath(motion.movement.path,progress):position;
  group.current.position.set(p.x,p.z+.06,p.y);
  if(progress<1)invalidate();
 });
 const width=unit.baseDiameter,depth=unit.baseShape==='rectangle'?(unit.baseDepth??width):width,r=Math.min(width,depth)/2,h=unit.silhouette,color=invalid?'#ff735e':selected?'#f1d873':(rosterColor??unit.color);
 const along=motion?.movement&& (performance.now()-motion.started)<MOTION_MS?pointAlongPath(motion.movement.path,Math.max(0,(performance.now()-motion.started)/MOTION_MS)):position;
 const facing=((unit.facing??0)*Math.PI)/180;
 const facingColor=invalid?'#fff4ec':selected?'#15181d':'#f4f5ef';
 const badgeFill=rosterColor??unit.color;
 return <group ref={group} position={[along.x,along.z+.06,along.y]} rotation={[0,facing,0]} userData={preview?{}:{battleUnitId:unit.id}}>
  <mesh><>{unit.baseShape==='rectangle'?<boxGeometry args={[width,.1,depth]}/>:<cylinderGeometry args={[r,r,.1,32]}/>}</><meshBasicMaterial color={color} transparent opacity={preview ? .22 : .2}/><Edges color={color}/></mesh>
  <mesh position={[0,h*.46,0]}><cylinderGeometry args={[r*.38,r*.55,h*.8,8]}/><meshBasicMaterial color={color} transparent opacity={preview ? .15 : .22}/><Edges color={color}/></mesh>
  <mesh position={[0,h*.92,0]}><octahedronGeometry args={[Math.min(r*.45,h*.15),0]}/><meshBasicMaterial color={color}/></mesh>
  <mesh position={[0,.18,Math.max(depth*.34,.12)]} rotation={[Math.PI/2,0,0]}><coneGeometry args={[Math.min(r*.22,.18),Math.min(depth*.24,.65),4]}/><meshBasicMaterial color={facingColor}/></mesh>
  {ring&&!preview&&<TokenRing radius={Math.max(width,depth)/2+.12} ring={ring}/>}
  {badge&&!preview&&<Html position={[width*.42,h*.2,-depth*.35]} style={{pointerEvents:'none'}} zIndexRange={[4,0]}><span className="token-badge" data-testid="unit-number" style={{background:badgeFill,color:markerText(badgeFill)}}>{badge}</span></Html>}
  {selected&&!preview&&<Html position={[r+.15,h+.25,0]} style={{pointerEvents:'none'}} zIndexRange={[3,0]}><div className="unit-name" data-testid="selected-unit-label">{unit.profileSnapshot.name}</div></Html>}
 </group>;
}
