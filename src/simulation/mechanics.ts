import type {StatBinding} from './statBindings';
import type {AdvancedCheck, SandboxState} from './advancedTypes';
import {validateAdvanced} from './advancedValidation';
export type Comparison='>='|'>'|'=='|'<='|'<'|'!=';
export interface Mechanic {
 schema:'nexus.mechanic';version:1;id:string;name:string;
 sides:number;count:number;mode:'sum'|'keep_highest'|'keep_lowest'|'count_successes';
	modifier:number;goal:Comparison|'opposed';target:number;poolThreshold:number;
	defenderSides:number;defenderCount:number;defenderModifier:number;ties:'attacker'|'defender';
	rerollOnes:boolean;explodeMax:boolean;
	autoFailLowest?:boolean;autoPassHighest?:boolean;
 bindings?:StatBinding[];
 advanced?:AdvancedCheck;
}
export const defaultMechanic=():Mechanic=>({schema:'nexus.mechanic',version:1,id:crypto.randomUUID(),name:'My check',sides:6,count:1,mode:'sum',modifier:0,goal:'>=',target:4,poolThreshold:4,defenderSides:6,defenderCount:1,defenderModifier:0,ties:'defender',rerollOnes:false,explodeMax:false,autoFailLowest:false,autoPassHighest:false});

/** Stable, hand-checkable examples used by the authoring sandbox and documentation. */
export function referenceMechanics():Mechanic[] {
 return [
  {
   schema:'nexus.mechanic',version:1,id:'reference.sum-rollover',name:'Summed roll-over',sides:6,count:2,mode:'sum',modifier:0,goal:'>=',target:8,poolThreshold:4,
   defenderSides:6,defenderCount:1,defenderModifier:0,ties:'defender',rerollOnes:false,explodeMax:false,
   advanced:{faces:[1,2,3,4,5,6]},
  },
  {
   schema:'nexus.mechanic',version:1,id:'reference.success-pool',name:'Success-counting pool',sides:6,count:5,mode:'count_successes',modifier:0,goal:'>=',target:3,poolThreshold:5,
   defenderSides:6,defenderCount:1,defenderModifier:0,ties:'defender',rerollOnes:false,explodeMax:false,
   advanced:{faces:[1,2,3,4,5,6]},
  },
  {
   schema:'nexus.mechanic',version:1,id:'reference.opposed',name:'Opposed check',sides:6,count:1,mode:'sum',modifier:0,goal:'opposed',target:4,poolThreshold:4,
   defenderSides:6,defenderCount:1,defenderModifier:0,ties:'defender',rerollOnes:false,explodeMax:false,
   advanced:{faces:[1,2,3,4,5,6],defender:{mode:'keep_highest',faces:[1,2,3,4,5,6],selection:{mode:'keep_highest',count:1}}},
  },
  {
   schema:'nexus.mechanic',version:1,id:'reference.roll-under',name:'Roll-under check',sides:6,count:1,mode:'sum',modifier:0,goal:'<=',target:4,poolThreshold:4,
   defenderSides:6,defenderCount:1,defenderModifier:0,ties:'defender',rerollOnes:false,explodeMax:false,
   advanced:{faces:[1,2,3,4,5,6]},
  },
 ];
}

export function mechanicSpec(m:Mechanic) {
 if(m.bindings?.length)throw Error('Resolve unit stat bindings before running this check.');
 if(m.mode==='count_successes'&&m.goal!=='>=')throw Error('Success pools currently require an at-least goal.');
	const advanced=m.advanced&&Object.keys(m.advanced).length>0?validateAdvanced(m.advanced):undefined;
	if(advanced?.defender&&m.goal!=='opposed')throw Error('Independent defender dice require an opposed check.');
	const naturalEnabled=Boolean(m.autoFailLowest||m.autoPassHighest);
	if(naturalEnabled&&(m.mode!=='sum'||m.count!==1||m.goal==='opposed'||advanced?.faces))throw Error('Automatic lowest/highest face rules require one standard die and a non-opposed check.');
	const natural=naturalEnabled?{...(m.autoFailLowest?{fail:1}:{}),...(m.autoPassHighest?{success:m.sides}:{})}:undefined;
	return {dice:{mode:naturalEnabled?'single':m.mode,count:m.count,sides:m.sides},modifier:m.mode==='count_successes'?0:m.modifier,
	 target:{op:m.mode==='count_successes'?'>=':m.goal==='opposed'?'>=':m.goal,value:m.target},
	 ...(natural?{natural}:{}),
  ...(m.mode==='count_successes'?{success_pool:{threshold:m.poolThreshold,required:m.target}}:{}),
  effects:{reroll_ones:m.rerollOnes,explode_max:m.explodeMax},
  ...(m.goal==='opposed'?{opposed:{ties:m.ties,defender:{dice:{mode:'sum',count:m.defenderCount,sides:m.defenderSides},modifier:m.defenderModifier,target:{op:'>=',value:0}}}}:{}),
  ...(advanced?{advanced}:{})};
}
export interface AdvancedAudit {[key:string]:unknown}
export interface CheckAudit extends Record<string,unknown>{advanced?:AdvancedAudit}
export interface CheckResult {
 rolls:number[];kept:number[];score:number;success:boolean;margin:number;audit:CheckAudit;
}
export interface CheckRun {
 schema:'nexus.check_run';version:1;
 engine:{name:string;version:string;source_hash:string};
 seed:number;initial_state:{score:number;successes:number};
 commands:{type:'resolve_check';spec:ReturnType<typeof mechanicSpec>;sandboxState?:SandboxState;elapsedTicks?:number}[];
 events:{schema:string;version:number;seq:number;simulation_tick:number;game_id:string;type:string;entity_id:null;payload:{result:CheckResult}}[];
 final_state:{score:number;successes:number};
 result:CheckResult;board_hash:string;board_counts:{structures:number;elements:number;markers:number};
 manual?:number[];
}
export interface DistributionResult {
 trials:number;
 successes:number;
 criticalCount:number;
 meanScore:number;
 histogram:Record<string,number>;
 successRate:number;
}
export interface SimulationRequestOptions {signal?:AbortSignal;maxWaitMs?:number;onWait?:(info:{attempt:number;waitMs:number;status:number})=>void}
/** A shared service answers 429/503 under load; waiting is correct, failing the run is not. */
const RETRYABLE=new Set([429,503]);
function retryDelay(response:Response,attempt:number){
 const header=Number(response.headers.get('Retry-After'));
 const advertised=Number.isFinite(header)&&header>0?header*1000:0;
 // Exponential backoff with jitter so many waiting tabs do not resume together.
 return Math.max(advertised,Math.min(8000,250*2**(attempt-1)))+Math.random()*250;
}
export async function simulationRequest<T>(operation:'check'|'validate-board'|'distribution',body:unknown,options:SimulationRequestOptions={}):Promise<T>{
 const maxWaitMs=options.maxWaitMs??30000;let waited=0;
 for(let attempt=1;;attempt++){
  options.signal?.throwIfAborted();
  let response:Response;
  try{response=await fetch('/api/simulation/'+operation,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:options.signal});}
  catch(error){
   if(options.signal?.aborted)throw error;
   throw Error(typeof navigator!=='undefined'&&navigator.onLine===false
    ?'You are offline. Editing, saving and exporting still work; checks and simulations need a connection.'
    :'The simulation service could not be reached. Check your connection, then try again.');
  }
  const text=await response.text();let data;
  try{data=JSON.parse(text);}catch{
   if(response.ok)throw Error('The simulation service returned an unexpected response. Try again in a moment.');
   data={};
  }
  if(response.ok)return data as T;
  if(RETRYABLE.has(response.status)){
   const waitMs=retryDelay(response,attempt);
   // A long Retry-After means deliberately switched off, not transient load.
   if(waited+waitMs<=maxWaitMs&&waitMs<=60000){
    options.onWait?.({attempt,waitMs,status:response.status});
    waited+=waitMs;
    await new Promise<void>((resolve,reject)=>{
     const timer=setTimeout(()=>{options.signal?.removeEventListener('abort',stop);resolve();},waitMs);
     const stop=()=>{clearTimeout(timer);reject(options.signal?.reason??Error('Cancelled.'));};
     options.signal?.addEventListener('abort',stop,{once:true});
    });
    continue;
   }
  }
  throw Error(data.error??'Unable to run the check.');
 }
}
