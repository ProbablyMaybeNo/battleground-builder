import {recordFrame,type ReplayFrame} from './runReplay';
import type {CheckRun} from './mechanics';
import {startBattle,validateBattleRuntime} from './battleRuntime';
import {createAutomation} from './automationTypes';
import {stepAutomatedPlayer,automationUnsupported} from './automatedPlayer';
import type {BattleRuntime,BattleCheckResolver} from './battleRuntimeTypes';
import type {AutomatedDecision} from './automationTypes';
declare const __BATTLE_ENGINE_HASH__:string;
export const ENGINE_VERSION=typeof __BATTLE_ENGINE_HASH__==='string'?__BATTLE_ENGINE_HASH__:'test-engine-v1';
export type RunStatus='ready'|'running'|'cancelled'|'finished'|'failed'|'capped'|'stalled'|'unsupported';
export interface RunRecord {
  schema:'nexus.simulation_run';version:1;id:string;batchId:string;index:number;engine:string;
  replayVersion?:1;initial:BattleRuntime;checkpoint:BattleRuntime;revision:number;status:RunStatus;message:string;
  elapsedMs:number;maxTimeMs:number;
}
export interface BatchManifest {
  schema:'nexus.simulation_batch';version:1;id:string;name:string;engine:string;
  runIds:string[];seeds:number[];concurrency:number;delayMs:number;createdAt:string;
}
export function createSimulationBatch(source:BattleRuntime,options:{name:string;seeds:number[];concurrency:number;delayMs:number;maxTimeMs:number}):{manifest:BatchManifest;runs:RunRecord[]}{
  validateBattleRuntime(source);
  if(!source.automation||source.teamOrder.some(id=>!source.automation!.teams[id]))throw Error('Configure an automated policy for every team before creating headless runs.');
  if(!options.name.trim()||options.name.length>120||!options.seeds.length||options.seeds.length>100||options.seeds.some(s=>!Number.isSafeInteger(s)||s<0||s>2147483647)||new Set(options.seeds).size!==options.seeds.length)throw Error('Use a name and 1-100 distinct integer seeds (0-2147483647).');
  if(!Number.isInteger(options.concurrency)||options.concurrency<1||options.concurrency>4||!Number.isInteger(options.delayMs)||options.delayMs<0||options.delayMs>5000||!Number.isInteger(options.maxTimeMs)||options.maxTimeMs<1000||options.maxTimeMs>3600000)throw Error('Use 1-4 workers, 0-5000 ms delay and a 1-3600 second run limit.');
  const id=crypto.randomUUID();
  if(new TextEncoder().encode(JSON.stringify(source)).length*options.seeds.length*2>50_000_000)throw Error('Batch snapshots exceed 50 MB. Use fewer seeds.');
  const runs=options.seeds.map((seed,index)=>{
    const reset=source.phase2?.resetSnapshot;
    const initial=startBattle(reset?.setup??source.setup,reset?.rules??source.rules,seed);
    if(initial.milestone&&source.milestone)initial.milestone.system.capturedAt=source.milestone.system.capturedAt;
    initial.automation={...createAutomation(initial),teams:structuredClone(source.automation!.teams),maxSteps:source.automation!.maxSteps,maxRounds:source.automation!.maxRounds,status:'paused'};
    const errors=automationUnsupported(initial);
    if(errors.length)throw Error(errors.join(' '));
    return {schema:'nexus.simulation_run' as const,version:1 as const,id:`${id}:${index}`,batchId:id,index,engine:ENGINE_VERSION,replayVersion:1 as const,initial,checkpoint:structuredClone(initial),revision:0,status:'ready' as const,message:'Ready.',elapsedMs:0,maxTimeMs:options.maxTimeMs};
  });
  return {manifest:{schema:'nexus.simulation_batch',version:1,id,name:options.name,engine:ENGINE_VERSION,runIds:runs.map(r=>r.id),seeds:[...options.seeds],concurrency:options.concurrency,delayMs:options.delayMs,createdAt:new Date().toISOString()},runs};
}
export function validateRun(record:RunRecord,requireCurrentEngine=true):RunRecord{
  if(!record||record.schema!=='nexus.simulation_run'||record.version!==1||typeof record.id!=='string'||record.id!==`${record.batchId}:${record.index}`||!Number.isInteger(record.index)||record.index<0||(typeof record.engine!=='string'||!record.engine||requireCurrentEngine&&record.engine!==ENGINE_VERSION))throw Error('Run is invalid or belongs to a different engine build. Preserve/export it and use the matching build.');
  if(typeof record.message!=='string'||!Number.isInteger(record.revision)||record.revision<0||!Number.isFinite(record.elapsedMs)||record.elapsedMs<0||!Number.isInteger(record.maxTimeMs)||record.maxTimeMs<1000||record.maxTimeMs>3600000||!['ready','running','cancelled','finished','failed','capped','stalled','unsupported'].includes(record.status))throw Error('Invalid run checkpoint.');
  validateBattleRuntime(record.initial);validateBattleRuntime(record.checkpoint);
  if(record.initial.seed!==record.checkpoint.seed||record.initial.id!==record.checkpoint.id||!record.checkpoint.automation)throw Error('Run checkpoint does not match its initial battle.');
  return structuredClone(record);
}
export async function advanceSimulationRun(input:RunRecord,resolver:BattleCheckResolver):Promise<{record:RunRecord;decision?:AutomatedDecision;frame?:ReplayFrame}>{
  const record=validateRun(input);
  if(['finished','capped','stalled','unsupported'].includes(record.status))return {record};
  if(record.elapsedMs>=record.maxTimeMs)return {record:{...record,revision:record.revision+1,status:'capped',message:'Run time budget reached.'}};
  const start=performance.now();
  try{
    const checks:CheckRun[]=[];
    const next=await stepAutomatedPlayer(record.checkpoint,async request=>{const check=await resolver(request);checks.push(structuredClone(check));return check;}),a=next.automation!;
    const status:RunStatus=a.status==='running'?'running':a.status==='finished'?'finished':a.status==='capped'?'capped':a.status==='stalled'?'stalled':a.status==='unsupported'?'unsupported':'failed';
    const decision=a.steps>record.checkpoint.automation!.steps?a.history.at(-1):undefined;
    return {record:{...record,checkpoint:next,revision:record.revision+1,status,message:a.message,elapsedMs:record.elapsedMs+performance.now()-start},decision,frame:decision?await recordFrame(record.checkpoint,next,decision,checks):undefined};
  }catch(e){return {record:{...record,revision:record.revision+1,status:'failed',message:(e as Error).message,elapsedMs:record.elapsedMs+performance.now()-start}};}
}
export function summarizeRuns(records:RunRecord[]){
  const totals:Record<string,number>={finished:0,failed:0,capped:0,stalled:0,unsupported:0,cancelled:0,ready:0,running:0};
  const wins:Record<string,number>={};
  const unique=new Map<string,RunRecord>();
  for(const r of records){const old=unique.get(r.id);if(!old||r.revision>old.revision)unique.set(r.id,r);else if(r.revision===old.revision&&(r.status!==old.status||r.checkpoint.winner!==old.checkpoint.winner))throw Error('Conflicting results for the same run revision.');}
  for(const r of [...unique.values()].sort((a,b)=>a.index-b.index)){totals[r.status]++;if(r.status==='finished'){const winner=r.checkpoint.winner??'draw';wins[winner]=(wins[winner]??0)+1;}}
  return {totals,wins};
}

export function validateManifest(m:BatchManifest):BatchManifest{
  if(!m||m.schema!=='nexus.simulation_batch'||m.version!==1||typeof m.id!=='string'||!m.id||typeof m.name!=='string'||!m.name.trim()||m.name.length>120||typeof m.engine!=='string'||!m.engine||!Array.isArray(m.seeds)||!m.seeds.length||m.seeds.length>100||m.seeds.some(s=>!Number.isSafeInteger(s)||s<0||s>2147483647)||new Set(m.seeds).size!==m.seeds.length||!Array.isArray(m.runIds)||m.runIds.length!==m.seeds.length||m.runIds.some((id,i)=>id!==`${m.id}:${i}`)||!Number.isInteger(m.concurrency)||m.concurrency<1||m.concurrency>4||!Number.isInteger(m.delayMs)||m.delayMs<0||m.delayMs>5000||!Number.isFinite(Date.parse(m.createdAt)))throw Error('Invalid saved batch manifest.');
  return structuredClone(m);
}
