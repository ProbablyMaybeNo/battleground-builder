import {create} from 'zustand';
import {checkpointRun,loadRun} from './runStorage';
import {ENGINE_VERSION,type BatchManifest} from './simulationRuns';
import {getOrCreateSessionId} from '../account/sessionPersistence';
interface RunnerState {activeId:string|null;revision:number;message:string;cancel:()=>void;start:(batch:BatchManifest)=>Promise<void>}
const workers=new Set<Worker>();
let stopping=false;
function changed(){useRunScheduler.setState(s=>({revision:s.revision+1}));}
async function fail(id:string,message:string){
  try{const r=await loadRun(id);if(['ready','running','failed','cancelled'].includes(r.status))await checkpointRun({...r,revision:r.revision+1,status:stopping?'cancelled':'failed',message},r.revision);}catch{/* Retain the last committed checkpoint on storage failure. */}
  changed();
}
function run(id:string,delayMs:number):Promise<void>{return new Promise(resolve=>{
  let worker:Worker;try{worker=new Worker(new URL('./runWorker.ts',import.meta.url),{type:'module'});}catch(e){void fail(id,`Worker could not start: ${(e as Error).message}`).finally(resolve);return;}workers.add(worker);
  let settled=false;
  const finish=()=>{if(settled)return;settled=true;clearTimeout(watchdog);workers.delete(worker);worker.terminate();changed();resolve();};
  // A single action must report within the service timeout plus bounded policy/storage work.
  let watchdog:ReturnType<typeof setTimeout>;
  const arm=()=>{clearTimeout(watchdog);watchdog=setTimeout(()=>{void fail(id,'Worker stopped responding; resume from the last committed action.').finally(finish);},60000+delayMs);};
  worker.onmessage=e=>{arm();changed();if(e.data.type==='error'){useRunScheduler.setState({message:e.data.message});void fail(id,e.data.message).finally(finish);}else if(e.data.type==='done')finish();};
  worker.onerror=e=>{e.preventDefault();void fail(id,e.message||'Worker failed.').finally(finish);};
  arm();worker.postMessage({type:'start',id,delayMs,sessionId:getOrCreateSessionId(sessionStorage)});
});}
export const useRunScheduler=create<RunnerState>((set,get)=>({
  activeId:null,revision:0,message:'',
  cancel:()=>{stopping=true;set({message:'Stopping after the current actions are saved.'});for(const w of workers)w.postMessage({type:'cancel'});},
  start:async batch=>{
    if(get().activeId)return;
    if(batch.engine!==ENGINE_VERSION){set({message:'This batch requires its original engine build. Export it for preservation.'});return;}
    if(!navigator.locks){set({message:'This browser does not support safe worker coordination.'});return;}
    set({activeId:batch.id,message:'Opening saved checkpoints…'});stopping=false;
    try{await navigator.locks.request('nexus.simulation-runner',{ifAvailable:true},async lock=>{
      if(!lock)throw Error('A simulation batch is running in another tab.');
      const queue:string[]=[];
      for(const id of batch.runIds){try{const r=await loadRun(id);if(['ready','running','cancelled','failed'].includes(r.status))queue.push(id);}catch(e){set({message:(e as Error).message});}}
      set({message:`Running ${queue.length} unfinished runs with up to ${batch.concurrency} workers.`});
      await Promise.all(Array.from({length:batch.concurrency},async()=>{while(queue.length&&!stopping){const id=queue.shift()!;await run(id,batch.delayMs);}}));
      set({message:stopping?'Stopped. Completed results and checkpoints are saved.':'Queue finished. Review each outcome below.'});
    });}catch(e){set({message:(e as Error).message});}finally{set({activeId:null});changed();}
  },
}));
