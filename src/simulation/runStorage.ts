import {validateExperiment,type Experiment} from './runExperiments';
import {openReplay,replayState,stateHash,applyPatches,type ReplayFrame} from './runReplay';
import {validateManifest,validateRun,type BatchManifest,type RunRecord} from './simulationRuns';
import type {AutomatedDecision} from './automationTypes';
const DB='nexus.simulation-runs.v1';
function database():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const req=indexedDB.open(DB,2);req.onupgradeneeded=()=>{for(const name of ['batches','runs','decisions','frames','experiments'])if(!req.result.objectStoreNames.contains(name))req.result.createObjectStore(name);};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(Error('Simulation database unavailable.'));req.onblocked=()=>reject(Error('Close other tabs before upgrading simulation storage.'));});}
export async function digest(value:unknown){const bytes=new TextEncoder().encode(JSON.stringify(value));const hash=await crypto.subtle.digest('SHA-256',bytes);return [...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('');}
type Envelope<T>={value:T;hash:string};
async function wrap<T>(value:T):Promise<Envelope<T>>{return {value,hash:await digest(value)};}
async function unpack<T>(input:Envelope<T>|undefined):Promise<T>{if(!input||input.hash!==await digest(input.value))throw Error('Saved simulation record is missing or corrupt; no data was replaced.');return input.value;}
function complete(tx:IDBTransaction){return new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onabort=()=>reject(Error('Simulation write interrupted or stale; last committed checkpoint retained.'));tx.onerror=()=>reject(Error('Simulation storage failed; last committed checkpoint retained.'));});}
export async function saveNewBatch(manifest:BatchManifest,runs:RunRecord[]){
  limitArchive({manifest,runs});
  validateManifest(manifest);
  if(runs.length!==manifest.runIds.length||runs.some((r,i)=>r.id!==manifest.runIds[i]||r.initial.seed!==manifest.seeds[i]||r.revision!==0))throw Error('Batch runs do not match the manifest.');
  const batch=await wrap(manifest),wrapped=await Promise.all(runs.map(r=>wrap(validateRun(r))));
  const db=await database();try{const tx=db.transaction(['batches','runs'],'readwrite'),done=complete(tx);try{tx.objectStore('batches').add(batch,manifest.id);for(let i=0;i<runs.length;i++)tx.objectStore('runs').add(wrapped[i],runs[i].id);}catch{tx.abort();}await done;}finally{db.close();}
}
export async function checkpointRun(record:RunRecord,previousRevision:number,decision?:AutomatedDecision,frame?:ReplayFrame){
  if(new TextEncoder().encode(JSON.stringify(record)).length>50_000_000)throw Error('Run checkpoint exceeds 50 MB; last committed action retained.');
  if(record.replayVersion===1&&decision&&!frame)throw Error('Recorded runs require an atomic replay frame.');
  const current=await loadRun(record.id);
  if(current.revision!==previousRevision)throw Error('Simulation write interrupted or stale; last committed checkpoint retained.');
  if(!decision&&await stateHash(replayState(current.checkpoint))!==await stateHash(replayState(record.checkpoint)))throw Error('A status-only update cannot change battle state.');
  if(frame&&(frame.before!==await stateHash(replayState(current.checkpoint))||frame.after!==await stateHash(replayState(record.checkpoint))||frame.after!==await stateHash(applyPatches(replayState(current.checkpoint),frame.patches))))throw Error('Replay frame does not match checkpoint states.');
  const wrapped=await wrap(validateRun(record)),journal=decision?await wrap(decision):undefined;
  if(frame){const {checksum,...payload}=frame;if(checksum!==await stateHash(payload))throw Error('Replay metadata checksum is invalid.');}
  const replay=frame?await wrap(frame):undefined;
  if(frame&&(!decision||frame.step!==decision.step||JSON.stringify(frame.decision)!==JSON.stringify(decision)))throw Error('Replay does not match its decision.');
  const db=await database();try{const tx=db.transaction(['runs','decisions','frames'],'readwrite'),done=complete(tx),store=tx.objectStore('runs'),req=store.get(record.id);
    req.onsuccess=()=>{try{const old=req.result as Envelope<RunRecord>|undefined;if(!old||old.value.revision!==previousRevision||record.revision!==previousRevision+1||old.value.replayVersion!==record.replayVersion||JSON.stringify(old.value.initial)!==JSON.stringify(record.initial)||record.checkpoint.automation!.steps!==old.value.checkpoint.automation!.steps+(decision?1:0)||decision&&decision.step!==old.value.checkpoint.automation!.steps){tx.abort();return;}store.put(wrapped,record.id);if(replay)tx.objectStore('frames').add(replay,`${record.id}:${frame!.step}`);if(journal)tx.objectStore('decisions').add(journal,`${record.id}:${decision!.step}`);}catch{tx.abort();}};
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
  try{const decisions=await new Promise<Record<string,unknown>>((resolve,reject)=>{const result:Record<string,unknown>={};const req=db.transaction('decisions').objectStore('decisions').openCursor();req.onsuccess=()=>{const c=req.result;if(!c){resolve(result);return;}if(String(c.key).startsWith(id+':'))result[String(c.key)]=c.value;c.continue();};req.onerror=()=>reject(Error('Journal export failed.'));});const storedFrames=await Promise.all(value.runIds.map(async runId=>({runId,envelopes:await readRawFrames(runId)})));const frames=storedFrames.map(entry=>({runId:entry.runId,frames:entry.envelopes.map(e=>e.value)}));const archive={schema:'nexus.simulation_archive',version:2,manifest,runs,decisions,frames,storedFrames};limitArchive(archive);return JSON.stringify(archive,null,2);}finally{db.close();}
}

async function readRawFrames(id:string):Promise<Envelope<ReplayFrame>[]>{
  const db=await database();try{
    const values=await new Promise<Envelope<ReplayFrame>[]>((resolve,reject)=>{const result:Envelope<ReplayFrame>[]=[];const req=db.transaction('frames').objectStore('frames').openCursor(IDBKeyRange.bound(id+':',id+':\uffff'));req.onsuccess=()=>{const cursor=req.result;if(!cursor){resolve(result);return;}result.push(cursor.value);cursor.continue();};req.onerror=()=>reject(Error('Replay read failed.'));});
    return values.sort((a,b)=>(a?.value?.step??0)-(b?.value?.step??0));
  }finally{db.close();}
}
export async function readRunFrames(id:string){return Promise.all((await readRawFrames(id)).map(unpack));}
export async function loadRecordedRun(id:string){return validateRun(await unpack(await read<Envelope<RunRecord>>('runs',id)),false);}
export async function loadReplay(id:string){const record=await loadRecordedRun(id);return openReplay(record.initial,record.checkpoint,(await readRunFrames(id)).filter(f=>f.step<record.checkpoint.automation!.steps),record.checkpoint.automation!.steps);}

const MAX_ARCHIVE_BYTES=50_000_000;
function limitArchive(value:unknown){if(new TextEncoder().encode(JSON.stringify(value)).length>MAX_ARCHIVE_BYTES)throw Error('Simulation archive exceeds 50 MB. Use fewer seeds or shorter runs.');}
export async function saveExperiment(bundle:{experiment:Experiment;batches:Array<{manifest:BatchManifest;runs:RunRecord[]}>}){
  limitArchive(bundle);validateExperiment(bundle.experiment,bundle.batches.map(b=>b.manifest));
  const entries=await Promise.all(bundle.batches.map(async b=>{validateManifest(b.manifest);if(b.runs.length!==b.manifest.runIds.length||b.runs.some((r,i)=>r.id!==b.manifest.runIds[i]||r.initial.seed!==b.manifest.seeds[i]||r.revision!==0))throw Error('Experiment runs do not match their manifest.');return {manifest:await wrap(b.manifest),runs:await Promise.all(b.runs.map(r=>wrap(validateRun(r))))};}));
  const envelope=await wrap(bundle.experiment),db=await database();try{const tx=db.transaction(['experiments','batches','runs'],'readwrite'),done=complete(tx);tx.objectStore('experiments').add(envelope,bundle.experiment.id);for(const b of entries){tx.objectStore('batches').add(b.manifest,b.manifest.value.id);for(const r of b.runs)tx.objectStore('runs').add(r,r.value.id);}await done;}finally{db.close();}
}
export async function listExperiments(){const batches=await listBatches();return Promise.all((await read<Envelope<Experiment>[]>('experiments')).map(async e=>validateExperiment(await unpack(e),batches)));}
export async function exportExperiment(id:string){const experiment=await unpack(await read<Envelope<Experiment>>('experiments',id));const archives=await Promise.all([experiment.baseline,experiment.variant].map(async key=>JSON.parse(await exportBatch(key)) as unknown));const result={schema:'nexus.experiment_archive',version:1,experiment:await wrap(experiment),archives};limitArchive(result);return JSON.stringify(result,null,2);}

interface Archive {schema:'nexus.simulation_archive';version:1|2;manifest:Envelope<BatchManifest>;runs:Envelope<RunRecord>[];decisions:Record<string,Envelope<AutomatedDecision>>;frames?:Array<{runId:string;frames:ReplayFrame[]}>;storedFrames?:Array<{runId:string;envelopes:Envelope<ReplayFrame>[]}>}
/** Validate every envelope and replay before opening the single import transaction. */
export async function importSimulationArchive(raw:string){
  if(new TextEncoder().encode(raw).length>MAX_ARCHIVE_BYTES)throw Error('Archive exceeds 50 MB.');
  const parsed=JSON.parse(raw) as Archive|{schema:'nexus.experiment_archive';version:1;experiment:Envelope<Experiment>;archives:Archive[]};
  const experiment=parsed.schema==='nexus.experiment_archive'?await unpack(parsed.experiment):undefined;
  const archives=parsed.schema==='nexus.experiment_archive'?parsed.archives:[parsed];
  if(parsed.version!==1&&parsed.version!==2||!Array.isArray(archives)||archives.length!== (experiment?2:1))throw Error('Unsupported simulation archive.');
  const batches:BatchManifest[]=[],records:Array<Envelope<RunRecord>>=[],journals:Array<[string,Envelope<AutomatedDecision>]>=[],frames:Array<[string,Envelope<ReplayFrame>]>=[];
  for(const archive of archives){
    if(archive.schema!=='nexus.simulation_archive'||![1,2].includes(archive.version)||!Array.isArray(archive.runs)||!archive.decisions)throw Error('Invalid batch archive.');
    const manifest=validateManifest(await unpack(archive.manifest));batches.push(manifest);
    if(archive.runs.length!==manifest.runIds.length)throw Error('Archive run count mismatch.');
    for(let i=0;i<archive.runs.length;i++){
      const envelope=archive.runs[i],r=validateRun(await unpack(envelope),false);
      if(r.id!==manifest.runIds[i]||r.initial.seed!==manifest.seeds[i]||r.engine!==manifest.engine)throw Error('Archive run identity mismatch.');records.push(envelope);
      const entries=archive.frames?.filter(f=>f.runId===r.id)??[];
      if(entries.length>1)throw Error('Duplicate replay entry.');
      const replay=entries[0]?.frames??[];
      if(archive.storedFrames){const stored=archive.storedFrames.filter(f=>f.runId===r.id);if(stored.length!==1||JSON.stringify(await Promise.all(stored[0].envelopes.map(unpack)))!==JSON.stringify(replay))throw Error('Stored replay envelopes do not match the archive.');}
      // Legacy archives remain portable, but cannot manufacture replay states.
      if(replay.length||r.replayVersion===1)await openReplay(r.initial,r.checkpoint,replay,r.checkpoint.automation!.steps);
      for(let step=0;step<r.checkpoint.automation!.steps;step++){
        const key=`${r.id}:${step}`,journal=archive.decisions[key],decision=await unpack(journal);
        if(decision.step!==step||replay[step]&&JSON.stringify(decision)!==JSON.stringify(replay[step].decision))throw Error('Archive decision order mismatch.');journals.push([key,journal]);
      }
      for(const frame of replay)frames.push([`${r.id}:${frame.step}`,await wrap(frame)]);
    }
  }
  if(experiment)validateExperiment(experiment,batches);
  const experimentEnvelope=experiment?await wrap(experiment):undefined;
  const db=await database();try{const tx=db.transaction(['batches','runs','decisions','frames','experiments'],'readwrite'),done=complete(tx);
    try{for(const archive of archives)tx.objectStore('batches').add(archive.manifest,archive.manifest.value.id);for(const r of records)tx.objectStore('runs').add(r,r.value.id);for(const [key,value] of journals)tx.objectStore('decisions').add(value,key);for(const [key,value] of frames)tx.objectStore('frames').add(value,key);if(experimentEnvelope)tx.objectStore('experiments').add(experimentEnvelope,experiment!.id);}catch{tx.abort();}await done;
  }finally{db.close();}
}
