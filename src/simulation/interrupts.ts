export type InterruptPoint = 'before-resolution' | 'movement-path';
export type InterruptPayment = 'reserve-then-spend' | 'spend-on-resolution';

export interface InterruptRule {
 id:string; name:string; point:InterruptPoint; actionId:string;
 optional:boolean; priority:number; maxDepth:number; allowChaining:boolean;
 triggerTags:string[]; responderTags:string[]; cost:number; payment:InterruptPayment;
 invalidOriginal:'refund'|'spend';
}
export interface InterruptCandidate {unitId:string;teamId:string;tags:string[];affordable:boolean;eligible:boolean;reason?:string}
export interface PendingInterrupt {
 id:string; ruleId:string; point:InterruptPoint; originalActionId:string; originalActorId:string;
 responders:string[]; index:number; depth:number; reservedCost:number; resolved:string[];
 status:'choosing'|'resolving'; pathIndex?:number; log:string[];
}
export interface InterruptChoice {responderId:string;choice:'react'|'pass'}

const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);

export function validateInterruptRule(rule:InterruptRule):InterruptRule{
 if(!rule||typeof rule.id!=='string'||!rule.id.trim()||typeof rule.name!=='string'||!rule.name.trim())throw Error('Interrupt rules require an id and name.');
 if(!['before-resolution','movement-path'].includes(rule.point))throw Error(`${rule.name}: unsupported interrupt point.`);
 if(!Number.isInteger(rule.priority)||!Number.isInteger(rule.maxDepth)||rule.maxDepth<0||rule.maxDepth>8)throw Error(`${rule.name}: priority and maximum depth are invalid.`);
 if(!Number.isInteger(rule.cost)||rule.cost<0||rule.cost>1000)throw Error(`${rule.name}: reaction cost is invalid.`);
 if(!['reserve-then-spend','spend-on-resolution'].includes(rule.payment)||!['refund','spend'].includes(rule.invalidOriginal))throw Error(`${rule.name}: payment policy is invalid.`);
 return structuredClone(rule);
}

/** Opens a deterministic responder queue; the caller supplies currently legal candidates. */
export function openInterrupt(ruleInput:InterruptRule,original:{id:string;actorId:string;tags:string[];pathIndex?:number},candidates:InterruptCandidate[],depth=0):PendingInterrupt|null{
 const rule=validateInterruptRule(ruleInput);
 if(depth>rule.maxDepth||(!rule.allowChaining&&depth>0))return null;
 if(rule.triggerTags.some(tag=>!original.tags.includes(tag)))return null;
 const responders=candidates.filter(c=>c.eligible&&c.affordable&&rule.responderTags.every(tag=>c.tags.includes(tag)))
  .sort((a,b)=>a.teamId.localeCompare(b.teamId)||a.unitId.localeCompare(b.unitId)).map(c=>c.unitId);
 if(!responders.length)return null;
 return {id:JSON.stringify([original.id,rule.id,depth,original.pathIndex??null]),ruleId:rule.id,point:rule.point,originalActionId:original.id,originalActorId:original.actorId,responders,index:0,depth,reservedCost:0,resolved:[],status:'choosing',...(original.pathIndex===undefined?{}:{pathIndex:original.pathIndex}),log:[`${rule.name} opened at ${rule.point}; ${responders.length} responder(s).`]};
}

export function currentResponder(pending:PendingInterrupt):string|null{return pending.responders[pending.index]??null;}

export function chooseInterrupt(ruleInput:InterruptRule,pendingInput:PendingInterrupt,choice:InterruptChoice):PendingInterrupt{
 const rule=validateInterruptRule(ruleInput),pending=structuredClone(pendingInput),current=currentResponder(pending);
 if(pending.status!=='choosing'||!current)throw Error('No interrupt choice is pending.');
 if(choice.responderId!==current)throw Error(`Waiting for interrupt choice from ${current}.`);
 if(choice.choice==='pass'&&!rule.optional)throw Error(`${rule.name} is mandatory and cannot be passed.`);
 if(choice.choice==='react'){
  pending.status='resolving';pending.reservedCost=rule.payment==='reserve-then-spend'?rule.cost:0;
  pending.log.push(`${current} committed ${rule.name}${pending.reservedCost?` and reserved ${pending.reservedCost}`:''}.`);
 }else{
  pending.resolved.push(current);pending.index+=1;pending.log.push(`${current} passed ${rule.name}.`);
 }
 return pending;
}

export function completeInterrupt(ruleInput:InterruptRule,pendingInput:PendingInterrupt,outcome:{responderId:string;originalStillLegal:boolean;summary:string}):{pending:PendingInterrupt|null;costSpent:number;refund:number;continueOriginal:boolean;log:string[]}{
 const rule=validateInterruptRule(ruleInput),pending=structuredClone(pendingInput),current=currentResponder(pending);
 if(pending.status!=='resolving'||current!==outcome.responderId)throw Error('That responder is not resolving the interrupt.');
 const paid=rule.payment==='spend-on-resolution'?rule.cost:pending.reservedCost;
 const refund=!outcome.originalStillLegal&&rule.invalidOriginal==='refund'?paid:0;
 pending.resolved.push(current);pending.index+=1;pending.status='choosing';pending.reservedCost=0;
 pending.log.push(outcome.summary,`${outcome.originalStillLegal?'Original action remains legal':'Original action became illegal'}; ${refund?`${refund} refunded`:`${paid} spent`}.`);
 const done=pending.index>=pending.responders.length||!outcome.originalStillLegal;
 return {pending:done?null:pending,costSpent:paid-refund,refund,continueOriginal:outcome.originalStillLegal,log:[...pending.log]};
}

export function validatePendingInterrupt(value:PendingInterrupt,rules:InterruptRule[],unitIds:Set<string>):PendingInterrupt{
 if(!value||typeof value.id!=='string'||!rules.some(r=>r.id===value.ruleId)||!unitIds.has(value.originalActorId))throw Error('Pending interrupt has missing references.');
 if(!Array.isArray(value.responders)||!value.responders.length||new Set(value.responders).size!==value.responders.length||value.responders.some(id=>!unitIds.has(id)))throw Error('Pending interrupt responder queue is invalid.');
 if(!Number.isInteger(value.index)||value.index<0||value.index>=value.responders.length||!Number.isInteger(value.depth)||value.depth<0||!finite(value.reservedCost)||value.reservedCost<0)throw Error('Pending interrupt counters are invalid.');
 if(!['choosing','resolving'].includes(value.status)||!Array.isArray(value.log)||value.log.some(x=>typeof x!=='string'))throw Error('Pending interrupt state is invalid.');
 return structuredClone(value);
}
