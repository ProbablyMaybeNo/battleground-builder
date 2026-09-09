import {create} from 'zustand';
import {useBattle} from './battle';
import {useEditor} from './editor';
import {startBattle,executeBattleAction,validateBattleRuntime,defaultBattleRules} from '../simulation/battleRuntime';
import {resolveBattleCheck} from '../simulation/battleCheck';
import {battleExample} from '../simulation/battleExample';
import type {BattleRuntime,BattleRules,BattleAction} from '../simulation/battleRuntimeTypes';
import type {Board} from '../domain/model';
import {parseBoard} from '../domain/persistence';

const KEY='nexus.battle.runtime.v1',BACKUP='nexus.battle.editor-backup.v1';
interface CombatState {
 runtime:BattleRuntime|null;busy:boolean;message:string;
 start:(rules:BattleRules,seed:number)=>void;dispatch:(action:BattleAction)=>Promise<void>;
 pause:()=>void;resume:()=>void;save:()=>boolean;loadSaved:()=>boolean;
 importBattle:(raw:string)=>boolean;leave:()=>void;demo:(mode?:BattleRules['turnMode'])=>void;
}
function display(runtime:BattleRuntime){
 useBattle.setState({active:true,interactionLocked:true,setup:runtime.setup,placingId:null,message:runtime.events.at(-1)?.summary??'Battle ready.'});
}
function backupEditor(){if(!localStorage.getItem(BACKUP))localStorage.setItem(BACKUP,JSON.stringify(useEditor.getState().board));}
function open(runtime:BattleRuntime){
 backupEditor();useEditor.getState().load(structuredClone(runtime.setup.board));
 useEditor.setState({panel:'battle',mode:'select',selected:[],elementParent:null});display(runtime);
}
export const useCombat=create<CombatState>((set,get)=>({
 runtime:null,busy:false,message:'',
 start:(rules,seed)=>{
  if(get().busy)return;
  try{const setup=useBattle.getState().setup;if(!setup)throw Error('Deploy teams before starting a battle.');
   const runtime=startBattle(setup,rules,seed);open(runtime);set({runtime,message:'Battle started. Select a unit from the active team.'});
  }catch(e){set({message:(e as Error).message});}
 },
 dispatch:async action=>{
  const state=get();if(state.busy)return;if(!state.runtime||!useBattle.getState().active){set({message:'Resume the battle first.'});return;}
  set({busy:true,message:'Resolving action…'});
  try{const runtime=await executeBattleAction(state.runtime,action,resolveBattleCheck);display(runtime);set({runtime,message:runtime.events.at(-1)?.summary??'Action resolved.'});}
  catch(e){set({message:(e as Error).message});}
  finally{set({busy:false});}
 },
 pause:()=>{const {runtime,busy}=get();if(!runtime||busy||runtime.status!=='playing')return;set({runtime:{...runtime,status:'paused'},message:'Battle paused.'});},
 resume:()=>{const {runtime,busy}=get();if(!runtime||busy)return;const next=runtime.status==='paused'?{...runtime,status:'playing' as const}:runtime;open(next);set({runtime:next,message:next.status==='finished'?'Finished battle restored.':'Battle resumed.'});},
 save:()=>{const {runtime,busy}=get();if(!runtime||busy)return false;try{localStorage.setItem(KEY,JSON.stringify(validateBattleRuntime(runtime)));set({message:'Battle saved with turns, dice log and live state.'});return true;}catch(e){set({message:(e as Error).message});return false;}},
 loadSaved:()=>{if(get().busy)return false;try{const raw=localStorage.getItem(KEY);if(!raw)throw Error('No saved battle is available.');return get().importBattle(raw);}catch(e){set({message:(e as Error).message});return false;}},
 importBattle:raw=>{if(get().busy)return false;try{if(raw.length>10_000_000)throw Error('Choose a battle under 10 MB.');const runtime=validateBattleRuntime(JSON.parse(raw));open(runtime);set({runtime,message:'Battle restored with its original state.'});return true;}catch(e){set({message:(e as Error).message});return false;}},
 leave:()=>{
  if(get().busy)return;get().pause();
  useBattle.setState({active:false,interactionLocked:false,placingId:null,selectedId:null});
  try{const raw=localStorage.getItem(BACKUP);if(raw){const board:Board=parseBoard(raw);useEditor.getState().load(board);localStorage.removeItem(BACKUP);}}
  catch(e){set({message:`Battle paused. Board backup could not be restored: ${(e as Error).message}`});return;}
  set({message:'Battle paused. Original editor board restored.'});
 },
 demo:(mode='team')=>{if(get().busy)return;try{
  const setup=battleExample(),rules=defaultBattleRules(setup);rules.healthStatId='health';rules.armorStatId='armor';rules.movementStatId='move';rules.objectiveId='demo-objective';rules.turnMode=mode;
  if(mode==='alternating-squad'){for(const team of setup.content.teams){team.squads=[{id:`${team.id}-patrol`,name:'Patrol',coherency:null}];for(const member of team.units)member.squadId=`${team.id}-patrol`;for(const unit of setup.units.filter(u=>u.teamId===team.id))unit.squadId=`${team.id}-patrol`;}}
  const runtime=startBattle(setup,rules,42);open(runtime);set({runtime,message:'Relay skirmish ready. Both sides are controlled manually.'});
 }catch(e){set({message:(e as Error).message});}},
}));
