/**
 * One backup file covering everything this browser holds for the app.
 *
 * Work is spread across eleven localStorage keys and four IndexedDB databases,
 * and each feature's own export covers only its own slice. Without a combined
 * backup a user who exports "their board" loses the library, battle setups and
 * recorded runs when they change browser or clear site data.
 */
declare const __BUILD_ID__:string;
export const BACKUP_SCHEMA='nexus.workspace_backup';
export const BACKUP_VERSION=1;
export const MAX_BACKUP_BYTES=200_000_000;
/** Every key the app writes is namespaced, so the prefix is the inventory. */
export const LOCAL_PREFIX='nexus.';
/** Named so a backup still records a database that is currently empty. */
export const KNOWN_DATABASES=['nexus.simulation-runs.v1','nexus.content.v1','nexus.portable-battles.v1','nexus.simulation.v1'] as const;

export interface StoreDump {keyPath:string|string[]|null;autoIncrement:boolean;keys:IDBValidKey[];values:unknown[]}
export interface DatabaseDump {version:number;stores:Record<string,StoreDump>}
export interface WorkspaceBackup {
 schema:typeof BACKUP_SCHEMA;version:typeof BACKUP_VERSION;createdAt:string;
 app:{buildId:string;origin:string};
 local:Record<string,string>;
 databases:Record<string,DatabaseDump>;
}
export interface BackupSummary {boards:number;localKeys:number;databases:number;records:number;bytes:number}

function request<T>(req:IDBRequest<T>,message:string):Promise<T>{
 return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(Error(message));});
}
function finished(tx:IDBTransaction,message:string):Promise<void>{
 return new Promise((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onabort=()=>reject(Error(message));tx.onerror=()=>reject(Error(message));});
}
function open(name:string,version?:number,upgrade?:(db:IDBDatabase)=>void):Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  const req=version===undefined?indexedDB.open(name):indexedDB.open(name,version);
  req.onupgradeneeded=()=>upgrade?.(req.result);
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(Error(`Could not open "${name}". Close other tabs of this app and try again.`));
  req.onblocked=()=>reject(Error(`"${name}" is in use by another tab. Close other tabs of this app and try again.`));
 });
}

/** Names of the databases actually present, falling back to the known list. */
async function databaseNames():Promise<string[]>{
 const known=new Set<string>(KNOWN_DATABASES);
 try{
  // Not available in every browser; the known list is the floor, not the ceiling.
  const listed=await indexedDB.databases?.();
  for(const entry of listed??[])if(entry.name?.startsWith(LOCAL_PREFIX))known.add(entry.name);
 }catch{/* fall back to the known list */}
 return [...known].sort();
}

/**
 * Opening a name that does not exist creates it, so reading has to undo that.
 * Otherwise merely inspecting storage leaves empty databases behind — and a
 * later restore then finds a matching version, skips its upgrade, and silently
 * writes nothing.
 */
async function dumpDatabase(name:string):Promise<DatabaseDump|null>{
 let created=false;
 const db=await open(name,undefined,upgrading=>{created=upgrading.objectStoreNames.length===0;});
 if(created){
  db.close();
  await new Promise<void>(resolve=>{const request=indexedDB.deleteDatabase(name);request.onsuccess=()=>resolve();request.onerror=()=>resolve();request.onblocked=()=>resolve();});
  return null;
 }
 try{
  const names=[...db.objectStoreNames];
  if(!names.length)return null;
  const tx=db.transaction(names,'readonly');
  const stores:Record<string,StoreDump>={};
  await Promise.all(names.map(async store=>{
   const object=tx.objectStore(store);
   const [keys,values]=await Promise.all([
    request(object.getAllKeys(),`Could not read "${name}/${store}".`),
    request(object.getAll(),`Could not read "${name}/${store}".`),
   ]);
   stores[store]={keyPath:object.keyPath as string|string[]|null,autoIncrement:object.autoIncrement,keys:keys as IDBValidKey[],values};
  }));
  return {version:db.version,stores};
 }finally{db.close();}
}

/** Read every store this browser holds for the app. */
export async function collectWorkspaceBackup():Promise<WorkspaceBackup>{
 const local:Record<string,string>={};
 if(typeof localStorage!=='undefined'){
  for(let i=0;i<localStorage.length;i++){
   const key=localStorage.key(i);
   if(key?.startsWith(LOCAL_PREFIX)){const value=localStorage.getItem(key);if(value!==null)local[key]=value;}
  }
 }
 const databases:Record<string,DatabaseDump>={};
 if(typeof indexedDB!=='undefined'){
  for(const name of await databaseNames()){
   // A database that has never been created must not fail the whole backup.
   try{const dump=await dumpDatabase(name);if(dump&&Object.keys(dump.stores).length)databases[name]=dump;}
   catch(error){throw Error(`Backup stopped before writing a file: ${(error as Error).message}`);}
  }
 }
 return {schema:BACKUP_SCHEMA,version:BACKUP_VERSION,createdAt:new Date().toISOString(),
  app:{buildId:typeof __BUILD_ID__==='string'?__BUILD_ID__:'development',origin:typeof location==='undefined'?'unknown':location.origin},
  local,databases};
}

export function summariseBackup(backup:WorkspaceBackup,bytes:number):BackupSummary{
 let records=0;
 for(const db of Object.values(backup.databases))for(const store of Object.values(db.stores))records+=store.values.length;
 const boards=Object.keys(backup.local).filter(key=>key.startsWith('nexus.board.')).length;
 return {boards,localKeys:Object.keys(backup.local).length,databases:Object.keys(backup.databases).length,records,bytes};
}

export async function serialiseWorkspaceBackup():Promise<{raw:string;summary:BackupSummary}>{
 const backup=await collectWorkspaceBackup();
 const raw=JSON.stringify(backup);
 const bytes=new Blob([raw]).size;
 if(bytes>MAX_BACKUP_BYTES)throw Error('This workspace is larger than the 200 MB backup limit. Export recorded runs separately, delete them, then back up again.');
 return {raw,summary:summariseBackup(backup,bytes)};
}

/** Filename carries the date so successive backups do not overwrite each other. */
export function backupFilename(date=new Date()){
 return `battleground-builder-backup-${date.toISOString().slice(0,10)}.json`;
}

export async function downloadWorkspaceBackup():Promise<BackupSummary>{
 const {raw,summary}=await serialiseWorkspaceBackup();
 const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
 const anchor=document.createElement('a');
 anchor.href=url;anchor.download=backupFilename();anchor.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
 return summary;
}

export function parseWorkspaceBackup(raw:string):WorkspaceBackup{
 if(raw.length>MAX_BACKUP_BYTES)throw Error('That backup file is larger than the 200 MB limit.');
 let value:unknown;
 try{value=JSON.parse(raw);}catch{throw Error('That file is not a valid backup: it is not readable JSON.');}
 const backup=value as WorkspaceBackup;
 if(!backup||typeof backup!=='object'||backup.schema!==BACKUP_SCHEMA)throw Error('That file is not a Battleground Builder backup.');
 if(backup.version!==BACKUP_VERSION)throw Error(`That backup was written by a different version (format ${String(backup.version)}). This build reads format ${BACKUP_VERSION}.`);
 if(!backup.local||typeof backup.local!=='object'||Array.isArray(backup.local))throw Error('That backup is missing its saved settings.');
 for(const [key,entry] of Object.entries(backup.local))if(typeof entry!=='string')throw Error(`Backup entry "${key}" is not readable text.`);
 if(!backup.databases||typeof backup.databases!=='object'||Array.isArray(backup.databases))throw Error('That backup is missing its saved records.');
 for(const [name,db] of Object.entries(backup.databases)){
  if(!db||typeof db!=='object'||typeof db.version!=='number'||!db.stores||typeof db.stores!=='object')throw Error(`Backup database "${name}" is not readable.`);
  for(const [store,dump] of Object.entries(db.stores)){
   if(!dump||!Array.isArray(dump.keys)||!Array.isArray(dump.values)||dump.keys.length!==dump.values.length)throw Error(`Backup store "${name}/${store}" is incomplete.`);
  }
 }
 return backup;
}

async function restoreDatabase(name:string,dump:DatabaseDump):Promise<number>{
 const names=Object.keys(dump.stores);
 const create=(upgrading:IDBDatabase)=>{
  for(const store of names){
   if(upgrading.objectStoreNames.contains(store))continue;
   const {keyPath,autoIncrement}=dump.stores[store];
   upgrading.createObjectStore(store,{keyPath:keyPath??undefined,autoIncrement});
  }
 };
 let db=await open(name,dump.version,create);
 // A database can already sit at the backup's version without holding the
 // stores, in which case the upgrade above never ran. Force one.
 if(names.some(store=>!db.objectStoreNames.contains(store))){
  const next=db.version+1;
  db.close();
  db=await open(name,next,create);
 }
 try{
  const present=names.filter(store=>db.objectStoreNames.contains(store));
  if(!present.length)return 0;
  const tx=db.transaction(present,'readwrite');
  const done=finished(tx,`Restore of "${name}" was interrupted. Nothing in it was changed.`);
  let written=0;
  try{
   for(const store of present){
    const object=tx.objectStore(store);
    object.clear();
    const {keys,values,keyPath}=dump.stores[store];
    // An in-line keyPath rejects an explicit key, so pass one only when needed.
    for(let i=0;i<values.length;i++){keyPath===null?object.put(values[i],keys[i]):object.put(values[i]);written++;}
   }
  }catch(error){
   // A put that throws leaves the transaction live, and it would go on to
   // commit the clear on its own. Abort so the old records survive.
   done.catch(()=>{});
   tx.abort();
   throw error;
  }
  await done;
  return written;
 }finally{db.close();}
}

export type RestoreOutcome='restored'|'rolled-back'|'partial';
export interface RestoreReport {
 /** restored: everything applied. rolled-back: verified unchanged. partial: the undo failed or could not be verified. */
 outcome:RestoreOutcome;
 localKeys:number;databases:number;records:number;
 /** Databases held here but absent from the backup, removed so "replace" is true. */
 removedDatabases:string[];
 failures:string[];
 rollback?:{ok:boolean;detail:string};
}

function deleteDatabase(name:string):Promise<void>{
 return new Promise(resolve=>{const request=indexedDB.deleteDatabase(name);request.onsuccess=()=>resolve();request.onerror=()=>resolve();request.onblocked=()=>resolve();});
}

/** Structural equality for stored values. A type it cannot compare counts as different. */
function sameValue(a:unknown,b:unknown):boolean{
 if(Object.is(a,b))return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;
 const kind=Object.prototype.toString.call(a);
 if(kind!==Object.prototype.toString.call(b))return false;
 if(a instanceof Date)return Object.is(a.getTime(),(b as Date).getTime());
 if(a instanceof ArrayBuffer)return sameValue(new Uint8Array(a),new Uint8Array(b as ArrayBuffer));
 if(a instanceof Map||a instanceof Set)return sameValue([...a],[...(b as Map<unknown,unknown>|Set<unknown>)]);
 if(!Array.isArray(a)&&!ArrayBuffer.isView(a)&&kind!=='[object Object]')return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&(a as {length?:number}).length===(b as {length?:number}).length
  &&keys.every(key=>Object.hasOwn(b,key)&&sameValue((a as Record<string,unknown>)[key],(b as Record<string,unknown>)[key]));
}

/** Whether a database now holds exactly what the snapshot recorded, or is absent if it recorded none. */
async function matchesSnapshot(name:string,expected:DatabaseDump|undefined):Promise<boolean>{
 const actual=await dumpDatabase(name);
 if(!expected||!actual)return !expected&&!actual;
 return sameValue(actual,expected);
}

/**
 * Put the named databases back from a snapshot. Used only to undo a failed
 * restore. Success is claimed only for what reads back identical to the snapshot.
 */
async function restoreDatabases(snapshot:WorkspaceBackup,names:string[]):Promise<{ok:boolean;detail:string}>{
 const problems:string[]=[];
 for(const name of new Set(names)){
  const dump=snapshot.databases[name];
  try{
   // An aborted write left this one alone; rewriting it would only risk it.
   if(await matchesSnapshot(name,dump))continue;
   if(dump)await restoreDatabase(name,dump);
   else await deleteDatabase(name);
   if(!await matchesSnapshot(name,dump))problems.push(`${name}: it does not match the copy taken before the restore.`);
  }catch(error){problems.push(`${name}: ${(error as Error).message}`);}
 }
 return problems.length
  ?{ok:false,detail:`Your previous data could not be fully put back: ${problems.join('; ')}`}
  :{ok:true,detail:'Your previous data was put back unchanged.'};
}

/** Put saved settings back, trying every key, then check what is actually there. */
function restoreLocal(previous:Record<string,string>):boolean{
 try{
  for(let i=localStorage.length-1;i>=0;i--){
   const key=localStorage.key(i);
   if(key?.startsWith(LOCAL_PREFIX)&&!Object.hasOwn(previous,key))localStorage.removeItem(key);
  }
 }catch{/* the check below reports whatever is left over */}
 for(const [key,value] of Object.entries(previous)){
  try{if(localStorage.getItem(key)!==value)localStorage.setItem(key,value);}catch{/* checked below */}
 }
 try{
  const present:string[]=[];
  for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key?.startsWith(LOCAL_PREFIX))present.push(key);}
  return present.length===Object.keys(previous).length&&Object.entries(previous).every(([key,value])=>localStorage.getItem(key)===value);
 }catch{return false;}
}

/**
 * Replaces this browser's data with the backup.
 *
 * A restore spans localStorage and several IndexedDB databases, so it cannot be
 * one atomic transaction and this does not pretend otherwise. Instead it is
 * ordered so the likely failures are survivable:
 *
 *   1. A rollback point is captured before anything is modified.
 *   2. Databases are written before localStorage is touched at all. Database
 *      work is where quota, version and "another tab has it open" failures
 *      happen.
 *   3. Each database is written in one transaction, so a failed write leaves it
 *      as it was. Databases already written are put back from the rollback
 *      point, localStorage is never touched, and the result is read back before
 *      it is reported as rolled back.
 *   4. Only once every database is in place is localStorage replaced.
 *
 * `outcome` says which of those happened, so the caller can tell the user what
 * actually occurred instead of a hopeful summary.
 */
export async function restoreWorkspaceBackup(backup:WorkspaceBackup):Promise<RestoreReport>{
 const failures:string[]=[];
 const snapshot=await collectWorkspaceBackup();

 let records=0,databases=0;
 const written:string[]=[];
 const removedDatabases:string[]=[];

 // "Replace everything" has to mean it: a database this browser holds that the
 // backup does not contain was created after the backup and must go too.
 const incoming=new Set(Object.keys(backup.databases));
 const surplus=Object.keys(snapshot.databases).filter(name=>!incoming.has(name));

 for(const [name,dump] of Object.entries(backup.databases)){
  try{records+=await restoreDatabase(name,dump);databases++;written.push(name);}
  // The failing database is checked too: it may have been created or upgraded.
  catch(error){failures.push(`${name}: ${(error as Error).message}`);written.push(name);break;}
 }
 if(!failures.length){
  for(const name of surplus){
   try{await deleteDatabase(name);removedDatabases.push(name);}
   catch(error){failures.push(`${name}: ${(error as Error).message}`);break;}
  }
 }

 if(failures.length){
  const rollback=await restoreDatabases(snapshot,[...written,...removedDatabases]);
  return {outcome:rollback.ok?'rolled-back':'partial',localKeys:0,databases:0,records:0,removedDatabases:[],failures,rollback};
 }

 let localKeys=0;
 if(typeof localStorage!=='undefined'){
  try{
   for(let i=localStorage.length-1;i>=0;i--){
    const key=localStorage.key(i);
    if(key?.startsWith(LOCAL_PREFIX))localStorage.removeItem(key);
   }
   for(const [key,value] of Object.entries(backup.local)){localStorage.setItem(key,value);localKeys++;}
  }catch(error){
   // Storage filled part-way through. Put back what was there and undo the
   // databases, so the user keeps the workspace they started with.
   failures.push(`browser storage rejected a saved setting: ${(error as Error).message}`);
   const localOk=restoreLocal(snapshot.local);
   const rollback=await restoreDatabases(snapshot,[...written,...removedDatabases]);
   const ok=rollback.ok&&localOk;
   return {outcome:ok?'rolled-back':'partial',localKeys:0,databases:0,records:0,removedDatabases:[],failures,
    rollback:{ok,detail:localOk?rollback.detail:`Saved settings could not be put back.${rollback.ok?'':` ${rollback.detail}`}`}};
  }
 }

 return {outcome:'restored',localKeys,databases,records,removedDatabases,failures};
}

/** What this browser currently holds, for an honest "your data lives here" panel. */
export async function describeLocalData():Promise<BackupSummary&{quotaBytes:number|null;usedBytes:number|null}>{
 const backup=await collectWorkspaceBackup();
 const summary=summariseBackup(backup,new Blob([JSON.stringify(backup)]).size);
 let quotaBytes:number|null=null,usedBytes:number|null=null;
 try{
  const estimate=await navigator.storage?.estimate?.();
  quotaBytes=estimate?.quota??null;usedBytes=estimate?.usage??null;
 }catch{/* estimates are advisory and not available everywhere */}
 return {...summary,quotaBytes,usedBytes};
}
