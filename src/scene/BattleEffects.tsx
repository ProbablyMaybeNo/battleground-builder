import {useEffect,useState} from 'react';
import {Html,Line} from '@react-three/drei';
import {useCombat} from '../state/combat';
import {objectiveOwner,teamColor,useBattleVisuals,type BattleVisual} from '../state/battleVisuals';

function TargetCue({visual}:{visual:BattleVisual}){
  const [visible,setVisible]=useState(true);
  useEffect(()=>{const timer=setTimeout(()=>setVisible(false),Math.max(0,1400-(performance.now()-visual.started)));return()=>clearTimeout(timer);},[visual]);
  if(!visible||!visual.target)return null;
  const {from,to,name}=visual.target;
  return <group raycast={()=>null}>
    <Line points={[[from.x,from.z+.8,from.y],[to.x,to.z+.8,to.y]]} color="#ff9867" lineWidth={2} dashed dashSize={.3} gapSize={.18} raycast={()=>null}/>
    <mesh position={[to.x,to.z+.12,to.y]} rotation={[-Math.PI/2,0,0]} raycast={()=>null}><ringGeometry args={[.65,.76,32]}/><meshBasicMaterial color="#ff9867" depthTest={false}/></mesh>
    <Html position={[to.x,to.z+2,to.y]} center zIndexRange={[3,0]} style={{pointerEvents:'none'}}><span className="battle-scene-label">Target · {name}</span></Html>
  </group>;
}

export default function BattleEffects(){
  const runtime=useCombat(state=>state.runtime),visual=useBattleVisuals(state=>state.visual);
  if(!runtime)return null;
  return <>
    {visual?.battleId===runtime.id&&visual.target&&<TargetCue key={`${visual.battleId}:${visual.seq}`} visual={visual}/>}
    {runtime.setup.board.markers.filter(marker=>marker.type==='objective').map(marker=>{
      const owner=objectiveOwner(runtime,marker.id);
      if(!owner)return null;
      const color=teamColor(runtime,owner),name=runtime.setup.content.teams.find(team=>team.id===owner)?.name??owner;
      return <group key={marker.id} position={[marker.x+marker.w/2,.15,marker.y+marker.d/2]}>
        <mesh rotation={[-Math.PI/2,0,0]} raycast={()=>null}><circleGeometry args={[Math.min(marker.w,marker.d)/2,48]}/><meshBasicMaterial color={color} transparent opacity={.8} depthWrite={false}/></mesh>
        <Html position={[0,.6,0]} center zIndexRange={[3,0]} style={{pointerEvents:'none'}}><span className="battle-scene-label" style={{color}}>Held by {name}</span></Html>
      </group>;
    })}
  </>;
}
