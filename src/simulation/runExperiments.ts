import {createSimulationBatch,type RunRecord,type BatchManifest} from './simulationRuns';
import {startBattle} from './battleRuntime';
import type {BattleRuntime} from './battleRuntimeTypes';
import {applyPatches,replayState,type ReplayFrame} from './runReplay';

export type Variation = {kind:'rule';field:'damage'|'penetration'|'actionsPerUnit'|'moveAllowance'|'rangedRange';value:number}
  |{kind:'unit';profileId:string;statId:string;value:number}
  |{kind:'weapon';equipmentId:string;field:'damage'|'penetration';value:number};
export interface Experiment {schema:'nexus.experiment';version:1;id:string;name:string;createdAt:string;baseline:string;variant:string;variation:Variation;before:number;seeds:number[]}
export function createExperiment(source:BattleRuntime,name:string,seeds:number[],variation:Variation,concurrency=1){
  if(!name.trim()||name.length>90||!Number.isFinite(variation.value))throw Error('Use an experiment name and a finite variation value.');
  const reset=source.phase2?.resetSnapshot,setup=structuredClone(reset?.setup??source.setup),rules=structuredClone(reset?.rules??source.rules);let before:number;
  if(variation.kind==='rule'){
    if(!['damage','penetration','actionsPerUnit','moveAllowance','rangedRange'].includes(variation.field))throw Error('Unknown rule variation.');
    before=rules[variation.field];rules[variation.field]=variation.value;
  }else if(variation.kind==='unit'){
    const profile=setup.content.profiles.find(p=>p.id===variation.profileId),stat=setup.content.stats.find(s=>s.id===variation.statId);
    if(!profile||!stat||!setup.units.some(u=>u.profileId===profile.id)||variation.value<stat.min||variation.value>stat.max)throw Error('Choose a deployed profile and a value within the stat limits.');
    before=profile.stats[stat.id];profile.stats[stat.id]=variation.value;
    for(const unit of setup.units.filter(u=>u.profileId===profile.id)){const delta=variation.value-before;unit.profileSnapshot.stats[stat.id]=variation.value;unit.stats[stat.id]+=delta;}
  }else if(variation.kind==='weapon'){
    const item=setup.content.equipment?.find(e=>e.id===variation.equipmentId);
    if(!item?.weapon||!['damage','penetration'].includes(variation.field))throw Error('Choose an existing weapon and supported field.');
    before=item.weapon[variation.field];item.weapon[variation.field]=variation.value;
  }else throw Error('Unknown experiment variation.');
  if(before===variation.value)throw Error('The variant must change the selected value.');
  const variant=startBattle(setup,rules,source.seed);variant.automation=structuredClone(source.automation);
  if(variant.milestone&&source.milestone)variant.milestone.system.capturedAt=source.milestone.system.capturedAt;
  const options={seeds,concurrency,delayMs:0,maxTimeMs:120000};
  const a=createSimulationBatch(source,{...options,name:name+' · baseline'}),b=createSimulationBatch(variant,{...options,name:name+' · variant'});
  const experiment:Experiment={schema:'nexus.experiment',version:1,id:crypto.randomUUID(),name,createdAt:new Date().toISOString(),baseline:a.manifest.id,variant:b.manifest.id,variation:structuredClone(variation),before,seeds:[...seeds]};
  return {experiment,batches:[a,b]};
}
export function validateExperiment(e:Experiment,batches:BatchManifest[]){
  const a=batches.find(b=>b.id===e?.baseline),b=batches.find(b=>b.id===e?.variant);
  if(!e||e.schema!=='nexus.experiment'||e.version!==1||typeof e.id!=='string'||!e.id||typeof e.name!=='string'||!e.name.trim()||!a||!b||a.id===b.id||a.engine!==b.engine||JSON.stringify(a.seeds)!==JSON.stringify(b.seeds)||JSON.stringify(e.seeds)!==JSON.stringify(a.seeds)||!Number.isFinite(e.before)||!Number.isFinite(e.variation?.value))throw Error('Invalid experiment manifest.');
  return e;
}
export interface HeatPoint {kind:'movement'|'casualty'|'contest';x:number;y:number;z:number;runId:string;step:number}
export interface RunObservation {id:string;seed:number;status:string;message?:string;winner:string|null;rounds:number;actions:number;damage:number;casualties:number;score:number;apSpent:number;poolSpent:number;unitResourcesSpent:number;ammunitionSpent:number;chargesSpent:number;checks:number;successes:number;actionTypes:Record<string,{count:number;damage:number;checks:number;successes:number}>;heat:HeatPoint[]}
export function observeRun(run:RunRecord,frames:ReplayFrame[]):RunObservation {
  if(frames.length!==run.checkpoint.automation?.steps)throw Error('Analysis requires a complete replay journal.');
  const out:RunObservation={id:run.id,seed:run.initial.seed,status:run.status,message:run.message,winner:run.checkpoint.winner,rounds:run.checkpoint.round,actions:frames.length,damage:0,casualties:run.checkpoint.eliminated.length,score:Object.values(run.checkpoint.scores).reduce((a,b)=>a+b,0),apSpent:0,poolSpent:0,unitResourcesSpent:0,ammunitionSpent:0,chargesSpent:0,checks:0,successes:0,actionTypes:{},heat:[]};
  let state=replayState(run.initial);
  for(const frame of frames){const next=applyPatches(state,frame.patches);let damage=0;
    for(const unit of next.setup.units){const old=state.setup.units.find(u=>u.id===unit.id);if(!old)continue;
      damage+=Math.max(0,(old.stats[state.rules.healthStatId]??0)-(unit.stats[state.rules.healthStatId]??0));
      if(unit.position&&old.position&&JSON.stringify(unit.position)!==JSON.stringify(old.position))out.heat.push({kind:'movement',...unit.position,runId:run.id,step:frame.step+1});
      if(next.eliminated.includes(unit.id)&&!state.eliminated.includes(unit.id)&&old.position)out.heat.push({kind:'casualty',...old.position,runId:run.id,step:frame.step+1});
    }
    out.damage+=damage;for(const [id,ap] of Object.entries(state.actions))out.apSpent+=Math.max(0,ap-(next.actions[id]??0));
    for(const [id,pool] of Object.entries(state.milestone?.resources.pools??{}))out.poolSpent+=Math.max(0,pool.balance-(next.milestone?.resources.pools[id]?.balance??pool.balance));
    const resourceIds=new Set(Object.values(state.rules.resourceCosts??{}).flat().map(c=>c.statId));
    for(const resources of Object.values(state.milestone?.resources.unitResources??{}))for(const id of Object.keys(resources))resourceIds.add(id);
    for(const unit of state.setup.units){const updated=next.setup.units.find(u=>u.id===unit.id);if(updated)for(const id of resourceIds)out.unitResourcesSpent+=Math.max(0,(unit.stats[id]??0)-(updated.stats[id]??0));}
    for(const [id,ammo] of Object.entries(state.ammunition))out.ammunitionSpent+=Math.max(0,ammo-(next.ammunition[id]??ammo));
    for(const [id,item] of Object.entries(state.milestone?.equipment.instances??{})){const updated=next.milestone?.equipment.instances[id];if(updated){out.chargesSpent+=Math.max(0,(item.charges??0)-(updated.charges??0));out.ammunitionSpent+=Math.max(0,(item.magazine??0)+(item.reserve??0)-(updated.magazine??0)-(updated.reserve??0));}}
    const checks=frame.checks.length,successes=frame.checks.filter(c=>c.result.success).length;
    out.checks+=checks;out.successes+=successes;
    const key=frame.decision.action?.type??'none',entry=out.actionTypes[key]??={count:0,damage:0,checks:0,successes:0};entry.count++;entry.damage+=damage;entry.checks+=checks;entry.successes+=successes;
    for(const [id,objective] of Object.entries(next.phase2?.objectives??{}))if(objective.contested&&!state.phase2?.objectives[id]?.contested){const definition=next.phase2!.configuration.objectives.find(o=>o.id===id),marker=next.setup.board.markers.find(m=>m.id===definition?.markerId);if(marker)out.heat.push({kind:'contest',x:marker.x+marker.w/2,y:marker.y+marker.d/2,z:0,runId:run.id,step:frame.step+1});}
    state=next;
  }
  return out;
}
export function distribution(values:number[]){
  const n=values.length,mean=n?values.reduce((a,b)=>a+b,0)/n:null;
  const deviation=n>1?Math.sqrt(values.reduce((s,v)=>s+(v-mean!)**2,0)/(n-1)):null;
  return {n,mean,min:n?Math.min(...values):null,max:n?Math.max(...values):null,standardDeviation:deviation,mean95Approx:deviation===null?null:[mean!-1.96*deviation/Math.sqrt(n),mean!+1.96*deviation/Math.sqrt(n)],histogram:Object.fromEntries([...new Set(values)].sort((a,b)=>a-b).map(v=>[v,values.filter(x=>x===v).length]))};
}
export function winInterval(wins:number,n:number){
  if(!Number.isInteger(wins)||!Number.isInteger(n)||wins<0||wins>n)throw Error('Invalid sample counts.');if(!n)return null;
  const z=1.96,p=wins/n,d=1+z*z/n,c=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return [Math.max(0,c-h),Math.min(1,c+h)];
}
export function compareObservations(experiment:Experiment,baseline:RunObservation[],variant:RunObservation[]){
  const index=(values:RunObservation[])=>{const result=new Map<number,RunObservation>();for(const r of values){if(result.has(r.seed))throw Error('Duplicate seed in comparison.');result.set(r.seed,r);}return result;};
  const a=index(baseline),b=index(variant),pairs:Array<{seed:number;baseline:RunObservation;variant:RunObservation}>=[],excluded:Array<{seed:number;baseline:string;variant:string;baselineReason?:string;variantReason?:string}>=[];
  for(const seed of experiment.seeds){const x=a.get(seed),y=b.get(seed);if(x?.status==='finished'&&y?.status==='finished')pairs.push({seed,baseline:x,variant:y});else excluded.push({seed,baseline:x?.status??'missing',variant:y?.status??'missing',
    baselineReason:x?.status==='finished'?undefined:x?.message,variantReason:y?.status==='finished'?undefined:y?.message});}
  const metrics=['rounds','actions','damage','casualties','score','apSpent','poolSpent','unitResourcesSpent','ammunitionSpent','chargesSpent','checks','successes'] as const;
  const summary=Object.fromEntries(metrics.map(key=>[key,{baseline:distribution(pairs.map(p=>p.baseline[key])),variant:distribution(pairs.map(p=>p.variant[key])),pairedDifference:distribution(pairs.map(p=>p.variant[key]-p.baseline[key]))}]));
  const wins=(side:'baseline'|'variant')=>Object.fromEntries([...new Set(pairs.map(p=>p[side].winner??'draw'))].map(team=>{const count=pairs.filter(p=>(p[side].winner??'draw')===team).length;return [team,{count,n:pairs.length,interval95:winInterval(count,pairs.length)}];}));
  return {experiment,pairs,excluded,summary,wins:{baseline:wins('baseline'),variant:wins('variant')},notes:'Only matched, finished pairs included; draws count as outcomes. Wilson 95% win intervals; approximate normal mean intervals need adequate samples. Seeds share inputs, but changed decisions can consume different rolls. Health/AP/pool metrics are positive net changes per action; recovery within an action can offset spending. These descriptive results do not establish balance.'};
}
export function comparisonCsv(result:ReturnType<typeof compareObservations>){
  const cell=(value:unknown)=>{let s=String(value??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
  const rows:unknown[][]=[['experiment','seed','version','run','status','winner','rounds','actions','damage','casualties','score','apSpent','poolSpent','unitResourcesSpent','ammunitionSpent','chargesSpent','checks','successes']];
  for(const pair of result.pairs)for(const side of ['baseline','variant'] as const){const r=pair[side];rows.push([result.experiment.id,pair.seed,side,r.id,r.status,r.winner??'draw',r.rounds,r.actions,r.damage,r.casualties,r.score,r.apSpent,r.poolSpent,r.unitResourcesSpent,r.ammunitionSpent,r.chargesSpent,r.checks,r.successes]);}
  for(const p of result.excluded)for(const side of ['baseline','variant'] as const)rows.push([result.experiment.id,p.seed,side,'',p[side]]);
  return rows.map(row=>row.map(cell).join(',')).join('\r\n');
}
