declare const __BUILD_ID__:string;
/** Baked in at build time; 'development' when running from source. */
export const BUILD_ID=typeof __BUILD_ID__==='string'?__BUILD_ID__:'development';

export interface ServerBuild {buildId?:string;version?:string;commit?:string;engineHash?:string;simulationEnabled?:boolean}
export type BuildState={status:'current'|'unknown'}|{status:'stale';server:ServerBuild}|{status:'simulations-off'};

/**
 * A tab left open across a deploy runs older code against a newer service.
 * Asking rather than reloading is deliberate: a reload would discard whatever
 * is unsaved on the board.
 */
export async function fetchServerBuild(signal?:AbortSignal):Promise<ServerBuild|null>{
 try{
  const response=await fetch('/api/version',{signal,headers:{Accept:'application/json'},cache:'no-store'});
  if(!response.ok)return null;
  return await response.json() as ServerBuild;
 }catch{return null;}
}

export function compareBuild(server:ServerBuild|null):BuildState{
 if(!server?.buildId)return {status:'unknown'};
 if(BUILD_ID!=='development'&&server.buildId!==BUILD_ID)return {status:'stale',server};
 if(server.simulationEnabled===false)return {status:'simulations-off'};
 return {status:'current'};
}
