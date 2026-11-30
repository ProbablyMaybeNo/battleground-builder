import type {Plugin} from 'vite';
import {loadConfig} from './config.mjs';
import {createSimulationApi} from './simulationApi.mjs';
import {createAccountDeleteHandler} from './accountDelete.mjs';
import {createBillingHandlers} from './billing.mjs';
import {engineHash} from './engineIdentity.mjs';

/**
 * Development and preview use the same API implementation as production, so a
 * limit or status code can only be changed in one place. Local defaults are
 * looser only where a single developer would otherwise rate-limit themselves.
 *
 * `identity` is this process's engine hash — the same value Vite bakes and
 * production writes into build-info. About this build reads `engineHash` from
 * `/api/version`, so development has to send it too.
 */
export function simulationBridge(identity:string=engineHash()):Plugin{
 const config={...loadConfig(),rateLimitMax:0,trustProxy:false};
 const api=createSimulationApi(config,{buildInfo:{mode:'development',engineHash:identity}});
 const deleteAccount=createAccountDeleteHandler();
 const billing=createBillingHandlers();
 const middleware=(req:Parameters<typeof api.handle>[0],res:Parameters<typeof api.handle>[1],next:()=>void)=>{
  const path=(req.url??'').split('?')[0];
  if(path==='/api/account/delete'){void deleteAccount(req,res);return;}
  if(path==='/api/billing/checkout'){void billing.checkout(req,res);return;}
  if(path==='/api/billing/portal'){void billing.portal(req,res);return;}
  if(path==='/api/billing/webhook'){void billing.webhook(req,res);return;}
  if(!api.handle(req,res))next();
 };
 return {name:'nexus-simulation-bridge',
  configureServer(server){server.middlewares.use(middleware);server.httpServer?.once('close',()=>api.beginShutdown());},
  configurePreviewServer(server){server.middlewares.use(middleware);}};
}
