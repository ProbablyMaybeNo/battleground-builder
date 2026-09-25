import {stepAutomatedPlayer} from '../simulation/automatedPlayer';
import {createAutomation,validateAutomation,type AutomationState} from '../simulation/automationTypes';
import {createPhase2Bundle,parsePhase2Bundle} from '../simulation/phase2Completion';
import {savePortableBattle,loadPortableBattle,MAX_PORTABLE_BYTES} from '../simulation/portableBattleStorage';
import {create} from 'zustand';
import {useBattle} from './battle';
import {useEditor} from './editor';
import {startBattle,executeBattleAction,validateBattleRuntime,defaultBattleRules} from '../simulation/battleRuntime';
import {resolveBattleCheck} from '../simulation/battleCheck';
import {battleExample} from '../simulation/battleExample';
import type {BattleRuntime,BattleRules,BattleAction} from '../simulation/battleRuntimeTypes';
import type {Board} from '../domain/model';
import {parseBoard} from '../domain/persistence';

import type {UnitPosition} from '../simulation/deployment';
import {defaultReservePosition, reservePlacementError} from '../simulation/scenarioRuntime';

const KEY='nexus.battle.runtime.v1',BACKUP='nexus.battle.editor-backup.v1';
interface CombatState {
 runtime:BattleRuntime|null;busy:boolean;message:string;restoreEditorBackup:()=>boolean;protectEditorBoard:()=>void;clearEditorBackup:()=>void;
 configureAutomation:(patch:Partial<AutomationState>)=>void;stepAutomation:()=>Promise<void>;stopAutomation:()=>void;
 savePortable:()=>Promise<void>;loadPortable:(previous?:boolean)=>Promise<void>;recoverSaved:()=>boolean;
 reservePlacement: {unitId:string;zoneId:string;position:UnitPosition;error:string|null;armed:boolean}|null;
 prepareReserve:(unitId:string,zoneId:string)=>void;
 previewReserveAt:(position:UnitPosition)=>void;
 armReserve:(armed:boolean)=>void;
 clearReserve:()=>void;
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
function restoreEditorBackup(){try{if(useBattle.getState().active)return false;const raw=localStorage.getItem(BACKUP);if(!raw)return false;useEditor.getState().load(parseBoard(raw));localStorage.removeItem(BACKUP);return true;}catch{return false;}}
export const useCombat=create<CombatState>((set,get)=>({
 runtime:null,busy:false,message:'',restoreEditorBackup,protectEditorBoard:backupEditor,clearEditorBackup:()=>localStorage.removeItem(BACKUP),
 configureAutomation:patch=>{const {runtime,busy}=get();if(!runtime||busy)return;try{const next={...runtime,automation:{...(runtime.automation??createAutomation(runtime)),...patch}};validateAutomation(next);set({runtime:next});}catch(e){set({message:(e as Error).message});}},
 stopAutomation:()=>{const runtime=get().runtime;if(runtime?.automation)set({runtime:{...runtime,automation:{...runtime.automation,status:'paused',message:'Automation paused.'}}});},
 stepAutomation:async()=>{const {runtime,busy}=get();if(!runtime||busy||!useBattle.getState().active)return;set({busy:true});try{const next=await stepAutomatedPlayer(runtime,resolveBattleCheck);if(get().runtime?.automation?.status==='paused'&&runtime.automation?.status!=='paused'&&next.automation)next.automation.status='paused';display(next);set({runtime:next,message:next.automation?.message??''});}catch(e){get().stopAutomation();set({message:(e as Error).message});}finally{set({busy:false});}},
 savePortable:async()=>{const {runtime,busy}=get();if(!runtime?.phase2||busy)return;set({busy:true});try{await savePortableBattle(createPhase2Bundle(runtime.setup,runtime.phase2.configuration,runtime));set({message:'Portable battle saved in the local database with its previous copy.'});}catch(e){set({message:(e as Error).message});}finally{set({busy:false});}},
 loadPortable:async(previous=false)=>{if(get().busy)return;set({busy:true});try{const bundle=await loadPortableBattle(previous);set({busy:false});const loaded=get().importBattle(JSON.stringify(bundle));if(previous&&loaded)set({message:'Previous portable save recovered. Save explicitly to make it current.'});}catch(e){set({message:(e as Error).message});}finally{set({busy:false});}},
 recoverSaved:()=>{if(get().busy)return false;try{const raw=localStorage.getItem(KEY+'.previous');if(!raw){set({message:'No previous battle save is available.'});return false;}return get().importBattle(raw);}catch(e){set({message:(e as Error).message});return false;}},reservePlacement:null,
 prepareReserve:(unitId,zoneId)=>{
  const runtime=get().runtime;if(!runtime)return;
  const zone=runtime.setup.board.markers.find(marker=>marker.id===zoneId);if(!zone){set({reservePlacement:null});return;}
  const position=defaultReservePosition(runtime,unitId,zoneId)??{x:zone.x+zone.w/2,y:zone.y+zone.d/2,z:0};
  set({reservePlacement:{unitId,zoneId,position,error:reservePlacementError(runtime,unitId,zoneId,position),armed:false}});
 },
 previewReserveAt:position=>{
  const {runtime,reservePlacement}=get();if(!runtime||!reservePlacement)return;
  set({reservePlacement:{...reservePlacement,position,error:reservePlacementError(runtime,reservePlacement.unitId,reservePlacement.zoneId,position),armed:false}});
 },
 armReserve:armed=>{const placement=get().reservePlacement;if(placement)set({reservePlacement:{...placement,armed}});},
 clearReserve:()=>set({reservePlacement:null}),
 start:(rules,seed)=>{
  if(get().busy)return;
  try{const setup=useBattle.getState().setup;if(!setup)throw Error('Deploy teams before starting a battle.');
   const runtime=startBattle(setup,rules,seed);open(runtime);set({runtime,reservePlacement:null,message:'Battle started. Select a unit from the active team.'});
  }catch(e){set({message:(e as Error).message});}
 },
 dispatch:async action=>{
  const state=get();if(state.busy)return;if(!state.runtime||!useBattle.getState().active){set({message:'Resume the battle first.'});return;}
  if(state.runtime.automation?.status==='running')get().stopAutomation();
  set({busy:true,message:'Resolving action…'});
  try{const runtime=await executeBattleAction(state.runtime,action,resolveBattleCheck);if(runtime.automation)runtime.automation.status=state.runtime.automation?.status==='waiting'?'waiting':'paused';display(runtime);set({runtime,reservePlacement:null,message:runtime.events.at(-1)?.summary??'Action resolved.'});}
  catch(e){set({message:(e as Error).message});}
  finally{set({busy:false});}
 },
 pause:()=>{get().stopAutomation();const {runtime,busy}=get();if(!runtime||busy||runtime.status!=='playing')return;set({runtime:{...runtime,status:'paused'},reservePlacement:null,message:'Battle paused.'});},
 resume:()=>{const {runtime,busy}=get();if(!runtime||busy)return;const next=runtime.status==='paused'?{...runtime,status:'playing' as const}:runtime;open(next);set({runtime:next,message:next.status==='finished'?'Finished battle restored.':'Battle resumed.'});},
 save:()=>{const {runtime,busy}=get();if(!runtime||busy)return false;try{const raw=JSON.stringify(validateBattleRuntime(runtime)),previous=localStorage.getItem(KEY);if(previous){try{validateBattleRuntime(JSON.parse(previous));localStorage.setItem(KEY+'.previous',previous);}catch(error){if(error instanceof DOMException)throw error;}}localStorage.setItem(KEY,raw);set({message:'Battle saved with turns, dice log and live state.'});return true;}catch(e){set({message:(e as Error).message});return false;}},
 loadSaved:()=>{if(get().busy)return false;try{const raw=localStorage.getItem(KEY);if(!raw)throw Error('No saved battle is available.');return get().importBattle(raw);}catch(e){set({message:(e as Error).message});return false;}},
 importBattle:raw=>{if(get().busy)return false;try{if(new Blob([raw]).size>MAX_PORTABLE_BYTES)throw Error('Choose a battle under 50 MB.');const value=JSON.parse(raw);const bundle=value?.schema==='nexus.phase2_bundle'?parsePhase2Bundle(raw):undefined;const runtime=bundle?(bundle.runtime??startBattle(bundle.setup,bundle.rules??{...defaultBattleRules(bundle.setup),phase2:bundle.package,milestone:bundle.system},42)):validateBattleRuntime(value);if(runtime.automation){runtime.automation.status='paused';runtime.automation.message='Saved automation restored paused. Resume explicitly.';}open(runtime);set({runtime,reservePlacement:null,message:'Battle restored with its original state.'});return true;}catch(e){set({message:(e as Error).message});return false;}},
 leave:()=>{
  if(get().busy)return;get().pause();
  // Leaving clears the in-memory runtime, so an unsaved battle would simply be
  // gone while the notice claimed it was paused. Persist it first: "paused"
  // has to be true.
  const kept=get().save();
  const where=kept?'Saved battle ready — load it from Demos and saved battles to resume.':'It could not be saved, so it has been lost.';
  useBattle.setState({active:false,interactionLocked:false,placingId:null,selectedId:null});
  try{const raw=localStorage.getItem(BACKUP);if(raw){const board:Board=parseBoard(raw);useEditor.getState().load(board);localStorage.removeItem(BACKUP);}}
  catch(e){set({runtime:null,reservePlacement:null,message:`Battle paused. ${where} Board backup could not be restored: ${(e as Error).message}`});return;}
  useEditor.setState({notice:`Battle paused. Original editor board restored. ${where}`});
  set({runtime:null,reservePlacement:null,message:`Battle paused. Original editor board restored. ${where}`});
 },
 demo:(mode='team')=>{if(get().busy)return;try{
  const setup=battleExample(),rules=defaultBattleRules(setup);rules.healthStatId='health';rules.armorStatId='armor';rules.movementStatId='move';rules.objectiveId='demo-objective';rules.turnMode=mode;
  if(mode==='alternating-squad'){for(const team of setup.content.teams){team.squads=[{id:`${team.id}-patrol`,name:'Patrol',coherency:null}];for(const member of team.units)member.squadId=`${team.id}-patrol`;for(const unit of setup.units.filter(u=>u.teamId===team.id))unit.squadId=`${team.id}-patrol`;}}
  const runtime=startBattle(setup,rules,42);open(runtime);set({runtime,reservePlacement:null,message:'Relay skirmish ready. Both sides are controlled manually.'});
 }catch(e){set({message:(e as Error).message});}},
}));
if(typeof window!=='undefined') queueMicrotask(restoreEditorBackup);
