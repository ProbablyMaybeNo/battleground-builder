export type ReferenceCollection = 'game-system'|'stat'|'mechanic'|'content'|'action'|'status'|'effect'|'turn-settings';

/** A portable reference which never relies on an array position or display name. */
export interface SystemReference {
 collection:ReferenceCollection;
 id:string;
 version:number;
}

export type BuiltInActionTemplate = 'move'|'attack'|'hack'|'interact'|'capture';
export type ActionTargetKind = 'self'|'ally'|'enemy'|'terrain'|'objective';
export type ActionUseScope = 'action'|'activation'|'team-turn'|'round'|'battle';

export interface ActionAssignment {
 kind:'game-system'|'unit'|'equipment';
 ref?:SystemReference;
}

export interface ActionEligibility {
 targets:ActionTargetKind[];
 minRange?:number;
 maxRange?:number;
 requiresSight?:boolean;
 requiresContact?:boolean;
 actorTags?:string[];
 actorStatuses?:SystemReference[];
 targetTags?:string[];
 targetStatuses?:SystemReference[];
 useLimit?:{scope:ActionUseScope;maximum:number};
}

export interface ActionResourceCost {statRef:SystemReference;amount:number}

export interface ActionEffectBinding {
 effectRef:SystemReference;
 when:'always'|'success'|'failure';
 target:'actor'|'target';
}

export interface ActionDefinition {
 schema:'nexus.action';
 version:1;
 id:string;
 definitionVersion:number;
 name:string;
 description:string;
 tags:string[];
 assignments:ActionAssignment[];
 eligibility:ActionEligibility;
 cost:{ap:number;resources:ActionResourceCost[]};
 checkRef:null|SystemReference;
 effects:ActionEffectBinding[];
 template?:BuiltInActionTemplate;
}

export interface ActionSubject {
 id:string;
 teamId?:string;
 tags:readonly string[];
 statusRefs:readonly SystemReference[];
 ap?:number;
 resources?:Readonly<Record<string,number>>;
}

export interface ActionTarget extends ActionSubject {
 kind:'unit'|'terrain'|'objective';
}

export interface ActionAvailabilityContext {
 actor:ActionSubject;
 target?:ActionTarget;
 distance?:number;
 hasSight?:boolean;
 inContact?:boolean;
 uses?:Partial<Record<ActionUseScope,number>>;
}

export type ActionUnavailableCode =
 |'missing-target'|'invalid-target'|'out-of-range'|'sight-required'|'contact-required'
 |'missing-actor-tag'|'missing-actor-status'|'missing-target-tag'|'missing-target-status'
 |'use-limit'|'insufficient-ap'|'insufficient-resource'|'template-unavailable'|'missing-template-router';

export interface ActionUnavailableReason {code:ActionUnavailableCode;message:string;ref?:string}
export interface ActionAvailability {available:boolean;reasons:ActionUnavailableReason[]}

export interface ActionTemplateRoute {
 template:BuiltInActionTemplate;
 action:Readonly<ActionDefinition>;
 context:ActionAvailabilityContext;
}

/** Existing runtime actions plug into this callback after shared eligibility is checked. */
export type ActionTemplateRouter = (route:ActionTemplateRoute)=>ActionAvailability|readonly ActionUnavailableReason[];

export interface ActionPreflightCatalog {references:readonly SystemReference[];supportedTemplates?:readonly BuiltInActionTemplate[]}
export interface ActionPreflightIssue {path:string;code:'invalid'|'duplicate'|'missing-reference'|'unsupported-operation';message:string}

const stableKey=(ref:SystemReference)=>`${ref.collection}:${ref.id}@${ref.version}`;
const hasRef=(refs:readonly SystemReference[],wanted:SystemReference)=>refs.some(ref=>stableKey(ref)===stableKey(wanted));
const finite=(value:number)=>Number.isFinite(value);
const unique=(values:readonly string[])=>new Set(values).size===values.length;

export function systemReferenceKey(ref:SystemReference):string {return stableKey(ref)}

export function preflightActionDefinition(action:ActionDefinition,catalog:ActionPreflightCatalog):ActionPreflightIssue[] {
 const issues:ActionPreflightIssue[]=[];
 const invalid=(path:string,message:string)=>issues.push({path,code:'invalid',message});
 const missing=(path:string,ref:SystemReference)=>issues.push({path,code:'missing-reference',message:`Missing ${stableKey(ref)}.`});
 if(action.schema!=='nexus.action'||action.version!==1)invalid('$','Expected nexus.action version 1.');
 if(!action.id.trim())invalid('$.id','Action id is required.');
 if(!Number.isInteger(action.definitionVersion)||action.definitionVersion<1)invalid('$.definitionVersion','Definition version must be a positive integer.');
 if(!action.name.trim())invalid('$.name','Action name is required.');
 if(!unique(action.tags))issues.push({path:'$.tags',code:'duplicate',message:'Action tags must be unique.'});
 if(!action.eligibility.targets.length||!unique(action.eligibility.targets))invalid('$.eligibility.targets','Targets must contain unique supported target kinds.');
 if(action.eligibility.minRange!==undefined&&(!finite(action.eligibility.minRange)||action.eligibility.minRange<0))invalid('$.eligibility.minRange','Minimum range must be non-negative.');
 if(action.eligibility.maxRange!==undefined&&(!finite(action.eligibility.maxRange)||action.eligibility.maxRange<0))invalid('$.eligibility.maxRange','Maximum range must be non-negative.');
 if((action.eligibility.minRange??0)>(action.eligibility.maxRange??Infinity))invalid('$.eligibility','Minimum range cannot exceed maximum range.');
 if(action.eligibility.useLimit&&(!Number.isInteger(action.eligibility.useLimit.maximum)||action.eligibility.useLimit.maximum<1))invalid('$.eligibility.useLimit.maximum','Use limit must be a positive integer.');
 if(!Number.isInteger(action.cost.ap)||action.cost.ap<0)invalid('$.cost.ap','AP cost must be a non-negative integer.');
 const resourceKeys=new Set<string>();
 action.cost.resources.forEach((cost,index)=>{
  const key=stableKey(cost.statRef);
  if(cost.statRef.collection!=='stat')invalid(`$.cost.resources[${index}].statRef`,'Resource costs must reference a stat.');
  if(resourceKeys.has(key))issues.push({path:`$.cost.resources[${index}].statRef`,code:'duplicate',message:`Duplicate resource ${key}.`});
  resourceKeys.add(key);
  if(!Number.isInteger(cost.amount)||cost.amount<0)invalid(`$.cost.resources[${index}].amount`,'Resource cost must be a non-negative integer.');
 });
 const refs:{path:string;ref:SystemReference}[]=[];
 action.assignments.forEach((assignment,index)=>{
  if(assignment.kind==='game-system'&&assignment.ref!==undefined)invalid(`$.assignments[${index}].ref`,'Game-system assignment does not take a reference.');
  if(assignment.kind!=='game-system'){
   if(!assignment.ref)invalid(`$.assignments[${index}].ref`,'Unit and equipment assignments require a reference.');
   else refs.push({path:`$.assignments[${index}].ref`,ref:assignment.ref});
  }
 });
 if(action.checkRef){
  if(action.checkRef.collection!=='mechanic')invalid('$.checkRef','Checks must reference a mechanic.');
  refs.push({path:'$.checkRef',ref:action.checkRef});
 }
 action.cost.resources.forEach((cost,index)=>refs.push({path:`$.cost.resources[${index}].statRef`,ref:cost.statRef}));
 action.effects.forEach((effect,index)=>{
  if(effect.effectRef.collection!=='effect'&&effect.effectRef.collection!=='status')invalid(`$.effects[${index}].effectRef`,'Effect binding must reference an effect or status.');
  refs.push({path:`$.effects[${index}].effectRef`,ref:effect.effectRef});
 });
 [...(action.eligibility.actorStatuses??[]),...(action.eligibility.targetStatuses??[])].forEach((ref,index)=>{
  if(ref.collection!=='status')invalid('$.eligibility','Required statuses must reference status definitions.');
  refs.push({path:`$.eligibility.statusRefs[${index}]`,ref});
 });
 for(const entry of refs)if(!hasRef(catalog.references,entry.ref))missing(entry.path,entry.ref);
 if(action.template&&catalog.supportedTemplates&&!catalog.supportedTemplates.includes(action.template))issues.push({path:'$.template',code:'unsupported-operation',message:`Template "${action.template}" is not supported by this runtime.`});
 return issues;
}

function relation(actor:ActionSubject,target:ActionTarget|undefined):ActionTargetKind|undefined {
 if(!target)return undefined;
 if(target.kind==='terrain'||target.kind==='objective')return target.kind;
 if(target.id===actor.id)return 'self';
 return target.teamId!==undefined&&target.teamId===actor.teamId?'ally':'enemy';
}

function includesRef(values:readonly SystemReference[],wanted:SystemReference):boolean{return values.some(value=>stableKey(value)===stableKey(wanted))}

/** Evaluate common action legality and optionally delegate legacy template-specific checks. */
export function evaluateActionAvailability(action:Readonly<ActionDefinition>,context:ActionAvailabilityContext,router?:ActionTemplateRouter):ActionAvailability {
 const reasons:ActionUnavailableReason[]=[];
 const expected=action.eligibility.targets;
 const actual=context.target?relation(context.actor,context.target):expected.includes('self')?'self':undefined;
 if(!actual)reasons.push({code:'missing-target',message:'Choose a target.'});
 else if(!expected.includes(actual))reasons.push({code:'invalid-target',message:`This action cannot target ${actual}.`});
 const min=action.eligibility.minRange,max=action.eligibility.maxRange;
 if((min!==undefined||max!==undefined)&&context.distance===undefined)reasons.push({code:'out-of-range',message:'Target distance is unavailable.'});
 else if(context.distance!==undefined&&((min!==undefined&&context.distance<min)||(max!==undefined&&context.distance>max)))reasons.push({code:'out-of-range',message:`Target is at ${context.distance}; allowed range is ${min??0} to ${max??'unbounded'}.`});
 if(action.eligibility.requiresSight&&context.hasSight!==true)reasons.push({code:'sight-required',message:'This action requires line of sight.'});
 if(action.eligibility.requiresContact&&context.inContact!==true)reasons.push({code:'contact-required',message:'This action requires contact.'});
 for(const tag of action.eligibility.actorTags??[])if(!context.actor.tags.includes(tag))reasons.push({code:'missing-actor-tag',message:`Actor requires tag "${tag}".`,ref:tag});
 for(const status of action.eligibility.actorStatuses??[])if(!includesRef(context.actor.statusRefs,status))reasons.push({code:'missing-actor-status',message:`Actor requires status ${stableKey(status)}.`,ref:stableKey(status)});
 for(const tag of action.eligibility.targetTags??[])if(!context.target?.tags.includes(tag))reasons.push({code:'missing-target-tag',message:`Target requires tag "${tag}".`,ref:tag});
 for(const status of action.eligibility.targetStatuses??[])if(!context.target||!includesRef(context.target.statusRefs,status))reasons.push({code:'missing-target-status',message:`Target requires status ${stableKey(status)}.`,ref:stableKey(status)});
 const limit=action.eligibility.useLimit;
 if(limit&&(context.uses?.[limit.scope]??0)>=limit.maximum)reasons.push({code:'use-limit',message:`Use limit reached for this ${limit.scope}.`});
 if((context.actor.ap??0)<action.cost.ap)reasons.push({code:'insufficient-ap',message:`Requires ${action.cost.ap} AP.`});
 for(const cost of action.cost.resources){
  const key=stableKey(cost.statRef),byStableKey=context.actor.resources?.[key],byId=context.actor.resources?.[cost.statRef.id];
  if((byStableKey??byId??0)<cost.amount)reasons.push({code:'insufficient-resource',message:`Requires ${cost.amount} of ${cost.statRef.id}.`,ref:key});
 }
 if(reasons.length===0&&action.template){
  if(!router)reasons.push({code:'missing-template-router',message:`No runtime route is registered for template "${action.template}".`});
  else {
   const routed=router({template:action.template,action,context});
   reasons.push(...('available' in routed?routed.reasons:routed));
  }
 }
 return {available:reasons.length===0,reasons};
}

/** Copy and recursively freeze an action so later catalog edits cannot alter a battle. */
export function freezeActionSnapshot(action:ActionDefinition):Readonly<ActionDefinition> {
 return deepFreeze(structuredClone(action));
}

export function deepFreeze<T>(value:T):Readonly<T> {
 if(value&&typeof value==='object'&&!Object.isFrozen(value)){
  Object.freeze(value);
  for(const child of Object.values(value as Record<string,unknown>))deepFreeze(child);
 }
 return value as Readonly<T>;
}
