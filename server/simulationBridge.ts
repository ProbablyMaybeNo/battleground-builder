import type {Plugin} from 'vite';
import {loadConfig} from './config.mjs';
import {createSimulationApi} from './simulationApi.mjs';
import {createAccountDeleteHandler} from './accountDelete.mjs';
import {createBillingHandlers} from './billing.mjs';

/**
 * Development and preview use the same API implementation as production, so a
 * limit or status code can only be changed in one place. Local defaults are
 * looser only where a single developer would otherwise rate-limit themselves.
 */
export function simulationBridge():Plugin{
 const config={...loadConfig(),rateLimitMax:0,trustedProxyHops:0};
 const api=createSimulationApi(config,{buildInfo:{mode:'development'}});
 const billing = createBillingHandlers();
 const deleteAccount = createAccountDeleteHandler({deletionBlocked: billing.deletionBlocked});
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
