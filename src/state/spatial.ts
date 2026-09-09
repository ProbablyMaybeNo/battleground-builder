import {canAffordAction,actionCost} from '../simulation/battleActionEconomy';
import {canUnitAct} from '../simulation/battleActivations';
import {useCombat} from './combat';
import {profileStatBonuses} from '../simulation/content';
import {create} from 'zustand';
import {useBattle} from './battle';
import {defaultSpatialConfig,validateSpatialConfig,type SpatialConfig,type TerrainState} from '../simulation/spatialGeometry';
import {previewMovement,commitMovement,positionErrors} from '../simulation/movement';
import {queryVisibility} from '../simulation/visibility';
import type {UnitPosition} from '../simulation/deployment';

type MovePreview=ReturnType<typeof previewMovement>;
type SightPreview=ReturnType<typeof queryVisibility>;
interface SpatialState {
 armed:boolean; destination:UnitPosition|null; preview:MovePreview|null; sight:SightPreview|null; authoredArea:{outline:UnitPosition[];targetIds:string[]}|null; message:string;
 arm:(value:boolean)=>void; previewAt:(point:UnitPosition)=>void; commit:()=>void;
 configure:(config:SpatialConfig)=>boolean; interact:(id:string,action:'open'|'close'|'lock'|'unlock'|'use'|'damage'|'restore',amount?:number)=>void;
 inspect:(targetId:string,range:number,origin:'center'|'base',target:'center'|'silhouette')=>void;
 clear:()=>void;
}
export const useSpatial=create<SpatialState>((set,get)=>({
 armed:false,destination:null,preview:null,sight:null,authoredArea:null,message:'',
 clear:()=>set({armed:false,destination:null,preview:null,sight:null,authoredArea:null,message:''}),
 arm:value=>{useBattle.setState({placingId:null});set({armed:value,destination:null,preview:null,sight:null,authoredArea:null,message:value?'Choose a destination, inspect the path, then confirm movement.':''});},
 previewAt:destination=>{
  const b=useBattle.getState();if(!b.active||!b.setup||!b.selectedId)return;
  try{const config=structuredClone(b.setup.spatial??defaultSpatialConfig(b.setup.board));if(b.interactionLocked){const {runtime,busy}=useCombat.getState();if(!runtime||busy||runtime.status!=='playing')throw Error('Resume the battle before moving.');const actor=runtime.setup.units.find(u=>u.id===b.selectedId)!;if(runtime.reaction)throw Error('Resolve the pending reaction before moving.');if(!canUnitAct(runtime,actor.id))throw Error('Choose an active unit with actions remaining.');if(!canAffordAction(runtime,actor.id,'move'))throw Error(`Movement needs ${actionCost(runtime.rules,'move')} AP; ${runtime.actions[actor.id]??0} available.`);const stat=runtime.rules.movementStatId;config.budget=stat?Math.max(0,(actor.stats[stat]??0)+(profileStatBonuses(runtime.setup.content,actor.profileSnapshot)[stat]??0)):runtime.rules.moveAllowance;}const preview=previewMovement(b.setup,config,b.selectedId,destination);set({destination,preview,message:preview.legal?'Path ready. Confirm to move.':preview.errors.join(' ')});}catch(e){set({preview:null,destination,message:(e as Error).message});}
 },
 commit:()=>{
  const b=useBattle.getState(),state=get();if(!b.active||!b.setup||!b.selectedId||!state.destination)return;
  if(b.interactionLocked){void useCombat.getState().dispatch({type:'move',actorId:b.selectedId,destination:state.destination});return;}
  try{const next=commitMovement(b.setup,b.setup.spatial??defaultSpatialConfig(b.setup.board),b.selectedId,state.destination);useBattle.setState({setup:next,message:'Movement committed.'});set({armed:false,destination:null,preview:null,sight:null,message:'Movement committed. Set a new allowance when ready for the next movement test.'});}catch(e){set({message:(e as Error).message});}
 },
 configure:config=>{
  const b=useBattle.getState();if(!b.active||!b.setup)return false;
  if(b.interactionLocked){set({message:'Spatial rules are fixed for this battle. Use the battle action controls.'});return false;}
  try{const checked=validateSpatialConfig(config,b.setup.board);for(const unit of b.setup.units){if(unit.position){const errors=positionErrors(b.setup,checked,unit.id,unit.position);if(errors.length)throw new Error(`${unit.profileSnapshot.name}: ${errors.join(" ")} Move the unit before changing this terrain.`);}}useBattle.setState({setup:{...b.setup,spatial:checked}});set({preview:null,sight:null,destination:null,message:'Spatial settings updated.'});return true;}catch(e){set({message:(e as Error).message});return false;}
 },
 interact:(id,action,amount=1)=>{
  const b=useBattle.getState();if(!b.active||!b.setup)return;
  if(b.interactionLocked){set({message:'Use terrain actions in the battle panel.'});return;}
  const config=structuredClone(b.setup.spatial??defaultSpatialConfig(b.setup.board));const state:TerrainState={...config.states[id]};
  const entity=b.setup.board.elements.find(e=>e.id===id)??b.setup.board.structures.find(e=>e.id===id)??b.setup.board.markers.find(e=>e.id===id);
  if(!entity){set({message:'Choose an existing terrain item.'});return;}
  if(action==='open'&&state.locked){set({message:'This door is locked. Unlock it before opening.'});return;}
  if(action==='open'||action==='close')state.open=action==='open';
  if(action==='lock'||action==='unlock'){state.locked=action==='lock';if(state.locked)state.open=false;}
  if(action==='use')state.used=true;
  if(action==='restore'){delete config.states[id];get().configure(config);return;}
  if(action==='damage'){
   if(!Number.isFinite(amount)||amount<=0){set({message:'Damage must be a positive number.'});return;}
   const profile=config.profiles[id]??config.profiles[entity.type];
   state.durability=Math.max(0,(state.durability??profile?.durability??1)-amount);state.destroyed=state.durability===0;
  }
  config.states[id]=state;if(!get().configure(config))return;
  set({message:`${entity.name}: ${action==='damage'?(state.destroyed?'destroyed':`durability ${state.durability}`):action}. Paths and sight lines will be recalculated.`});
 },
 inspect:(targetId,range,origin,target)=>{
  const b=useBattle.getState();if(!b.active||!b.setup||!b.selectedId)return;
  try{set({sight:queryVisibility(b.setup,b.setup.spatial??defaultSpatialConfig(b.setup.board),b.selectedId,targetId,{range,origin,target}),preview:null,armed:false,message:''});}catch(e){set({sight:null,message:(e as Error).message});}
 },
}));
useBattle.subscribe((state,previous)=>{if(state.active!==previous.active||state.selectedId!==previous.selectedId||state.setup!==previous.setup||state.placingId!==previous.placingId)useSpatial.getState().clear();});
