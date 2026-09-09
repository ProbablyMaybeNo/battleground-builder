import {deepFreeze,type SystemReference} from './actionSystem';

export type StatusBoundary = 'after-action'|'end-activation'|'end-team-turn'|'end-round';
export type StatusStacking =
 |{policy:'replace'}
 |{policy:'refresh'}
 |{policy:'strongest'}
 |{policy:'bounded-additive';maxStacks:number;minMagnitude?:number;maxMagnitude?:number};

export interface StatusModifier {
 target:'stat'|'check'|'action-cost';
 key:string;
 operation:'add'|'multiply'|'set';
 value:number;
 scaleByMagnitude:boolean;
 priority:number;
}

export interface StatusRestriction {
 kind:'action'|'movement';
 tag?:string;
 reason:string;
 priority:number;
}

export interface StatusOngoingEffect {
 boundary:StatusBoundary;
 operation:'damage'|'resource';
 statId:string;
 amount:number;
 scaleByMagnitude:boolean;
}

export interface StatusRemovalCondition {
 source:'stat'|'resource';
 key:string;
 comparison:'>='|'>'|'=='|'<='|'<'|'!=';
 value:number;
}

export interface StatusDefinition {
 schema:'nexus.status';
 version:1;
 id:string;
 definitionVersion:number;
 name:string;
 description:string;
 tags:string[];
 priority:number;
 stacking:StatusStacking;
 duration:null|{count:number;boundary:StatusBoundary};
 modifiers:StatusModifier[];
 restrictions:StatusRestriction[];
 ongoing:StatusOngoingEffect[];
 removeWhen:StatusRemovalCondition[];
 grantsImmunity:{statusIds:string[];tags:string[]};
}

export interface StatusContribution {
 id:string;
 sourceId:string;
 magnitude:number;
 remaining:number|null;
 sequence:number;
}

export interface AppliedStatus {
 definitionRef:SystemReference;
 affectedUnitId:string;
 contributions:StatusContribution[];
}

export interface StatusState {
 statuses:AppliedStatus[];
 nextSequence:number;
 processedBoundaries:string[];
}

export interface StatusUnitState {
 id:string;
 teamId:string;
 stats:Record<string,number>;
 resources:Record<string,number>;
}

export interface ApplyStatusRequest {
 definitionRef:SystemReference;
 affectedUnitId:string;
 sourceId:string;
 magnitude:number;
 duration?:number|null;
 contributionId?:string;
 intrinsicImmunity?:{statusIds?:readonly string[];tags?:readonly string[]};
}

export interface ApplyStatusResult {state:StatusState;applied:boolean;reason?:string}
export interface StatusBoundaryEvent {id:string;kind:StatusBoundary;unitId?:string;teamId?:string;round?:number}
export interface StatusTickEvent {statusId:string;unitId:string;operation:'damage'|'resource'|'expired'|'removed';key?:string;amount?:number;detail:string}
export interface StatusBoundaryResult {state:StatusState;units:StatusUnitState[];events:StatusTickEvent[];alreadyProcessed:boolean}

export interface StatusModifierQuery {target:StatusModifier['target'];key:string}
export interface StatusRestrictionResult {restricted:boolean;reasons:string[]}
export interface CleanseSelector {statusIds?:readonly string[];tags?:readonly string[];sourceIds?:readonly string[];maximum?:number}

const statusKey=(ref:SystemReference)=>`${ref.id}@${ref.version}`;
const finite=(value:number)=>Number.isFinite(value);
const compare=(left:number,op:StatusRemovalCondition['comparison'],right:number)=>op==='>='?left>=right:op==='>'?left>right:op==='=='?left===right:op==='<='?left<=right:op==='<'?left<right:left!==right;

function cloneState(state:StatusState):StatusState{return structuredClone(state)}
function cloneUnits(units:readonly StatusUnitState[]):StatusUnitState[]{return units.map(unit=>structuredClone(unit))}
function definitionMap(definitions:readonly StatusDefinition[]):Map<string,StatusDefinition>{return new Map(definitions.map(definition=>[`${definition.id}@${definition.definitionVersion}`,definition]))}
function getDefinition(definitions:Map<string,StatusDefinition>,status:AppliedStatus):StatusDefinition|undefined{return definitions.get(statusKey(status.definitionRef))}

export function createStatusState():StatusState{return {statuses:[],nextSequence:1,processedBoundaries:[]}}

export function validateStatusDefinition(definition:StatusDefinition):string[] {
 const errors:string[]=[];
 if(definition.schema!=='nexus.status'||definition.version!==1)errors.push('Expected nexus.status version 1.');
 if(!definition.id.trim())errors.push('Status id is required.');
 if(!definition.name.trim())errors.push('Status name is required.');
 if(!Number.isInteger(definition.definitionVersion)||definition.definitionVersion<1)errors.push('Definition version must be a positive integer.');
 if(!Number.isInteger(definition.priority))errors.push('Priority must be an integer.');
 if(new Set(definition.tags).size!==definition.tags.length)errors.push('Status tags must be unique.');
 if(definition.duration&&(!Number.isInteger(definition.duration.count)||definition.duration.count<1))errors.push('Duration count must be a positive integer.');
 if(definition.stacking.policy==='bounded-additive'){
  if(!Number.isInteger(definition.stacking.maxStacks)||definition.stacking.maxStacks<1)errors.push('Bounded additive maxStacks must be a positive integer.');
  if(definition.stacking.minMagnitude!==undefined&&!finite(definition.stacking.minMagnitude))errors.push('Minimum magnitude must be finite.');
  if(definition.stacking.maxMagnitude!==undefined&&!finite(definition.stacking.maxMagnitude))errors.push('Maximum magnitude must be finite.');
  if((definition.stacking.minMagnitude??-Infinity)>(definition.stacking.maxMagnitude??Infinity))errors.push('Minimum magnitude cannot exceed maximum magnitude.');
 }
 definition.modifiers.forEach((modifier,index)=>{
  if(!modifier.key.trim()||!finite(modifier.value)||!Number.isInteger(modifier.priority))errors.push(`Modifier ${index} is invalid.`);
 });
 definition.restrictions.forEach((restriction,index)=>{if(!restriction.reason.trim()||!Number.isInteger(restriction.priority))errors.push(`Restriction ${index} is invalid.`);});
 definition.ongoing.forEach((effect,index)=>{if(!effect.statId.trim()||!finite(effect.amount))errors.push(`Ongoing effect ${index} is invalid.`);});
 definition.removeWhen.forEach((condition,index)=>{if(!condition.key.trim()||!finite(condition.value))errors.push(`Removal condition ${index} is invalid.`);});
 if(new Set(definition.grantsImmunity.statusIds).size!==definition.grantsImmunity.statusIds.length||new Set(definition.grantsImmunity.tags).size!==definition.grantsImmunity.tags.length)errors.push('Immunity entries must be unique.');
 return errors;
}

function activeImmunity(state:StatusState,definitions:Map<string,StatusDefinition>,unitId:string):{ids:Set<string>;tags:Set<string>} {
 const ids=new Set<string>(),tags=new Set<string>();
 for(const status of state.statuses){
  if(status.affectedUnitId!==unitId||!status.contributions.length)continue;
  const definition=getDefinition(definitions,status);
  if(!definition)continue;
  definition.grantsImmunity.statusIds.forEach(id=>ids.add(id));
  definition.grantsImmunity.tags.forEach(tag=>tags.add(tag));
 }
 return {ids,tags};
}

/** Apply one sourced contribution while preserving enough provenance to remove only that source later. */
export function applyStatus(state:StatusState,definitions:readonly StatusDefinition[],request:ApplyStatusRequest):ApplyStatusResult {
 const map=definitionMap(definitions),definition=map.get(statusKey(request.definitionRef));
 if(!definition)return {state:cloneState(state),applied:false,reason:`Missing status ${statusKey(request.definitionRef)}.`};
 const validation=validateStatusDefinition(definition);
 if(validation.length)return {state:cloneState(state),applied:false,reason:validation[0]};
 if(request.definitionRef.collection!=='status'||!finite(request.magnitude))return {state:cloneState(state),applied:false,reason:'Status reference and magnitude are invalid.'};
 const immunity=activeImmunity(state,map,request.affectedUnitId);
 for(const id of request.intrinsicImmunity?.statusIds??[])immunity.ids.add(id);
 for(const tag of request.intrinsicImmunity?.tags??[])immunity.tags.add(tag);
 if(immunity.ids.has(definition.id)||definition.tags.some(tag=>immunity.tags.has(tag)))return {state:cloneState(state),applied:false,reason:`${definition.name} is blocked by immunity.`};
 const next=cloneState(state),sequence=next.nextSequence++;
 const remaining=request.duration===undefined?(definition.duration?.count??null):request.duration;
 if(remaining!==null&&(!Number.isInteger(remaining)||remaining<1))return {state:cloneState(state),applied:false,reason:'Status duration must be null or a positive integer.'};
 const incoming:StatusContribution={id:request.contributionId??`${definition.id}:${sequence}`,sourceId:request.sourceId,magnitude:request.magnitude,remaining,sequence};
 let status=next.statuses.find(entry=>entry.affectedUnitId===request.affectedUnitId&&statusKey(entry.definitionRef)===statusKey(request.definitionRef));
 if(!status){status={definitionRef:structuredClone(request.definitionRef),affectedUnitId:request.affectedUnitId,contributions:[]};next.statuses.push(status);}
 if(definition.stacking.policy==='replace')status.contributions=[incoming];
 else if(definition.stacking.policy==='refresh'){
  const same=status.contributions.find(entry=>entry.sourceId===request.sourceId);
  if(same){same.magnitude=request.magnitude;same.remaining=remaining;same.sequence=sequence;same.id=incoming.id;}
  else status.contributions.push(incoming);
 } else if(definition.stacking.policy==='strongest')status.contributions.push(incoming);
 else {
  status.contributions.push(incoming);
  status.contributions.sort((a,b)=>a.sequence-b.sequence);
  while(status.contributions.length>definition.stacking.maxStacks)status.contributions.shift();
 }
 return {state:next,applied:true};
}

function strongest(contributions:readonly StatusContribution[]):StatusContribution|undefined {
 return [...contributions].sort((a,b)=>Math.abs(b.magnitude)-Math.abs(a.magnitude)||b.sequence-a.sequence||a.sourceId.localeCompare(b.sourceId))[0];
}

export function effectiveStatusMagnitude(status:AppliedStatus,definition:StatusDefinition):number {
 if(!status.contributions.length)return 0;
 if(definition.stacking.policy==='bounded-additive'){
  const sum=status.contributions.reduce((total,entry)=>total+entry.magnitude,0);
  return Math.max(definition.stacking.minMagnitude??-Infinity,Math.min(definition.stacking.maxMagnitude??Infinity,sum));
 }
 if(definition.stacking.policy==='refresh')return [...status.contributions].sort((a,b)=>b.sequence-a.sequence)[0].magnitude;
 return strongest(status.contributions)?.magnitude??0;
}

/** Remove contributions from one source without disturbing unrelated status sources. */
export function removeStatusSource(state:StatusState,unitId:string,sourceId:string,statusId?:string):StatusState {
 const next=cloneState(state);
 for(const status of next.statuses)if(status.affectedUnitId===unitId&&(!statusId||status.definitionRef.id===statusId))status.contributions=status.contributions.filter(entry=>entry.sourceId!==sourceId);
 next.statuses=next.statuses.filter(status=>status.contributions.length>0);
 return next;
}

function orderedStatuses(state:StatusState,definitions:Map<string,StatusDefinition>,unitId:string):Array<{status:AppliedStatus;definition:StatusDefinition;magnitude:number}> {
 return state.statuses.flatMap(status=>{
  const definition=getDefinition(definitions,status);
  return status.affectedUnitId===unitId&&definition?[{status,definition,magnitude:effectiveStatusMagnitude(status,definition)}]:[];
 }).sort((a,b)=>b.definition.priority-a.definition.priority||a.definition.id.localeCompare(b.definition.id)||a.status.contributions[0].sequence-b.status.contributions[0].sequence);
}

/** Derive a temporary value; the supplied base value and unit state are never mutated. */
export function resolveStatusModifiedValue(baseValue:number,state:StatusState,definitions:readonly StatusDefinition[],unitId:string,query:StatusModifierQuery):number {
 const entries=orderedStatuses(state,definitionMap(definitions),unitId).flatMap(entry=>entry.definition.modifiers
  .filter(modifier=>modifier.target===query.target&&modifier.key===query.key)
  .map(modifier=>({modifier,magnitude:entry.magnitude,definition:entry.definition}))
 ).sort((a,b)=>a.modifier.priority-b.modifier.priority||a.definition.priority-b.definition.priority||b.definition.id.localeCompare(a.definition.id));
 let value=baseValue;
 for(const entry of entries){
  const operand=entry.modifier.scaleByMagnitude?entry.modifier.value*entry.magnitude:entry.modifier.value;
  value=entry.modifier.operation==='add'?value+operand:entry.modifier.operation==='multiply'?value*operand:operand;
 }
 return query.target==='action-cost'?Math.max(0,value):value;
}

export function statusRestrictions(state:StatusState,definitions:readonly StatusDefinition[],unitId:string,kind:StatusRestriction['kind'],actionTags:readonly string[]=[]):StatusRestrictionResult {
 const reasons=orderedStatuses(state,definitionMap(definitions),unitId).flatMap(entry=>entry.definition.restrictions
  .filter(restriction=>restriction.kind===kind&&(restriction.tag===undefined||actionTags.includes(restriction.tag)))
  .map(restriction=>({reason:restriction.reason,priority:restriction.priority,definitionPriority:entry.definition.priority,id:entry.definition.id}))
 ).sort((a,b)=>b.priority-a.priority||b.definitionPriority-a.definitionPriority||a.id.localeCompare(b.id)).map(entry=>entry.reason);
 return {restricted:reasons.length>0,reasons};
}

function eventApplies(event:StatusBoundaryEvent,unit:StatusUnitState):boolean {
 if(event.unitId!==undefined)return event.unitId===unit.id;
 if(event.teamId!==undefined)return event.teamId===unit.teamId;
 return true;
}

function conditionMet(condition:StatusRemovalCondition,unit:StatusUnitState):boolean {
 const value=condition.source==='stat'?unit.stats[condition.key]:unit.resources[condition.key];
 return value!==undefined&&compare(value,condition.comparison,condition.value);
}

/** Apply ongoing effects, expire contributions and evaluate removal exactly once per boundary id. */
export function processStatusBoundary(state:StatusState,definitions:readonly StatusDefinition[],units:readonly StatusUnitState[],event:StatusBoundaryEvent):StatusBoundaryResult {
 if(state.processedBoundaries.includes(event.id))return {state:cloneState(state),units:cloneUnits(units),events:[],alreadyProcessed:true};
 const next=cloneState(state),nextUnits=cloneUnits(units),events:StatusTickEvent[]=[],map=definitionMap(definitions);
 for(const status of next.statuses){
  const definition=getDefinition(map,status),unit=nextUnits.find(candidate=>candidate.id===status.affectedUnitId);
  if(!definition||!unit||!eventApplies(event,unit))continue;
  const magnitude=effectiveStatusMagnitude(status,definition);
  for(const effect of definition.ongoing.filter(candidate=>candidate.boundary===event.kind)){
   const amount=effect.scaleByMagnitude?effect.amount*magnitude:effect.amount;
   const store=effect.operation==='damage'?unit.stats:unit.resources;
   const before=store[effect.statId]??0;
   store[effect.statId]=effect.operation==='damage'?before-Math.abs(amount):before+amount;
   events.push({statusId:definition.id,unitId:unit.id,operation:effect.operation,key:effect.statId,amount:store[effect.statId]-before,detail:`${definition.name} changed ${effect.statId} by ${store[effect.statId]-before}.`});
  }
  if(definition.duration?.boundary===event.kind){
   for(const contribution of status.contributions)if(contribution.remaining!==null)contribution.remaining-=1;
   const expired=status.contributions.filter(contribution=>contribution.remaining===0);
   status.contributions=status.contributions.filter(contribution=>contribution.remaining===null||contribution.remaining>0);
   if(expired.length)events.push({statusId:definition.id,unitId:unit.id,operation:'expired',detail:`${definition.name} expired (${expired.length} contribution${expired.length===1?'':'s'}).`});
  }
  if(status.contributions.length&&definition.removeWhen.some(condition=>conditionMet(condition,unit))){
   status.contributions=[];
   events.push({statusId:definition.id,unitId:unit.id,operation:'removed',detail:`${definition.name} was removed by its condition.`});
  }
 }
 next.statuses=next.statuses.filter(status=>status.contributions.length>0);
 next.processedBoundaries.push(event.id);
 if(next.processedBoundaries.length>256)next.processedBoundaries.splice(0,next.processedBoundaries.length-256);
 return {state:next,units:nextUnits,events,alreadyProcessed:false};
}

/** Remove matching statuses in deterministic priority/application order. */
export function cleanseStatuses(state:StatusState,definitions:readonly StatusDefinition[],unitId:string,selector:CleanseSelector={}):{state:StatusState;removed:string[]} {
 const next=cloneState(state),map=definitionMap(definitions),ids=new Set(selector.statusIds??[]),tags=new Set(selector.tags??[]),sources=new Set(selector.sourceIds??[]),limit=selector.maximum??Infinity;
 const candidates=next.statuses.filter(status=>status.affectedUnitId===unitId).map(status=>({status,definition:getDefinition(map,status)})).filter((entry):entry is {status:AppliedStatus;definition:StatusDefinition}=>!!entry.definition)
  .filter(entry=>(ids.size===0&&tags.size===0&&sources.size===0)||ids.has(entry.definition.id)||entry.definition.tags.some(tag=>tags.has(tag))||entry.status.contributions.some(contribution=>sources.has(contribution.sourceId)))
  .sort((a,b)=>b.definition.priority-a.definition.priority||a.definition.id.localeCompare(b.definition.id)||a.status.contributions[0].sequence-b.status.contributions[0].sequence);
 const removed:string[]=[];
 for(const entry of candidates.slice(0,limit)){
  if(sources.size)entry.status.contributions=entry.status.contributions.filter(contribution=>!sources.has(contribution.sourceId));
  else entry.status.contributions=[];
  removed.push(entry.definition.id);
 }
 next.statuses=next.statuses.filter(status=>status.contributions.length>0);
 return {state:next,removed};
}

export function freezeStatusSnapshot(definitions:readonly StatusDefinition[]):readonly Readonly<StatusDefinition>[] {
 return deepFreeze(structuredClone(definitions));
}
