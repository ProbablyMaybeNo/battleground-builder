import {parsePhase2Bundle,serializePhase2Bundle,type Phase2Bundle} from './phase2Completion';
const DB='nexus.portable-battles.v1';
export const MAX_PORTABLE_BYTES=50_000_000;
function database():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const request=indexedDB.open(DB,1);request.onupgradeneeded=()=>request.result.createObjectStore('saves');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(Error('Local battle database is unavailable. Export a portable file to keep your work.'));request.onblocked=()=>reject(Error('Close other app tabs and retry opening battle storage.'));});}
export async function savePortableBattle(bundle:Phase2Bundle):Promise<void>{
 const raw=serializePhase2Bundle(bundle);if(new Blob([raw]).size>MAX_PORTABLE_BYTES)throw Error('Portable battles are limited to 50 MB.');
 const db=await database();try{await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction('saves','readwrite'),store=tx.objectStore('saves'),read=store.get('current');
  read.onsuccess=()=>{try{const previous=read.result;let valid=false;if(typeof previous==='string'){try{parsePhase2Bundle(previous);valid=true;}catch{/* Keep the existing backup when current is corrupt. */}}if(valid)store.put(previous,'previous');store.put(raw,'current');}catch{tx.abort();reject(Error('Battle save failed; existing records were retained. Export a portable file.'));}};
  tx.oncomplete=()=>resolve();tx.onerror=()=>reject(Error('Battle save failed; existing records were retained. Export a portable file.'));tx.onabort=()=>reject(Error('Battle save was interrupted; existing records were retained.'));
 });}finally{db.close();}
}
export async function loadPortableBattle(previous=false):Promise<Phase2Bundle>{
 const db=await database();try{const raw=await new Promise<unknown>((resolve,reject)=>{const request=db.transaction('saves').objectStore('saves').get(previous?'previous':'current');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(Error('Unable to read the local battle record.'));});if(typeof raw!=='string')throw Error(previous?'No previous portable save is available.':'No portable battle has been saved.');try{return parsePhase2Bundle(raw);}catch(error){throw Error(`Saved battle is invalid. Use Recover previous portable save. ${error instanceof Error?error.message:''}`);}}finally{db.close();}
}
