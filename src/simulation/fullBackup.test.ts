import 'fake-indexeddb/auto';
import {IDBFactory,IDBObjectStore as FakeObjectStore} from 'fake-indexeddb';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {BACKUP_SCHEMA,BACKUP_VERSION,backupFilename,collectWorkspaceBackup,parseWorkspaceBackup,restoreWorkspaceBackup,summariseBackup,type WorkspaceBackup} from './fullBackup';

const valid=():WorkspaceBackup=>({
 schema:BACKUP_SCHEMA,version:BACKUP_VERSION,createdAt:'2026-09-24T10:00:00.000Z',
 app:{buildId:'1.0.0-beta.1+abc',origin:'https://example.invalid'},
 local:{'nexus.board.saved.v1':'{"version":1}','nexus.phase2.bundle.v1':'{}'},
 databases:{'nexus.content.v1':{version:1,stores:{content:{keyPath:'id',autoIncrement:false,keys:['library'],values:[{id:'library'}]}}}},
});

describe('workspace backup validation',()=>{
 it('accepts a well-formed backup',()=>{
  expect(parseWorkspaceBackup(JSON.stringify(valid())).app.buildId).toBe('1.0.0-beta.1+abc');
 });
 it('rejects text that is not JSON',()=>{
  expect(()=>parseWorkspaceBackup('not json')).toThrow(/not readable JSON/);
 });
 it('rejects another application’s JSON',()=>{
  expect(()=>parseWorkspaceBackup('{"schema":"something.else"}')).toThrow(/not a Battleground Builder backup/);
 });
 it('names the format when the version is unknown',()=>{
  const future={...valid(),version:99 as unknown as typeof BACKUP_VERSION};
  expect(()=>parseWorkspaceBackup(JSON.stringify(future))).toThrow(/format 99/);
 });
 it('rejects a backup whose keys and values disagree',()=>{
  const broken=valid();
  broken.databases['nexus.content.v1'].stores.content.keys=[];
  expect(()=>parseWorkspaceBackup(JSON.stringify(broken))).toThrow(/incomplete/);
 });
 it('rejects a non-text settings value rather than writing it back',()=>{
  const broken=valid();
  (broken.local as Record<string,unknown>)['nexus.board.saved.v1']={};
  expect(()=>parseWorkspaceBackup(JSON.stringify(broken))).toThrow(/not readable text/);
 });
 it('rejects a missing databases section',()=>{
  const broken=valid();
  delete (broken as Partial<WorkspaceBackup>).databases;
  expect(()=>parseWorkspaceBackup(JSON.stringify(broken))).toThrow(/missing its saved records/);
 });
 it('survives a full round trip through JSON',()=>{
  const parsed=parseWorkspaceBackup(JSON.stringify(valid()));
  expect(parseWorkspaceBackup(JSON.stringify(parsed))).toEqual(parsed);
 });
});

describe('workspace backup summary',()=>{
 it('counts keys, databases and records',()=>{
  const summary=summariseBackup(valid(),1234);
  expect(summary).toMatchObject({localKeys:2,databases:1,records:1,bytes:1234});
 });
 it('counts board entries separately so the panel can name them',()=>{
  expect(summariseBackup(valid(),0).boards).toBe(1);
 });
 it('dates the filename so backups do not overwrite each other',()=>{
  expect(backupFilename(new Date('2026-09-24T22:10:00Z'))).toBe('battleground-builder-backup-2026-09-24.json');
 });
});

describe('failed restore',()=>{
 const CONTENT='nexus.content.v1',SIMULATION='nexus.simulation.v1';
 const store=(...ids:string[])=>({keyPath:'id',autoIncrement:false,keys:ids,values:ids.map(id=>({id}))});
 const workspace=(content:string[],mechanics:string[],local:Record<string,string>={}):WorkspaceBackup=>({...valid(),local,databases:{
  [CONTENT]:{version:1,stores:{content:store(...content)}},
  [SIMULATION]:{version:1,stores:{mechanics:store(...mechanics)}},
 }});
 function memoryStorage():Storage{
  const items=new Map<string,string>();
  return {get length(){return items.size;},key:i=>[...items.keys()][i]??null,getItem:key=>items.get(key)??null,
   setItem:(key,value)=>{items.set(key,value);},removeItem:key=>{items.delete(key);},clear:()=>items.clear()};
 }
 /** Make chosen object-store puts throw synchronously, counting from the first. */
 function failPuts(fails:(call:number)=>boolean){
  const original=FakeObjectStore.prototype.put;
  let call=0;
  vi.spyOn(FakeObjectStore.prototype,'put').mockImplementation(function(this:InstanceType<typeof FakeObjectStore>,...args){
   if(fails(++call))throw new DOMException('Injected quota failure','QuotaExceededError');
   return original.apply(this,args);
  });
 }
 const databases=async()=>(await collectWorkspaceBackup()).databases;
 /** Seed through the real restore path, into empty storage. */
 const seed=async(backup:WorkspaceBackup)=>{expect((await restoreWorkspaceBackup(backup)).outcome).toBe('restored');};

 beforeEach(()=>{vi.stubGlobal('indexedDB',new IDBFactory());vi.stubGlobal('localStorage',memoryStorage());});
 afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});

 it('keeps the existing records when a content put fails once, and reports rolled back',async()=>{
  await seed({...valid(),local:{'nexus.board.saved.v1':'old'},databases:{[CONTENT]:{version:1,stores:{content:store('mine')}}}});
  const before=await databases();
  failPuts(call=>call===1);
  const report=await restoreWorkspaceBackup(workspace(['theirs'],['m']));
  expect(report.outcome).toBe('rolled-back');
  expect(report.rollback?.ok).toBe(true);
  expect(report.failures[0]).toBe('nexus.content.v1: Injected quota failure');
  expect(await databases()).toEqual(before);
  expect(localStorage.getItem('nexus.board.saved.v1')).toBe('old');
 });
 it('keeps every record when a later put fails after earlier ones were queued',async()=>{
  await seed(workspace(['a','b'],['m']));
  const before=await databases();
  failPuts(call=>call===2);
  expect((await restoreWorkspaceBackup(workspace(['x','y'],['z']))).outcome).toBe('rolled-back');
  expect(await databases()).toEqual(before);
 });
 it('puts back an already written database when a later one fails',async()=>{
  await seed(workspace(['mine'],['m']));
  const before=await databases();
  failPuts(call=>call===2);
  expect((await restoreWorkspaceBackup(workspace(['theirs'],['z']))).outcome).toBe('rolled-back');
  expect(await databases()).toEqual(before);
 });
 it('reports a partial state, not unchanged, when the rollback itself fails',async()=>{
  await seed(workspace(['mine'],['m']));
  // Content is written, simulation fails, then putting content back fails too.
  failPuts(call=>call>=2);
  const report=await restoreWorkspaceBackup(workspace(['theirs'],['z']));
  expect(report.outcome).toBe('partial');
  expect(report.rollback?.ok).toBe(false);
  expect(report.rollback?.detail).toMatch(/could not be fully put back: nexus\.content\.v1/);
  expect(report.rollback?.detail).not.toMatch(/unchanged/);
  const after=await databases();
  expect(after[CONTENT].stores.content.keys).toEqual(['theirs']);
  expect(after[SIMULATION].stores.mechanics.keys).toEqual(['m']);
 });
 it('puts databases and settings back when a saved setting is rejected',async()=>{
  await seed(workspace(['mine'],['m'],{'nexus.a':'1','nexus.b':'2'}));
  const before=await collectWorkspaceBackup();
  const original=localStorage.setItem;
  vi.spyOn(localStorage,'setItem').mockImplementation((key,value)=>{
   if(value==='new')throw new DOMException('Injected quota failure','QuotaExceededError');
   original(key,value);
  });
  const report=await restoreWorkspaceBackup(workspace(['theirs'],['z'],{'nexus.c':'new'}));
  expect(report.outcome).toBe('rolled-back');
  const after=await collectWorkspaceBackup();
  expect(after.local).toEqual(before.local);
  expect(after.databases).toEqual(before.databases);
 });
 it('reports a partial state when a saved setting cannot be put back',async()=>{
  await seed(workspace(['mine'],['m'],{'nexus.a':'1'}));
  vi.spyOn(localStorage,'setItem').mockImplementation(()=>{throw new DOMException('Injected quota failure','QuotaExceededError');});
  const report=await restoreWorkspaceBackup(workspace(['theirs'],['z'],{'nexus.c':'new'}));
  expect(report.outcome).toBe('partial');
  expect(report.rollback?.detail).toMatch(/Saved settings could not be put back/);
 });
});
