import {describe,expect,it} from 'vitest';
import 'fake-indexeddb/auto';
import {createSessionIndexedDB,createSessionStorageProxy} from './sessionPersistence';

function memoryStorage():Storage {
  const values=new Map<string,string>();
  return {
    get length(){return values.size;},
    clear(){values.clear();},
    getItem(key){return values.get(String(key))??null;},
    key(index){return [...values.keys()][index]??null;},
    removeItem(key){values.delete(String(key));},
    setItem(key,value){values.set(String(key),String(value));},
  } as Storage;
}

describe('session-only app storage',()=>{
  it('routes app workspace keys to session storage while keeping account auth durable',()=>{
    const persistent=memoryStorage(),session=memoryStorage();
    const storage=createSessionStorageProxy(persistent,session);
    storage.setItem('nexus.board.draft.v1','temporary-board');
    storage.setItem('sb-project-auth-token','account-session');

    expect(session.getItem('nexus.board.draft.v1')).toBe('temporary-board');
    expect(persistent.getItem('nexus.board.draft.v1')).toBeNull();
    expect(persistent.getItem('sb-project-auth-token')).toBe('account-session');
    expect(storage.getItem('nexus.board.draft.v1')).toBe('temporary-board');
  });

  it('keeps legacy persistent app saves inaccessible to the free session',()=>{
    const persistent=memoryStorage(),session=memoryStorage();
    persistent.setItem('nexus.board.draft.v1','legacy-board');
    const storage=createSessionStorageProxy(persistent,session);

    expect(storage.getItem('nexus.board.draft.v1')).toBeNull();
    storage.setItem('nexus.board.draft.v1','new-session-board');
    expect(storage.getItem('nexus.board.draft.v1')).toBe('new-session-board');
    expect(persistent.getItem('nexus.board.draft.v1')).toBe('legacy-board');
  });

  it('enumerates session app keys without exposing legacy app keys',()=>{
    const persistent=memoryStorage(),session=memoryStorage();
    persistent.setItem('nexus.old','old');
    persistent.setItem('sb-auth','auth');
    session.setItem('nexus.new','new');
    const storage=createSessionStorageProxy(persistent,session);

    expect(Array.from({length:storage.length},(_,index)=>storage.key(index)).sort()).toEqual(['nexus.new','sb-auth']);
  });

  it('keeps app databases across reloads in the same tab but isolates a fresh tab',async()=>{
    const session=memoryStorage(),dbName=`nexus.session-test-${crypto.randomUUID()}`;
    const first=createSessionIndexedDB(indexedDB,session);
    await new Promise<void>((resolve,reject)=>{const request=first.open(dbName,1);request.onupgradeneeded=()=>request.result.createObjectStore('records');request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result,tx=db.transaction('records','readwrite');tx.objectStore('records').put({value:'kept'},'record');tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>reject(tx.error);};});
    const reloaded=createSessionIndexedDB(indexedDB,session);
    const found=await new Promise<unknown>((resolve,reject)=>{const request=reloaded.open(dbName,1);request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result,tx=db.transaction('records'),read=tx.objectStore('records').get('record');read.onsuccess=()=>{db.close();resolve(read.result);};read.onerror=()=>reject(read.error);};});
    expect(found).toEqual({value:'kept'});
    const otherTab=createSessionIndexedDB(indexedDB,memoryStorage());
    const isolated=await new Promise<unknown>((resolve,reject)=>{const request=otherTab.open(dbName,1);request.onupgradeneeded=()=>request.result.createObjectStore('records');request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result,tx=db.transaction('records'),read=tx.objectStore('records').get('record');read.onsuccess=()=>{db.close();resolve(read.result);};read.onerror=()=>reject(read.error);};});
    expect(isolated).toBeUndefined();
    await new Promise<void>(resolve=>{const request=first.deleteDatabase(dbName);request.onsuccess=()=>resolve();request.onerror=()=>resolve();});
  });
});
