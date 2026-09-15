import {validateManifest,validateRun,type BatchManifest,type RunRecord} from './simulationRuns';
import type {AutomatedDecision} from './automationTypes';
const DB='nexus.simulation-runs.v1';
function database():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>{for(const name of ['batches','runs','decisions'])req.result.createObjectStore(name);};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(Error('Simulation database unavailable.'));req.onblocked=()=>reject(Error('Close other tabs before upgrading simulation storage.'));});}
export async function digest(value:unknown){const bytes=new TextEncoder().encode(JSON.stringify(value));const hash=await crypto.subtle.digest('SHA-256',bytes);return [...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('');}
type Envelope<T>={value:T;hash:string};
async function wrap<T>(value:T):Promise<Envelope<T>>{return {value,hash:await digest(value)};}
async function unpack<T>(input:Envelope<T>|undefined):Promise<T>{if(!input||input.hash!==await digest(input.value))throw Error('Saved simulation record is missing or corrupt; no data was replaced.');return input.value;}
function complete(tx:IDBTransaction){return new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onabort=()=>reject(Error('Simulation write interrupted or stale; last committed checkpoint retained.'));tx.onerror=()=>reject(Error('Simulation storage failed; last committed checkpoint retained.'));});}
export async function saveNewBatch(manifest:BatchManifest,runs:RunRecord[]){
  validateManifest(manifest);
  if(runs.length!==manifest.runIds.length||runs.some((r,i)=>r.id!==manifest.runIds[i]||r.initial.seed!==manifest.seeds[i]||r.revision!==0))throw Error('Batch runs do not match the manifest.');
  const batch=await wrap(manifest),wrapped=await Promise.all(runs.map(r=>wrap(validateRun(r))));
  const db=await database();try{const tx=db.transaction(['batches','runs'],'readwrite'),done=complete(tx);try{tx.objectStore('batches').add(batch,manifest.id);for(let i=0;i<runs.length;i++)tx.objectStore('runs').add(wrapped[i],runs[i].id);}catch{tx.abort();}await done;}finally{db.close();}
}
export async function checkpointRun(record:RunRecord,previousRevision:number,decision?:AutomatedDecision){
  if(new TextEncoder().encode(JSON.stringify(record)).length>50_000_000)throw Error('Run checkpoint exceeds 50 MB; last committed action retained.');
  const wrapped=await wrap(validateRun(record)),journal=decision?await wrap(decision):undefined;
  const db=await database();try{const tx=db.transaction(['runs','decisions'],'readwrite'),done=complete(tx),store=tx.objectStore('runs'),req=store.get(record.id);
    req.onsuccess=()=>{try{const old=req.result as Envelope<RunRecord>|undefined;if(!old||old.value.revision!==previousRevision||record.revision!==previousRevision+1||JSON.stringify(old.value.initial)!==JSON.stringify(record.initial)||record.checkpoint.automation!.steps!==old.value.checkpoint.automation!.steps+(decision?1:0)||decision&&decision.step!==old.value.checkpoint.automation!.steps){tx.abort();return;}store.put(wrapped,record.id);if(journal)tx.objectStore('decisions').add(journal,`${record.id}:${decision!.step}`);}catch{tx.abort();}};
    await done;
  }finally{db.close();}
}
async function read<T>(store:string,key?:string):Promise<T>{const db=await database();try{return await new Promise<T>((resolve,reject)=>{const req=key===undefined?db.transaction(store).objectStore(store).getAll():db.transaction(store).objectStore(store).get(key);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(Error('Simulation record read failed.'));});}finally{db.close();}}
export async function loadRun(id:string){return validateRun(await unpack(await read<Envelope<RunRecord>>('runs',id)));}
export async function listBatches(){const values=await read<Envelope<BatchManifest>[]>('batches');return Promise.all(values.map(async v=>validateManifest(await unpack(v))));}
export async function loadDecisions(id:string){const r=await loadRun(id);const result:AutomatedDecision[]=[];for(let step=0;step<r.checkpoint.automation!.steps;step++)result.push(await unpack(await read<Envelope<AutomatedDecision>>('decisions',`${id}:${step}`)));return result;}

// Export raw, checksummed envelopes as well as journals, including records from older builds.
export async function exportBatch(id:string){
  const manifest=await read<Envelope<BatchManifest>>('batches',id);
  const value=await unpack(manifest);
  const runs=await Promise.all(value.runIds.map(id=>read<Envelope<RunRecord>>('runs',id)));
  // Journals are exported with keys so they can be attributed to their run even after corruption.
  const db=await database();
  try{const decisions=await new Promise<Record<string,unknown>>((resolve,reject)=>{const result:Record<string,unknown>={};const req=db.transaction('decisions').objectStore('decisions').openCursor();req.onsuccess=()=>{const c=req.result;if(!c){resolve(result);return;}if(String(c.key).startsWith(id+':'))result[String(c.key)]=c.value;c.continue();};req.onerror=()=>reject(Error('Journal export failed.'));});return JSON.stringify({schema:'nexus.simulation_archive',version:1,manifest,runs,decisions},null,2);}finally{db.close();}
}
