import type {Mechanic,CheckRun} from './mechanics';
import type {SimulationInput} from './boardAdapter';
import type {CheckContext,StatContribution} from './statBindings';
export interface SavedRun {id:string;createdAt:string;mechanic:Mechanic;input:SimulationInput;run:CheckRun;bindingAudit?:{context:CheckContext;contributions:StatContribution[]}}
function database():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('nexus.simulation.v1',1);
  req.onupgradeneeded=()=>{req.result.createObjectStore('mechanics',{keyPath:'id'});req.result.createObjectStore('runs',{keyPath:'id'});};
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(Error('Simulation storage could not be opened.'));
 });
}
export async function saveRecord(store:'mechanics'|'runs',value:Mechanic|SavedRun){
 const db=await database();
 try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(store,'readwrite');tx.objectStore(store).put(value);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(Error('Unable to save. Export the test run to keep a copy.'));tx.onabort=()=>reject(Error('Save was interrupted.'));});}finally{db.close();}
}
export async function readRecords<T>(store:'mechanics'|'runs'):Promise<T[]>{
 const db=await database();
 try{return await new Promise<T[]>((resolve,reject)=>{const tx=db.transaction(store),req=tx.objectStore(store).getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(Error('Unable to read saved records.'));});}finally{db.close();}
}
export async function deleteMechanic(id:string){
 const db=await database();
 try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('mechanics','readwrite');tx.objectStore('mechanics').delete(id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(Error('Unable to delete this mechanic.'));tx.onabort=()=>reject(Error('Delete was interrupted.'));});}finally{db.close();}
}
export function downloadRun(value:SavedRun){
 const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='battleground-builder-check-run.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
