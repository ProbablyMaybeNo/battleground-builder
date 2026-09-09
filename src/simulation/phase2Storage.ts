import type {BattleSetup} from './deployment';
import type {BattleRuntime} from './battleRuntimeTypes';
import {createPhase2Bundle,parsePhase2Bundle,serializePhase2Bundle,type Phase2Bundle,type Phase2Configuration} from './phase2Completion';

export const PHASE2_STORAGE_KEY='nexus.phase2.bundle.v1';
export const PHASE2_BACKUP_KEY='nexus.phase2.bundle.v1.backup';
export const MAX_PHASE2_BUNDLE_BYTES=10_000_000;

/** Portable save with a recoverable previous copy and a corrupt-write guard. */
export function savePhase2Bundle(setup:BattleSetup,configuration:Phase2Configuration,runtime?:BattleRuntime):Phase2Bundle{
 const bundle=createPhase2Bundle(setup,configuration,runtime),raw=serializePhase2Bundle(bundle);
 if(raw.length>MAX_PHASE2_BUNDLE_BYTES)throw Error('Phase 2 bundle exceeds the 10 MB supported local limit. Export a copy before reducing it.');
 const current=localStorage.getItem(PHASE2_STORAGE_KEY);if(current)localStorage.setItem(PHASE2_BACKUP_KEY,current);
 try{localStorage.setItem(PHASE2_STORAGE_KEY,raw);parsePhase2Bundle(localStorage.getItem(PHASE2_STORAGE_KEY)!);}catch(error){if(current)localStorage.setItem(PHASE2_STORAGE_KEY,current);throw Error(`Phase 2 save was interrupted and the previous copy was restored: ${error instanceof Error?error.message:'storage error'}`);}
 return bundle;
}
export function readPhase2Bundle():Phase2Bundle|null{const raw=localStorage.getItem(PHASE2_STORAGE_KEY);if(!raw)return null;try{return parsePhase2Bundle(raw);}catch{const backup=localStorage.getItem(PHASE2_BACKUP_KEY);if(!backup)return null;return parsePhase2Bundle(backup);}}
export function recoverPhase2Bundle():Phase2Bundle|null{const raw=localStorage.getItem(PHASE2_BACKUP_KEY);return raw?parsePhase2Bundle(raw):null;}
export function importPhase2Bundle(raw:string):Phase2Bundle{if(raw.length>MAX_PHASE2_BUNDLE_BYTES)throw Error('Phase 2 bundle exceeds the 10 MB supported limit.');return parsePhase2Bundle(raw);}
export function exportPhase2Bundle(bundle:Phase2Bundle):void{const url=URL.createObjectURL(new Blob([serializePhase2Bundle(bundle)],{type:'application/json'}));const anchor=document.createElement('a');anchor.href=url;anchor.download=`${bundle.package.name.replace(/[^a-z0-9]+/gi,'-').toLowerCase()||'phase2-bundle'}.nexus.phase2.json`;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
