import type {Plugin} from 'vite';
import {loadConfig} from './config.mjs';
import {createSimulationApi} from './simulationApi.mjs';
import {createAccountDeleteHandler} from './accountDelete.mjs';

/**
 * Development and preview use the same API implementation as production, so a
 * limit or status code can only be changed in one place. Local defaults are
 * looser only where a single developer would otherwise rate-limit themselves.
 */
export function simulationBridge():Plugin{
 const config={...loadConfig(),rateLimitMax:0,trustProxy:false};
 const api=createSimulationApi(config,{buildInfo:{mode:'development'}});
 const deleteAccount=createAccountDeleteHandler();
 const middleware=(req:Parameters<typeof api.handle>[0],res:Parameters<typeof api.handle>[1],next:()=>void)=>{
  if((req.url??'').split('?')[0]==='/api/account/delete'){void deleteAccount(req,res);return;}
  if(!api.handle(req,res))next();
 };
 return {name:'nexus-simulation-bridge',
  configureServer(server){server.middlewares.use(middleware);server.httpServer?.once('close',()=>api.beginShutdown());},
  configurePreviewServer(server){server.middlewares.use(middleware);}};
}
