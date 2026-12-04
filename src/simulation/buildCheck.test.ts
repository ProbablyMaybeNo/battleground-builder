import {afterEach,describe,expect,it} from 'vitest';
import type {Plugin} from 'vite';
import {simulationBridge} from '../../server/simulationBridge';
import {engineHash} from '../../server/engineIdentity.mjs';
import {BUILD_ID,buildDetailsText,compareBuild,displayedEngineId,type ServerBuild} from './buildCheck';

const HASH='0123456789abcdef'.repeat(4);

type Middleware=(req:{url?:string;method?:string},res:{writableEnded:boolean;writeHead:(status:number,headers?:Record<string,string>)=>void;end:(body?:string)=>void},next:()=>void)=>void;

function install(plugin:Plugin){
 const closers:Array<()=>void>=[];
 let middleware:Middleware|undefined;
 const hook=plugin.configureServer as ((server:{middlewares:{use:(fn:Middleware)=>void};httpServer:{once:(event:string,fn:()=>void)=>void}})=>void)|undefined;
 if(typeof hook!=='function')throw Error('dev bridge did not register configureServer');
 hook({
  middlewares:{use(fn:Middleware){middleware=fn;}},
  httpServer:{once(event:string,fn:()=>void){if(event==='close')closers.push(fn);}},
 });
 if(!middleware)throw Error('dev bridge did not install middleware');
 return {middleware,close(){for(const fn of closers)fn();}};
}

function getVersion(middleware:Middleware){
 return new Promise<{status:number;body:ServerBuild&{mode?:string}}>((resolve,reject)=>{
  const res={
   writableEnded:false,
   status:0,
   writeHead(status:number){this.status=status;},
   end(body?:string){
    this.writableEnded=true;
    try{resolve({status:this.status,body:JSON.parse(body??'') as ServerBuild});}
    catch(error){reject(error);}
   },
  };
  middleware({url:'/api/version',method:'GET'},res,()=>reject(Error('/api/version was not handled')));
 });
}

describe('About this build engine id',()=>{
 it('shows the first 12 characters and copies that same id',()=>{
  const server:ServerBuild={engineHash:HASH,simulationEnabled:true};
  expect(displayedEngineId(server)).toBe(HASH.slice(0,12));
  expect(displayedEngineId(server)).not.toBe('—');
  expect(buildDetailsText('1.0.0-beta.1+abc',server)).toBe(`Battleground Builder 1.0.0-beta.1+abc · engine ${HASH.slice(0,12)}`);
 });
 it('keeps a dash and the word unknown when the server omits the hash',()=>{
  expect(displayedEngineId(null)).toBe('—');
  expect(displayedEngineId({})).toBe('—');
  expect(buildDetailsText(BUILD_ID,null)).toBe(`Battleground Builder ${BUILD_ID} · engine unknown`);
 });
});

describe('development /api/version engine hash',()=>{
 const closers:Array<()=>void>=[];
 afterEach(()=>{while(closers.length)closers.pop()?.();});

 async function version(identity?:string){
  const installed=install(identity===undefined?simulationBridge():simulationBridge(identity));
  closers.push(installed.close);
  return getVersion(installed.middleware);
 }

 it('sends the identity Vite computed, under the field About reads',async()=>{
  const identity=engineHash();
  const response=await version(identity);
  expect(response.status).toBe(200);
  expect(response.body.mode).toBe('development');
  expect(response.body.engineHash).toBe(identity);
  expect(response.body.engineHash).toMatch(/^[0-9a-f]{64}$/);
  expect(response.body.simulationEnabled).toBe(true);
  expect(displayedEngineId(response.body)).toBe(identity.slice(0,12));
  expect(buildDetailsText(BUILD_ID,response.body)).toContain(identity.slice(0,12));
  const state=compareBuild(response.body);
  expect(state.status).not.toBe('stale');
  expect(state.status).not.toBe('simulations-off');
 });

 it('still reports engineHash() when the caller does not pass one',async()=>{
  const response=await version();
  expect(response.body.engineHash).toBe(engineHash());
  expect(response.body.simulationEnabled).toBe(true);
 });
});
