/**
 * All anonymous work is scoped to this browser tab's session. The app uses
 * `nexus.*` localStorage keys throughout its editor and simulation modules, so
 * route only that namespace to sessionStorage while leaving Supabase's auth
 * session and other unrelated browser storage untouched. IndexedDB uses
 * tab-scoped database names. These browser databases are not online saves and
 * may remain in site storage until the browser clears them; durable subscriber
 * saves live in the account service.
 */
const APP_PREFIX = 'nexus.';
const persistentStores = new WeakMap<Storage, Storage>();

/** Only the saved-board seed may look behind the tab proxy. */
export function readPersistentBoardSave(): string | null {
  const storage = globalThis.localStorage;
  return (persistentStores.get(storage) ?? storage)?.getItem('nexus.board.saved.v1') ?? null;
}

export function createSessionStorageProxy(persistent: Storage, session: Storage): Storage {
  const appKeys = () => {
    const keys = new Set<string>();
    for (let index = 0; index < session.length; index++) {
      const key = session.key(index);
      if (key?.startsWith(APP_PREFIX)) keys.add(key);
    }
    for (let index = 0; index < persistent.length; index++) {
      const key = persistent.key(index);
      if (key && !key.startsWith(APP_PREFIX)) keys.add(key);
    }
    return [...keys];
  };
  const ephemeral = (key: string) => key.startsWith(APP_PREFIX);

  const proxy = new Proxy(persistent, {
    get(target, property) {
      if (property === 'length') return appKeys().length;
      if (property === 'key') return (index: number) => appKeys()[index] ?? null;
      if (property === 'getItem') return (key: string) => (ephemeral(String(key)) ? session : target).getItem(String(key));
      if (property === 'setItem') return (key: string, value: string) => (ephemeral(String(key)) ? session : target).setItem(String(key), String(value));
      if (property === 'removeItem') return (key: string) => (ephemeral(String(key)) ? session : target).removeItem(String(key));
      if (property === 'clear') return () => {
        for (const key of appKeys()) if (ephemeral(key)) session.removeItem(key);
        // Preserve other services' keys (notably the persistent auth session).
      };
      if (typeof property === 'string' && ephemeral(property)) return session.getItem(property);
      const value = Reflect.get(target, property, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
    set(target, property, value) {
      if (typeof property === 'string' && ephemeral(property)) {
        if (value === null || value === undefined) session.removeItem(property);
        else session.setItem(property, String(value));
        return true;
      }
      return Reflect.set(target, property, value, target);
    },
  });
  persistentStores.set(proxy, persistent);
  return proxy;
}

export function getOrCreateSessionId(session:Storage):string{
  const sessionKey='bgb.runtime.session-id';
  let sessionId=session.getItem(sessionKey);
  if(!sessionId){sessionId=globalThis.crypto?.randomUUID?.()??`${Date.now()}-${Math.random().toString(36).slice(2)}`;session.setItem(sessionKey,sessionId);}
  return sessionId;
}

/** Keep IndexedDB available across reloads in the same tab but isolate it with a tab-scoped name. */
export function createSessionIndexedDB(factory:IDBFactory,session:Storage):IDBFactory{
  return createSessionIndexedDBForId(factory,getOrCreateSessionId(session));
}

/** Worker contexts receive the tab id from their owning page because they have no sessionStorage. */
export function createSessionIndexedDBForId(factory:IDBFactory,sessionId:string):IDBFactory{
  const prefix=`__bgb_session_${sessionId}__`;
  const nameFor=(name:string)=>name.startsWith(prefix)?name:`${prefix}${name}`;
  return new Proxy(factory,{
    get(target,property){
      if(property==='open')return (name:string,version?:number)=>target.open(nameFor(String(name)),version);
      if(property==='deleteDatabase')return (name:string)=>target.deleteDatabase(nameFor(String(name)));
      if(property==='databases')return async()=>{
        const entries=await target.databases?.()??[];
        return entries.flatMap(entry=>entry.name?.startsWith(prefix)?[{...entry,name:entry.name.slice(prefix.length)}]:[]);
      };
      const value=Reflect.get(target,property,target);
      return typeof value==='function'?value.bind(target):value;
    },
  });
}

export function installSessionOnlyPersistence(target: Window = window): void {
  const persistent = target.localStorage;
  const session = target.sessionStorage;
  const scopedStorage = createSessionStorageProxy(persistent, session);
  Object.defineProperty(target, 'localStorage', {
    configurable: true,
    enumerable: true,
    value: scopedStorage,
  });
  Object.defineProperty(target,'indexedDB',{configurable:true,enumerable:true,value:createSessionIndexedDB(target.indexedDB,session)});
}
