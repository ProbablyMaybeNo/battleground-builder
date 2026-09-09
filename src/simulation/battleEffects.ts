import type {CheckRun} from './mechanics';
import type {BattleRuntime} from './battleRuntimeTypes';

export interface BattleStatus {value:number;remaining:number|null}
type AuditState=Record<string,Record<string,number>>;
const finite=(value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value);

/** Apply rule effects recorded by an advanced check, atomically, to a runtime snapshot. */
export function applyBattleCheckEffects(runtime:BattleRuntime,check:CheckRun,actorId:string,targetId?:string):BattleRuntime {
 const audit=(check.result.audit.advanced??{}) as Record<string,unknown>;
 const before=audit.stateBefore as AuditState|undefined,after=audit.stateAfter as AuditState|undefined;
 const statusesAudit=audit.statuses as Record<string,Record<string,{stacks:number;remaining:number|null}>>|undefined;
 if(!before&&!after&&!statusesAudit)return structuredClone(runtime);
 if(!before||!after)throw new Error('Advanced outcome audit is missing state snapshots.');
 const next=structuredClone(runtime), units={actor:next.setup.units.find(unit=>unit.id===actorId),target:targetId?next.setup.units.find(unit=>unit.id===targetId):undefined};
 if(!units.actor)throw new Error(`Unit "${actorId}" was not found.`);
 if(targetId&&!units.target)throw new Error(`Unit "${targetId}" was not found.`);
 const definitions=new Map(next.setup.content.stats.map(stat=>[stat.id,stat]));
 const changes:{unit:typeof units.actor;stat:string;value:number}[]=[];
 for(const owner of ['actor','target'] as const){
  const unit=units[owner], oldValues=before[owner], newValues=after[owner];
  if(!unit||!oldValues||!newValues)continue;
  for(const [stat,value] of Object.entries(newValues)){
   if(next.statuses?.[unit.id]?.[stat]&&value===oldValues[stat]&&!Object.hasOwn(unit.stats,stat))continue;
   if(!Object.hasOwn(unit.stats,stat)||!definitions.has(stat))throw new Error(`Outcome references unknown ${owner} stat "${stat}".`);
   if(!finite(value)||!finite(oldValues[stat]))throw new Error(`Outcome stat "${stat}" must be finite.`);
   const definition=definitions.get(stat)!;
   if(value<definition.min||value>definition.max)throw new Error(`Outcome stat "${stat}" is outside its definition bounds.`);
   if(value!==oldValues[stat])changes.push({unit,stat,value});
  }
 }
 const statusUpdates:{unitId:string;key:string;status:BattleStatus}[]=[];
 for(const owner of ['actor','target'] as const){
  const unit=units[owner], entries=statusesAudit?.[owner]; if(!unit||!entries)continue;
  for(const [key,entry] of Object.entries(entries)){
   if(!entry||typeof key!=='string'||!finite(entry.stacks)||entry.stacks<0||!(entry.remaining===null||(Number.isInteger(entry.remaining)&&entry.remaining>0)))throw new Error(`Invalid outcome status "${key}".`);
   statusUpdates.push({unitId:unit.id,key,status:{value:entry.stacks,remaining:entry.remaining}});
  }
 }
 for(const change of changes){const def=definitions.get(change.stat)!;if(change.value<def.min||change.value>def.max)throw Error('Combined outcome exceeds stat bounds.');change.unit.stats[change.stat]=change.value;}
 next.statuses=next.statuses??{};
 for(const update of statusUpdates){next.statuses[update.unitId]=next.statuses[update.unitId]??{};const old=next.statuses[update.unitId][update.key];next.statuses[update.unitId][update.key]=old?{value:old.value+update.status.value,remaining:old.remaining===null||update.status.remaining===null?null:Math.max(old.remaining,update.status.remaining)}:update.status;}
 const health=next.rules.healthStatId;
 for(const unit of [units.actor,units.target])if(unit&&finite(unit.stats[health])&&unit.stats[health]<=0&&!next.eliminated.includes(unit.id)){next.eliminated.push(unit.id);unit.position=null;next.actions[unit.id]=0;}
 return next;
}

/** Decrement statuses on units belonging to the team whose turn just ended. */
export function advanceBattleStatuses(runtime:BattleRuntime,teamId:string):BattleRuntime {
 const next=structuredClone(runtime), owned=new Set(next.setup.units.filter(unit=>unit.teamId===teamId).map(unit=>unit.id));
 for(const unitId of owned){const entries=next.statuses?.[unitId];if(!entries)continue;for(const key of Object.keys(entries)){const remaining=entries[key].remaining;if(remaining===null)continue;if(remaining<=1)delete entries[key];else entries[key].remaining=remaining-1;}if(Object.keys(entries).length===0)delete next.statuses![unitId];}
 return next;
}
