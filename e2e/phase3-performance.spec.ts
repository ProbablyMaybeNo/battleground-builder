import {test,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';

test('large recorded replay and comparison stay within release budgets',async({page},info)=>{
 await page.goto('/');const measurements=await page.evaluate(async()=>{
  const {source}=await import('/src/testing/runFixtures.ts');const {recordFrame,openReplay}=await import('/src/simulation/runReplay.ts');const {defaultPlayerPolicy}=await import('/src/simulation/automationTypes.ts');const {observeRun,compareObservations,createExperiment}=await import('/src/simulation/runExperiments.ts');const {createSimulationBatch,advanceSimulationRun}=await import('/src/simulation/simulationRuns.ts');const {check}=await import('/src/testing/runFixtures.ts');
  const initial=source();let current=structuredClone(initial);const frames=[];const heap=()=> (performance as Performance&{memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize??null;const before=heap();
  for(let i=0;i<1000;i++){const next=structuredClone(current);next.events.push({seq:i+1,round:1,teamId:'cyan',action:'benchmark',summary:`Recorded action ${i}`,details:[]});next.scores.cyan=i+1;frames.push(await recordFrame(current,next,{step:i,teamId:'cyan',policy:defaultPlayerPolicy(),action:{type:'endTurn'},reason:'Synthetic replay workload',seed:42,checkIndex:0,rejected:[]},[]));current=next;}
  const start=performance.now(),session=await openReplay(initial,current,frames,1000),loadMs=performance.now()-start,times=[];
  for(const step of [999,500,123,765,1,1000,456,789,200,900,300,600,400,800,100,700,0,888,555,999]){const start=performance.now();if(session.seek(step).events.length!==initial.events.length+step)throw Error('Seek state differs');times.push(performance.now()-start);}
  let small=createSimulationBatch(initial,{name:'Small workload',seeds:[42],concurrency:1,delayMs:0,maxTimeMs:120000}).runs[0];const smallFrames=[];while(small.status!=='finished'){const next=await advanceSimulationRun(small,check);if(next.frame)smallFrames.push(next.frame);small=next.record;if(small.status!=='running'&&small.status!=='finished')throw Error(small.message);}
  const experiment=createExperiment(initial,'Analysis workload',Array.from({length:100},(_,i)=>i),{kind:'rule',field:'damage',value:9}).experiment;const analysisStart=performance.now();const observations=Array.from({length:100},(_,i)=>({...observeRun(small,smallFrames),id:`replica-${i}`,seed:i}));compareObservations(experiment,observations,observations);const analysisMs=performance.now()-analysisStart,after=heap();
  return {loadMs,seekP95Ms:times.sort((a,b)=>a-b)[Math.floor(times.length*.95)],analysisMs,heapGrowthBytes:before===null||after===null?null:after-before,frames:1000,kind:'Synthetic 1000 appended events; 100 synthetic replicas of a completed small run with full observation and paired analysis',capturedAt:new Date().toISOString()};
 });await writeFile(info.outputPath('replay-performance.json'),JSON.stringify(measurements,null,2));expect(measurements.loadMs).toBeLessThanOrEqual(5000);expect(measurements.seekP95Ms).toBeLessThanOrEqual(200);expect(measurements.analysisMs).toBeLessThanOrEqual(2000);if(measurements.heapGrowthBytes!==null)expect(measurements.heapGrowthBytes).toBeLessThanOrEqual(128*1024*1024);
});

for(const kind of ['summed-roll-over','success-pool','opposed-roll-under'] as const)test(`release ${kind} real automated commands match manual execution and replay`,async({page},info)=>{
 test.setTimeout(240000);await page.goto('/');const result=await page.evaluate(async kind=>{
  const {referenceBattle}=await import('/src/simulation/referenceBattles.ts');const {createAutomation,defaultPlayerPolicy}=await import('/src/simulation/automationTypes.ts');const {createSimulationBatch,advanceSimulationRun}=await import('/src/simulation/simulationRuns.ts');const {executeBattleAction}=await import('/src/simulation/battleRuntime.ts');const {resolveBattleCheck}=await import('/src/simulation/battleCheck.ts');const {openReplay,replayState}=await import('/src/simulation/runReplay.ts');
  const source=referenceBattle(kind);source.automation=createAutomation(source);for(const id of source.teamOrder)source.automation.teams[id]={...defaultPlayerPolicy(),checks:{morale:'hacking',rally:'hacking',retreatDistance:2}};
  let run=createSimulationBatch(source,{name:kind,seeds:[42],concurrency:1,delayMs:0,maxTimeMs:180000}).runs[0],manual=structuredClone(run.initial);const frames=[],start=performance.now();
  while(!['finished','failed','capped','stalled','unsupported'].includes(run.status)){
    const next=await advanceSimulationRun(run,resolveBattleCheck);if(next.frame){frames.push(next.frame);manual=await executeBattleAction(manual,next.decision!.action!,resolveBattleCheck);if(JSON.stringify(replayState(manual))!==JSON.stringify(replayState(next.record.checkpoint)))throw Error('Interactive/headless state differs');}run=next.record;
  }
  const replay=await openReplay(run.initial,run.checkpoint,frames,frames.length);if(JSON.stringify(replay.seek(frames.length))!==JSON.stringify(replayState(run.checkpoint)))throw Error('Final replay differs');
  return {kind,status:run.status,message:run.message,steps:frames.length,checks:run.checkpoint.checkIndex,elapsedMs:performance.now()-start,winner:run.checkpoint.winner};
 },kind);await writeFile(info.outputPath(`reference-${kind}.json`),JSON.stringify(result,null,2));expect(result.status,result.message).toBe('finished');
});
