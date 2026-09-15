import type {BattleRuntime} from './battleRuntimeTypes';
import type {AutomatedDecision} from './automationTypes';
import type {CheckRun} from './mechanics';

type Json = null | boolean | number | string | Json[] | {[key:string]:Json};
export interface StatePatch {path:string[]; value?:Json; remove?:true}
export interface ReplayFrame {
  version:1; checksum:string; step:number; before:string; after:string; round:number;
  patches:StatePatch[]; decision:AutomatedDecision; checks:CheckRun[];
}
// Runner controls are not game state: cancellation and resume must not break replay.
export function replayState(runtime:BattleRuntime):BattleRuntime {
  const result=JSON.parse(JSON.stringify(runtime)) as BattleRuntime;
  delete result.automation;return result;
}
function canonical(value:unknown):string {
  if(Array.isArray(value))return '['+value.map(v=>v===undefined?'null':canonical(v)).join(',')+']';
  if(value&&typeof value==='object')return '{'+Object.keys(value).filter(k=>(value as Record<string,unknown>)[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canonical((value as Record<string,unknown>)[k])).join(',')+'}';
  return JSON.stringify(value);
}
export async function stateHash(value:unknown):Promise<string>{
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(value)));
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
}
function diff(before:Json,after:Json,path:string[],out:StatePatch[]):void {
  if(canonical(before)===canonical(after))return;
  // Append-only event histories remain small patches instead of repeated full logs.
  if(Array.isArray(before)&&Array.isArray(after)&&after.length>=before.length){
    before.forEach((v,i)=>diff(v,after[i],[...path,String(i)],out));
    after.slice(before.length).forEach((value,i)=>out.push({path:[...path,String(before.length+i)],value}));return;
  }
  if(before&&after&&typeof before==='object'&&typeof after==='object'&&!Array.isArray(before)&&!Array.isArray(after)){
    for(const key of Object.keys(before))if(!(key in after))out.push({path:[...path,key],remove:true});
    for(const key of Object.keys(after))if(!(key in before))out.push({path:[...path,key],value:after[key]});else diff(before[key],after[key],[...path,key],out);
    return;
  }
  out.push({path,value:after});
}
export function applyPatches(state:BattleRuntime,patches:StatePatch[]):BattleRuntime {
  const result=structuredClone(state) as unknown as Record<string,unknown>;
  if(!Array.isArray(patches)||patches.length>100000)throw Error('Invalid replay patches.');
  for(const patch of patches){
    if(!patch||!Array.isArray(patch.path)||!patch.path.length||patch.path.length>100||patch.path.some(k=>typeof k!=='string'||['__proto__','prototype','constructor'].includes(k))||(!patch.remove&&!Object.hasOwn(patch,'value')))throw Error('Invalid replay patch path.');
    let target=result;
    for(const key of patch.path.slice(0,-1)){if(!Object.hasOwn(target,key)||!target[key]||typeof target[key]!=='object')throw Error('Replay path is missing.');target=target[key] as Record<string,unknown>;}
    const key=patch.path.at(-1)!;
    if(Array.isArray(target)&&(!/^(0|[1-9]\d*)$/.test(key)||Number(key)>target.length||patch.remove))throw Error('Invalid replay array patch.');
    if(patch.remove){if(!Object.hasOwn(target,key))throw Error('Replay removal is missing.');delete target[key];}else target[key]=structuredClone(patch.value);
  }
  return result as unknown as BattleRuntime;
}
export async function recordFrame(before:BattleRuntime,after:BattleRuntime,decision:AutomatedDecision,checks:CheckRun[]):Promise<ReplayFrame>{
  const a=replayState(before),b=replayState(after),patches:StatePatch[]=[];
  diff(a as unknown as Json,b as unknown as Json,[],patches);
  const frame={version:1 as const,step:decision.step,before:await stateHash(a),after:await stateHash(b),round:b.round,patches,decision:structuredClone(decision),checks:structuredClone(checks)};
  return {...frame,checksum:await stateHash(frame)};
}
/** Validates the entire chain once; keeps at most eight checkpoints for arbitrary seeking. */
export async function openReplay(initial:BattleRuntime,final:BattleRuntime,frames:ReplayFrame[],steps:number){
  if(frames.length!==steps)throw Error('Replay is incomplete or predates replay recording. Export the original records to preserve them.');
  const source=replayState(initial),cache=new Map<number,BattleRuntime>([[0,source]]);
  let current=source,hash=await stateHash(current);
  const interval=Math.max(1,Math.ceil(frames.length/7));
  for(let i=0;i<frames.length;i++){
    const frame=frames[i];
    if(!frame||frame.version!==1||frame.step!==i||frame.decision?.step!==i||frame.before!==hash||!Array.isArray(frame.checks))throw Error(`Replay frame ${i+1} is missing, out of order or corrupt.`);
    const {checksum,...payload}=frame;if(checksum!==await stateHash(payload))throw Error(`Replay frame ${i+1} metadata is corrupt.`);
    if(!frame.decision.action||typeof frame.decision.reason!=='string'||frame.checks.some(c=>!c||!c.result||!Array.isArray(c.result.rolls)||c.result.rolls.some(n=>!Number.isFinite(n))||typeof c.result.success!=='boolean'))throw Error('Invalid replay explanation.');
    current=applyPatches(current,frame.patches);hash=await stateHash(current);
    if(hash!==frame.after||current.round!==frame.round)throw Error(`Replay frame ${i+1} failed its state check.`);
    if((i+1)%interval===0)cache.set(i+1,current);
    if(i%25===0)await new Promise(resolve=>setTimeout(resolve,0));
  }
  if(hash!==await stateHash(replayState(final)))throw Error('Replay does not match the saved final checkpoint.');
  return {frames,steps,seek(step:number):BattleRuntime{
    if(!Number.isInteger(step)||step<0||step>steps)throw Error('Replay step is out of range.');
    const start=Math.max(...[...cache.keys()].filter(k=>k<=step));let state=cache.get(start)!;
    for(let i=start;i<step;i++)state=applyPatches(state,frames[i].patches);
    return structuredClone(state);
  }};
}
export type ReplaySession=Awaited<ReturnType<typeof openReplay>>;
