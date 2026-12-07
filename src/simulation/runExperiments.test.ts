import {it,expect} from 'vitest';
import {source,check} from '../testing/runFixtures';
import {createExperiment,observeRun,compareObservations,distribution,winInterval,comparisonCsv,type RunObservation} from './runExperiments';
import {advanceSimulationRun} from './simulationRuns';
import type {ReplayFrame} from './runReplay';

it('freezes paired seeds and changes only the declared rule without altering live inputs',()=>{
  const live=source(),before=structuredClone(live),bundle=createExperiment(live,'Damage study',[42,43],{kind:'rule',field:'damage',value:live.rules.damage+1});
  expect(live).toEqual(before);expect(bundle.batches[0].manifest.seeds).toEqual(bundle.batches[1].manifest.seeds);
  const a=bundle.batches[0].runs[0].initial,b=bundle.batches[1].runs[0].initial;
  expect(a.setup).toEqual(b.setup);expect(a.automation).toEqual(b.automation);expect({...b.rules,damage:a.rules.damage}).toEqual(a.rules);
  expect(()=>createExperiment(live,'Same',[42],{kind:'rule',field:'damage',value:live.rules.damage})).toThrow(/change/);
  expect(()=>createExperiment(live,'Bad',[42],{kind:'rule',field:'actionsPerUnit',value:-1})).toThrow();
});
it('handles zero, single, identical and extreme samples without invented confidence',()=>{
  expect(distribution([]).mean).toBeNull();expect(distribution([7]).mean95Approx).toBeNull();expect(distribution([7,7]).standardDeviation).toBe(0);
  expect(winInterval(0,0)).toBeNull();expect(winInterval(0,10)![1]).toBeGreaterThan(0);expect(winInterval(10,10)![0]).toBeLessThan(1);expect(()=>winInterval(11,10)).toThrow();
});
it('excludes both sides of incomplete pairs, includes draws, and exports reconciled counts',async()=>{
  const bundle=createExperiment(source(),'Comparison',[42,43,44],{kind:'rule',field:'damage',value:9});let r=bundle.batches[0].runs[0];const frames:ReplayFrame[]=[];
  for(let i=0;i<30&&r.status!=='finished';i++){const next=await advanceSimulationRun(r,check);if(next.frame)frames.push(next.frame);r=next.record;}
  const observed=observeRun(r,frames);expect(observed.actions).toBe(frames.length);expect(observed.checks).toBe(frames.reduce((n,f)=>n+f.checks.length,0));
  const make=(seed:number,status:string,winner:string|null):RunObservation=>({...observed,seed,status,winner});
  const result=compareObservations(bundle.experiment,[make(42,'finished',null),make(43,'finished','cyan'),make(44,'finished','cyan')],[make(42,'finished',null),{...make(43,'failed',null),message:'Run stalled waiting for a legal move.'},make(44,'capped',null)]);
  expect(result.pairs).toHaveLength(1);expect(result.excluded).toHaveLength(2);expect(result.excluded[0].variantReason).toBe('Run stalled waiting for a legal move.');expect(result.wins.baseline.draw.count).toBe(1);expect(result.summary.actions.pairedDifference.mean).toBe(0);
  expect(comparisonCsv(result).split('\r\n')).toHaveLength(7);
  expect(()=>compareObservations(bundle.experiment,[observed,observed],[])).toThrow(/Duplicate/);
});

it('freezes deployed profile variations and rejects missing or out-of-range stats',()=>{
 const live=source(),profile=live.setup.content.profiles[0],stat=live.setup.content.stats.find(s=>s.id!==live.rules.healthStatId&&profile.stats[s.id]<s.max)!;
 const before=profile.stats[stat.id],bundle=createExperiment(live,'Stat study',[42],{kind:'unit',profileId:profile.id,statId:stat.id,value:before+1});
 const variant=bundle.batches[1].runs[0].initial;expect(variant.setup.content.profiles[0].stats[stat.id]).toBe(before+1);expect(variant.setup.units.filter(u=>u.profileId===profile.id).every(u=>u.profileSnapshot.stats[stat.id]===before+1)).toBe(true);expect(live.setup.content.profiles[0].stats[stat.id]).toBe(before);
 expect(()=>createExperiment(live,'Invalid',[42],{kind:'unit',profileId:profile.id,statId:stat.id,value:stat.max+1})).toThrow(/limits/);
 expect(()=>createExperiment(live,'Missing',[42],{kind:'weapon',equipmentId:'missing',field:'damage',value:3})).toThrow(/weapon/);
});


it('varies only the selected deployed weapon while preserving the live loadout',()=>{
 const live=source();live.setup.content.equipment=[{id:'prototype-rifle',name:'Prototype rifle',kind:'weapon',slot:'',slotCost:0,cost:0,requiredTags:[],statModifiers:{},notes:'',weapon:{check:null,rangeBands:[{name:'Near',min:0,max:12,modifier:0}],damage:1,penetration:0,ammunition:null,targetShape:'single',areaSize:0}}];
 for(const profile of live.setup.content.profiles)profile.loadout=[{equipmentId:'prototype-rifle',quantity:1}];
 for(const unit of live.setup.units)unit.profileSnapshot=structuredClone(live.setup.content.profiles.find(p=>p.id===unit.profileId)!);
 const original=structuredClone(live),bundle=createExperiment(live,'Weapon damage',[42,43],{kind:'weapon',equipmentId:'prototype-rifle',field:'damage',value:2});
 const a=bundle.batches[0].runs[0].initial,b=bundle.batches[1].runs[0].initial;
 expect(b.setup.content.equipment![0].weapon!.damage).toBe(2);
 b.setup.content.equipment![0].weapon!.damage=1;expect(b.setup).toEqual(a.setup);expect(b.rules).toEqual(a.rules);expect(live).toEqual(original);
});
