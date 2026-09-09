import type {BattleCheckRequest} from './battleRuntimeTypes';
import type {CheckContext,StatSource} from './statBindings';
import {resolveStatBindings} from './statBindings';
import {mechanicSpec,simulationRequest,type CheckRun} from './mechanics';
import {profileStatBonuses} from './content';
import {simulationInput} from './boardAdapter';

/** Resolve a runtime check against the live deployed units and their equipment. */
export async function resolveBattleCheck(request:BattleCheckRequest):Promise<CheckRun>{
 const setup=request.setup;
 const actor=setup.units.find(unit=>unit.id===request.actorId);
 if(!actor)throw new Error(`Unit "${request.actorId}" was not found.`);
 const target=request.targetId===undefined?undefined:setup.units.find(unit=>unit.id===request.targetId);
 if(request.targetId!==undefined&&!target)throw new Error(`Unit "${request.targetId}" was not found.`);
 const statNames=Object.fromEntries(setup.content.stats.map(stat=>[stat.id,stat.name]));
 const source=(unit:typeof actor):StatSource=>({id:`unit:${unit.id}`,name:`Live · ${unit.profileSnapshot.name}`,stats:unit.stats,
  bonuses:profileStatBonuses(setup.content,unit.profileSnapshot),statNames});
 const context:CheckContext={actor:source(actor),target:target?source(target):undefined};
 const resolved=resolveStatBindings(request.mechanic,context);
 const body={input:simulationInput(setup.board),spec:mechanicSpec(resolved.mechanic),seed:request.seed,
  ...(request.manualRolls===undefined?{}:{manualRolls:request.manualRolls}),
  sandboxState:{actor:{...Object.fromEntries(Object.entries(request.statuses?.[actor.id]??{}).map(([k,v])=>[k,v.value])),...actor.stats},target:target?{...Object.fromEntries(Object.entries(request.statuses?.[target.id]??{}).map(([k,v])=>[k,v.value])),...target.stats}:{} }};
 const run=await simulationRequest<CheckRun>('check',body);
 if(resolved.contributions.length){
  run.result.audit.bindingContributions=structuredClone(resolved.contributions);
 }
 return run;
}
