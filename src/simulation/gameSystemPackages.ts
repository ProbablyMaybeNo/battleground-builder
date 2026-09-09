import {deepFreeze,preflightActionDefinition,systemReferenceKey,type ActionDefinition,type ActionPreflightIssue,type BuiltInActionTemplate,type ReferenceCollection,type SystemReference} from './actionSystem';
import {validateStatusDefinition,type StatusDefinition} from './statusEffects';

export interface GameSystemComponent<T=unknown> {
 id:string;
 version:number;
 name:string;
 value:T;
}

export interface GameSystemEffectComponent extends GameSystemComponent {
 operation:string;
}

export interface GameSystemPackage {
 schema:'nexus.game_system';
 version:1;
 id:string;
 revision:number;
 name:string;
 description:string;
 stats:GameSystemComponent[];
 mechanics:GameSystemComponent[];
 content:GameSystemComponent[];
 effects:GameSystemEffectComponent[];
 turnSettings:GameSystemComponent;
 actions:ActionDefinition[];
 statuses:StatusDefinition[];
}

export interface FrozenGameSystemSnapshot {
 schema:'nexus.game_system_snapshot';
 version:1;
 source:SystemReference;
 capturedAt:string;
 system:Readonly<GameSystemPackage>;
}

export interface GameSystemPreflightOptions {
 supportedTemplates?:readonly BuiltInActionTemplate[];
 supportedEffectOperations?:readonly string[];
}

export interface GameSystemIssue extends ActionPreflightIssue {}

export class GameSystemValidationError extends Error {
 readonly issues:GameSystemIssue[];
 constructor(issues:GameSystemIssue[]){super(issues.map(issue=>`${issue.path}: ${issue.message}`).join('\n'));this.name='GameSystemValidationError';this.issues=issues;}
}

const collections:readonly [ReferenceCollection,keyof Pick<GameSystemPackage,'stats'|'mechanics'|'content'|'effects'>][]=[
 ['stat','stats'],['mechanic','mechanics'],['content','content'],['effect','effects'],
];

function componentReference(collection:ReferenceCollection,component:{id:string;version:number}):SystemReference{return {collection,id:component.id,version:component.version}}

/** Enumerate every stable reference represented by a package, including reusable actions and statuses. */
export function gameSystemReferences(system:GameSystemPackage):SystemReference[] {
 const refs:SystemReference[]=[];
 for(const [collection,key] of collections)for(const component of system[key])refs.push(componentReference(collection,component));
 refs.push(componentReference('turn-settings',system.turnSettings));
 for(const action of system.actions)refs.push({collection:'action',id:action.id,version:action.definitionVersion});
 for(const status of system.statuses)refs.push({collection:'status',id:status.id,version:status.definitionVersion});
 return refs;
}

export function preflightGameSystem(system:GameSystemPackage,options:GameSystemPreflightOptions={}):GameSystemIssue[] {
 const issues:GameSystemIssue[]=[];
 const invalid=(path:string,message:string)=>issues.push({path,code:'invalid',message});
 if(system.schema!=='nexus.game_system'||system.version!==1)invalid('$','Expected nexus.game_system version 1.');
 if(!system.id.trim())invalid('$.id','System id is required.');
 if(!system.name.trim())invalid('$.name','System name is required.');
 if(!Number.isInteger(system.revision)||system.revision<1)invalid('$.revision','Revision must be a positive integer.');
 const references=gameSystemReferences(system),seen=new Set<string>();
 references.forEach((ref,index)=>{
  const key=systemReferenceKey(ref);
  if(!ref.id.trim()||!Number.isInteger(ref.version)||ref.version<1)invalid(`$.references[${index}]`,`Invalid stable reference ${key}.`);
  if(seen.has(key))issues.push({path:`$.references[${index}]`,code:'duplicate',message:`Duplicate stable reference ${key}.`});
  seen.add(key);
 });
 system.actions.forEach((action,index)=>{
  for(const issue of preflightActionDefinition(action,{references,supportedTemplates:options.supportedTemplates}))issues.push({...issue,path:`$.actions[${index}]${issue.path==='$'?'':issue.path.slice(1)}`});
 });
 system.statuses.forEach((status,index)=>validateStatusDefinition(status).forEach(message=>invalid(`$.statuses[${index}]`,message)));
 if(options.supportedEffectOperations){
  const supported=new Set(options.supportedEffectOperations);
  system.effects.forEach((effect,index)=>{if(!supported.has(effect.operation))issues.push({path:`$.effects[${index}].operation`,code:'unsupported-operation',message:`Effect operation "${effect.operation}" is not supported by this runtime.`});});
 }
 return issues;
}

export function validateGameSystem(system:GameSystemPackage,options:GameSystemPreflightOptions={}):GameSystemPackage {
 const issues=preflightGameSystem(system,options);
 if(issues.length)throw new GameSystemValidationError(issues);
 return structuredClone(system);
}

/** Duplicate a package independently while deliberately retaining all internal stable identities. */
export function duplicateGameSystem(system:GameSystemPackage,newId:string,newName:string):GameSystemPackage {
 const copy=validateGameSystem(system);
 if(!newId.trim()||!newName.trim())throw new Error('Duplicated game systems require an id and name.');
 copy.id=newId;
 copy.name=newName;
 copy.revision=1;
 return copy;
}

/** Create the next authored revision without changing internal component versions implicitly. */
export function reviseGameSystem(system:GameSystemPackage,update:(draft:GameSystemPackage)=>void):GameSystemPackage {
 const draft=validateGameSystem(system);
 update(draft);
 draft.revision=system.revision+1;
 return validateGameSystem(draft);
}

export function exportGameSystem(system:GameSystemPackage):string{return JSON.stringify(validateGameSystem(system))}

function record(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==='object'&&!Array.isArray(value)}

/** Parse a portable package and reject malformed or unresolved documents before replacing saved data. */
export function importGameSystem(json:string,options:GameSystemPreflightOptions={}):GameSystemPackage {
 let value:unknown;
 try{value=JSON.parse(json) as unknown;}catch(error){throw new Error(`Invalid game-system JSON: ${error instanceof Error?error.message:'parse failed'}`);}
 if(!record(value)||value.schema!=='nexus.game_system'||value.version!==1)throw new Error('Expected nexus.game_system version 1.');
 const arrayKeys=['stats','mechanics','content','effects','actions','statuses'] as const;
 for(const key of arrayKeys)if(!Array.isArray(value[key]))throw new Error(`$.${key} must be an array.`);
 if(!record(value.turnSettings))throw new Error('$.turnSettings must be an object.');
 if(typeof value.id!=='string'||typeof value.name!=='string'||typeof value.description!=='string'||typeof value.revision!=='number')throw new Error('Game-system metadata is invalid.');
 for(const key of ['stats','mechanics','content','effects'] as const)for(const [index,component] of (value[key] as unknown[]).entries())if(!record(component)||typeof component.id!=='string'||typeof component.version!=='number'||typeof component.name!=='string')throw new Error(`$.${key}[${index}] is invalid.`);
 for(const [index,candidate] of (value.actions as unknown[]).entries())if(!record(candidate)||!record(candidate.eligibility)||!record(candidate.cost)||!Array.isArray(candidate.tags)||!Array.isArray(candidate.assignments)||!Array.isArray(candidate.effects)||!Array.isArray(candidate.cost.resources)||!Array.isArray(candidate.eligibility.targets))throw new Error(`$.actions[${index}] is invalid.`);
 for(const [index,candidate] of (value.statuses as unknown[]).entries())if(!record(candidate)||!record(candidate.stacking)||!Array.isArray(candidate.tags)||!Array.isArray(candidate.modifiers)||!Array.isArray(candidate.restrictions)||!Array.isArray(candidate.ongoing)||!Array.isArray(candidate.removeWhen)||!record(candidate.grantsImmunity)||!Array.isArray(candidate.grantsImmunity.statusIds)||!Array.isArray(candidate.grantsImmunity.tags))throw new Error(`$.statuses[${index}] is invalid.`);
 return validateGameSystem(value as unknown as GameSystemPackage,options);
}

/** Capture a battle-safe package whose nested values cannot be mutated by later library edits. */
export function freezeGameSystemSnapshot(system:GameSystemPackage,capturedAt=new Date().toISOString()):FrozenGameSystemSnapshot {
 const checked=validateGameSystem(system);
 return deepFreeze({schema:'nexus.game_system_snapshot',version:1,source:{collection:'game-system',id:checked.id,version:checked.revision},capturedAt,system:checked}) as FrozenGameSystemSnapshot;
}
