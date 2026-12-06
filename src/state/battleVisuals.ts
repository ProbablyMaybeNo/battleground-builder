import {create} from 'zustand';
import type {BattleRuntime} from '../simulation/battleRuntimeTypes';
import type {UnitPosition} from '../simulation/deployment';
import {previewMovement} from '../simulation/movement';
import {milestoneStatValue} from '../simulation/milestoneRuntime';
import {rosterColor} from '../simulation/rosterIdentity';

export const MOTION_MS = 450;
export interface BattleVisual {
  battleId:string; seq:number; started:number;
  movement?:{unitId:string; path:UnitPosition[]};
  target?:{from:UnitPosition; to:UnitPosition; name:string};
}
export interface CameraFocus { x:number; y:number; z:number; seq:number }
let focusSeq = 0;
export const useBattleVisuals = create<{
  visual:BattleVisual|null; animate:boolean; setAnimate:(value:boolean)=>void;
  focus:CameraFocus|null; requestFocus:(position:{x:number;y:number;z:number})=>void;
}>(set=>({
  visual:null, animate:true, setAnimate:animate=>set({animate}),
  focus:null, requestFocus:position=>set({focus:{...position, seq:++focusSeq}}),
}));

/** Transient display data only: never written into a battle or saved board. */
export function battleVisual(previous:BattleRuntime|null, next:BattleRuntime, started=performance.now()):BattleVisual|null {
  const event=next.events.at(-1);
  if(!previous||previous.id!==next.id||!event||event.seq===previous.events.at(-1)?.seq)return null;
  const result:BattleVisual={battleId:next.id, seq:event.seq, started};
  const action=event.action;
  if(typeof action==='string')return result;
  if(action.type==='move'&&previous.setup.spatial){
    // Recheck a legal route on the pre-action board. Unsupported movement types
    // snap to their authoritative result rather than inventing a path through walls.
    const actor=previous.setup.units.find(unit=>unit.id===action.actorId)!;
    const stat=previous.rules.movementStatId;
    const base=stat?milestoneStatValue(previous,actor.id,stat,actor.stats[stat]??0):previous.rules.moveAllowance;
    const bonus=actor.profileSnapshot.loadout?.reduce((total,entry)=>total+(previous.setup.content.equipment?.find(item=>item.id===entry.equipmentId)?.statModifiers[stat??'']??0)*entry.quantity,0)??0;
    const route=previewMovement(previous.setup,{...previous.setup.spatial,budget:Math.max(0,stat?base+bonus:base)},action.actorId,action.destination);
    if(route.legal&&route.path.length>1)result.movement={unitId:action.actorId,path:route.path};
  }
  const targetId='targetId' in action?action.targetId:action.type==='react'?previous.reaction?.triggerActorId:undefined;
  const actor='actorId' in action?previous.setup.units.find(unit=>unit.id===action.actorId):undefined;
  const target=previous.setup.units.find(unit=>unit.id===targetId);
  if(actor?.position&&target?.position)result.target={from:{...actor.position},to:{...target.position},name:target.profileSnapshot.name};
  return result;
}

export function pointAlongPath(path:UnitPosition[], progress:number):UnitPosition {
  const lengths=path.slice(1).map((p,i)=>Math.hypot(p.x-path[i].x,p.y-path[i].y,p.z-path[i].z));
  let remaining=lengths.reduce((a,b)=>a+b,0)*Math.max(0,Math.min(1,progress));
  for(let i=0;i<lengths.length;i++){
    const length=lengths[i];
    if(remaining<=length&&length>0){const t=remaining/length,a=path[i],b=path[i+1];return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};}
    remaining-=length;
  }
  return path.at(-1)!;
}

export function objectiveOwner(runtime:BattleRuntime, markerId:string):string|null {
  const definition=runtime.phase2?.configuration.objectives.find(item=>item.markerId===markerId);
  if(definition)return runtime.phase2!.objectives[definition.id]?.ownerId??null;
  return runtime.rules.objectiveId===markerId?runtime.objectiveOwner:null;
}
/** Roster colour for tokens, the log and the HUD. Faction colour and the library unit colour play no part. */
export function teamColor(runtime:BattleRuntime, teamId:string):string {
  const teams=runtime.setup.content.teams;
  const index=teams.findIndex(team=>team.id===teamId);
  return rosterColor(teams[index]??{}, Math.max(0, index));
}
