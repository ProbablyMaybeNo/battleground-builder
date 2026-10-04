import {advanceSimulationRun} from './simulationRuns';
import {loadRun,checkpointRun} from './runStorage';
import {resolveBattleCheck} from './battleCheck';
import {createSessionIndexedDBForId} from '../account/sessionPersistence';
let cancelled=false,running=false;
self.onmessage=async(event:MessageEvent<{type:'start'|'cancel';id?:string;delayMs?:number;sessionId?:string}>)=>{
  if(event.data.type==='cancel'){cancelled=true;return;}if(running)return;running=true;cancelled=false;
  const id=event.data.id!;
  try{
    if(!event.data.sessionId)throw new Error('This simulation tab has no storage session. Reload and try again.');
    Object.defineProperty(self,'indexedDB',{configurable:true,enumerable:true,value:createSessionIndexedDBForId(indexedDB,event.data.sessionId)});
    let record=await loadRun(id);
    while(!cancelled){
      const next=await advanceSimulationRun(record,resolveBattleCheck);
      if(next.record.revision===record.revision)break;
      await checkpointRun(next.record,record.revision,next.decision,next.frame);record=next.record;
      self.postMessage({type:'progress',id});
      if(record.status!=='running')break;
      await new Promise(resolve=>setTimeout(resolve,event.data.delayMs??0));
    }
    if(cancelled&&['running','ready','failed','cancelled'].includes(record.status))await checkpointRun({...record,revision:record.revision+1,status:'cancelled',message:'Cancelled at the last committed action.'},record.revision);
    self.postMessage({type:'done',id});
  }catch(e){self.postMessage({type:'error',id,message:(e as Error).message});}finally{running=false;}
};
