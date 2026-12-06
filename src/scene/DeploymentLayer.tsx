import {useCombat} from '../state/combat';
import {Line} from '@react-three/drei';
import {useSpatial} from '../state/spatial';
import {useEffect,useState} from 'react';
import {useThree} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import * as THREE from 'three';
import {useBattle} from '../state/battle';
import {useEditor} from '../state/editor';
import {pickTerrain,placementSurfaces,snappedHeight} from './terrainPicking';
import {previewPlacement} from '../simulation/deployment';
import {UnitToken,type TokenPosition} from './UnitTokens';
import BattleEffects from './BattleEffects';
import {useBattleVisuals} from '../state/battleVisuals';
import {rosterLook, unitNumbers} from '../simulation/battleSetupFlow';
import {useReducedMotion} from '../ui/useReducedMotion';
import {useSettlementsBattle} from '../state/settlementsBattle';

/** Adds models and setup interaction to the existing board canvas. */
export default function DeploymentLayer(){
 const active=useBattle(s=>s.active),setup=useBattle(s=>s.setup),selected=useBattle(s=>s.selectedId),placing=useBattle(s=>s.placingId);
 const spatial=useSpatial();
 const reserve=useCombat(state=>state.reservePlacement);
 const objectives=useCombat(state=>state.runtime?.phase2);
 const visual=useBattleVisuals(state=>state.visual),animate=useBattleVisuals(state=>state.animate),reduced=useReducedMotion();
 const smoke=useSettlementsBattle(state=>state.runtime?.smoke);
 const settlements=useSettlementsBattle(state=>state.runtime);
 const {camera,gl,scene}=useThree();
 const [ghost,setGhost]=useState<{position:TokenPosition;error:string|null}|null>(null);
 useEffect(()=>{setGhost(null);},[active,placing]);
 useEffect(()=>{
  if(!active)return;
  const canvas=gl.domElement,ray=new THREE.Raycaster(),mouse=new THREE.Vector2();let down:{x:number;y:number;id:number}|null=null;
  const boardAtStart=useBattle.getState().setup?.board;
  if(!boardAtStart)return;
  const states=useBattle.getState().setup?.spatial?.states;
  const surfaces=placementSurfaces({...boardAtStart,structures:boardAtStart.structures.filter(s=>!states?.[s.id]?.destroyed && states?.[s.id]?.enabled!==false)},true);
  const point=(e:PointerEvent)=>{
   const b=useBattle.getState().setup?.board;if(!b)return null;
   const r=canvas.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(mouse,camera);
   if(Math.abs(ray.ray.direction.y)<1e-5)return null;
   const {point:p,surface}=pickTerrain(ray.ray,surfaces);
   if(!p)return null;
   const position=(x:number,y:number)=>({x,y,z:snappedHeight(surface,x,y)});
   const battle=useBattle.getState();if(useSpatial.getState().armed){const config=battle.setup?.spatial;const origin=battle.setup?.units.find(u=>u.id===battle.selectedId)?.position;if(config?.mode==='grid'&&origin){const step=config.gridSize;return position(origin.x+Math.round((p.x-origin.x)/step)*step,origin.y+Math.round((p.z-origin.y)/step)*step);}return position(Math.round(p.x*4)/4,Math.round(p.z*4)/4);}
   return position(b.grid.snap?Math.floor(p.x)+.5:Math.round(p.x*4)/4,b.grid.snap?Math.floor(p.z)+.5:Math.round(p.z*4)/4);
  };
  const update=(e:PointerEvent)=>{
   if(e.buttons){setGhost(null);return;}
   const p=point(e),s=useBattle.getState();
   if(!p||!s.setup||!s.placingId){setGhost(null);return;}
   const preview=previewPlacement(s.setup,s.placingId,p.x,p.y);setGhost(preview.position?{position:preview.position,error:preview.error}:null);
  };
  const start=(e:PointerEvent)=>{if(e.button!==0)return;e.preventDefault();e.stopImmediatePropagation();down={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);};
  const end=(e:PointerEvent)=>{
   if(!down||e.pointerId!==down.id||e.button!==0)return;
   const click=Math.hypot(e.clientX-down.x,e.clientY-down.y)<5;down=null;
   if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
   if(!click)return;const p=point(e),s=useBattle.getState();if(!s.setup)return;
   if(useCombat.getState().reservePlacement?.armed){if(!p)return;useCombat.getState().previewReserveAt(p);setGhost(null);return;}
   if(useSpatial.getState().armed){
    if(!p)return;
    const settlements=useSettlementsBattle.getState();
    if(settlements.moveMode)settlements.previewMove(p);else useSpatial.getState().previewAt(p);
    setGhost(null);return;
   }
   if(s.placingId){if(!p)return;s.place(p.x,p.y);setGhost(null);return;}
   scene.updateMatrixWorld(true);let id:string|null=null;
   for(const hit of ray.intersectObjects(scene.children,true)){let obj:THREE.Object3D|null=hit.object;while(obj){if(obj.userData.battleUnitId){id=obj.userData.battleUnitId;break;}obj=obj.parent;}if(id)break;}
   s.select(id);if(id)useEditor.setState({panel:'battle'});
  };
  const cancel=()=>{const id=down?.id;down=null;setGhost(null);if(id!==undefined&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);};
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){useSpatial.getState().clear();useCombat.getState().armReserve(false);if(useSettlementsBattle.getState().moveMode)useSettlementsBattle.getState().armMove(null);}};window.addEventListener('keydown',key);
  canvas.addEventListener('pointerdown',start,true);canvas.addEventListener('pointermove',update);canvas.addEventListener('pointerup',end);canvas.addEventListener('pointerleave',cancel);canvas.addEventListener('pointercancel',cancel);canvas.addEventListener('lostpointercapture',cancel);window.addEventListener('blur',cancel);
  return()=>{cancel();window.removeEventListener('keydown',key);canvas.removeEventListener('pointerdown',start,true);canvas.removeEventListener('pointermove',update);canvas.removeEventListener('pointerup',end);canvas.removeEventListener('pointerleave',cancel);canvas.removeEventListener('pointercancel',cancel);canvas.removeEventListener('lostpointercapture',cancel);window.removeEventListener('blur',cancel);};
 },[active,camera,gl,scene,setup?.board,setup?.spatial?.states]);
 if(!active||!setup)return null;
 const armed=setup.units.find(u=>u.id===placing);
 const numbers=unitNumbers(setup);
 const tokenFor=(unit: typeof setup.units[number])=>{
  const look=rosterLook(setup.content.teams, unit.teamId);
  const number=numbers[unit.id];
  return {unit:{...unit,color:look.color}, ring:look.ring, rosterColor:look.color, badge:number==null?undefined:String(number)};
 };
 return <>
  <BattleEffects/>
  {settlements?.devices.filter(device=>!['destroyed','disarmed'].includes(device.state)).map(device=><group key={device.id} position={[device.position.x,device.position.z+.12,device.position.y]}><mesh><cylinderGeometry args={[.35,.4,.23,10]}/><meshBasicMaterial color={device.concealed?'#939baf':'#cbb4ef'}/></mesh><Html position={[0,.65,0]} center style={{pointerEvents:'none'}}><span className="dimension-label">{device.concealed?'Concealed':settlements.pack.cards.find(card=>card.id===device.ownerId)?.name}</span></Html></group>)}
  {settlements?.weaponTokens.map(token=><group key={token.item.id} position={[token.position.x,token.position.z+.09,token.position.y]}><mesh><octahedronGeometry args={[.16,0]}/><meshBasicMaterial color="#bddd72"/></mesh><Html position={[0,.4,0]} center style={{pointerEvents:'none'}}><span className="dimension-label">Weapon token</span></Html></group>)}
  {smoke?.map(screen=><group key={screen.id} position={[screen.x,.12,screen.y]}><mesh rotation={[-Math.PI/2,0,0]}><circleGeometry args={[screen.diameter/2,48]}/><meshBasicMaterial color="#a8bad1" transparent opacity={.35} depthWrite={false}/></mesh><Html center style={{pointerEvents:'none'}}><span className="dimension-label">Smoke</span></Html></group>)}
  {objectives?.configuration.objectives.map(definition=>{const live=objectives.objectives[definition.id];const point=live.carrierId?setup.units.find(unit=>unit.id===live.carrierId)?.position:live.droppedPosition;if(!point||live.delivered)return null;return <Html key={definition.id} position={[point.x,point.z+1,point.y]} center zIndexRange={[2,0]} style={{pointerEvents:'none'}}><span className="dimension-label">{definition.name} · {live.carrierId?'carried':'dropped'}</span></Html>;})}

  {setup.spatial?.links.filter(link=>link.enabled).map(link=><Line key={link.id} points={[[link.from.x,link.from.z+.1,link.from.y],[link.to.x,link.to.z+.1,link.to.y]]} color="#dfadff" lineWidth={2} dashed dashSize={.2} gapSize={.15}/>)}
  {spatial.preview&&spatial.preview.path.length>1&&<Line points={spatial.preview.path.map(p=>[p.x,p.z+.08,p.y] as [number,number,number])} color={spatial.preview.legal?"#98ffbd":"#ff634d"} lineWidth={3}/>}
  {spatial.authoredArea&&<><Line points={spatial.authoredArea.outline.map(p=>[p.x,p.z+.1,p.y] as [number,number,number])} color="#ffd36b" lineWidth={3}/>{setup.units.filter(unit=>unit.position&&spatial.authoredArea!.targetIds.includes(unit.id)).map(unit=>{const radius=Math.max(unit.baseDiameter,unit.baseDepth??unit.baseDiameter)/2+.18,points=Array.from({length:25},(_,index)=>{const angle=index/24*Math.PI*2;return [unit.position!.x+Math.cos(angle)*radius,unit.position!.z+.12,unit.position!.y+Math.sin(angle)*radius] as [number,number,number];});return <Line key={`area:${unit.id}`} points={points} color="#ff7bbd" lineWidth={2}/>;})}</>}
  {spatial.sight?.rays.map((r,i)=><Line key={i} points={[[r.from.x,r.from.z,r.from.y],[r.to.x,r.to.z,r.to.y]]} color={!spatial.sight?.inRange?"#e9b96a":r.clear?"#6bf5ee":"#ff634d"} lineWidth={1.5} dashed dashSize={.2} gapSize={.1}/>)}
  {spatial.destination&&selected&&(()=>{const u=setup.units.find(u=>u.id===selected);return u?<UnitToken {...tokenFor(u)} position={spatial.destination} preview invalid={!spatial.preview?.legal}/>:null;})()}
  {setup.units.filter(u=>u.position).map(u=><UnitToken key={u.id} {...tokenFor(u)} position={u.position!} selected={u.id===selected} motion={animate&&!reduced&&visual?.movement?.unitId===u.id?visual:undefined}/>) }
  {reserve&&(()=>{const unit=setup.units.find(unit=>unit.id===reserve.unitId);return unit&&!unit.position?<UnitToken {...tokenFor(unit)} position={reserve.position} preview invalid={!!reserve.error}/>:null;})()}
  {ghost&&armed&&<><UnitToken {...tokenFor(armed)} position={ghost.position} preview invalid={!!ghost.error}/><Html position={[ghost.position.x,ghost.position.z+armed.silhouette+.5,ghost.position.y]} center style={{pointerEvents:'none'}} zIndexRange={[4,0]}><div className={`dimension-label ${ghost.error?'invalid':''}`} style={{transform:'translate(12px,-42px)',maxWidth:240,whiteSpace:'normal'}} data-testid="unit-placement-preview">{armed.profileSnapshot.name}<span>{ghost.error??'CLICK TO DEPLOY'}</span></div></Html></>}
 </>;
}
