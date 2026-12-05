import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {createAutomation,defaultPlayerPolicy} from '../src/simulation/automationTypes';
async function fixture(){const r=JSON.parse(await readFile('verification/phase2-first-battle.json','utf8')).runtime;r.automation=createAutomation(r);for(const id of r.teamOrder)r.automation.teams[id]={...defaultPlayerPolicy(),checks:{morale:'hacking',rally:'hacking',retreatDistance:2}};return r;}
for(const width of [1024,1440])test(`batch create, cancel, reload and resume with editor isolation at ${width}`,async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});await page.setViewportSize({width,height:900});await page.goto('/');await page.getByRole('tab',{name:'Battle',exact:true}).click();
 const initial=await fixture();await page.getByLabel('Import battle',{exact:true}).setInputFiles({name:'battle.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(initial))});await page.getByRole('button',{name:'Save',exact:true}).click();
 const saved=await page.evaluate(()=>localStorage.getItem('nexus.battle.runtime.v1'));
 await page.getByText('Simulation batches',{exact:true}).click();const panel=page.getByRole('region',{name:'Simulation batches',exact:true});await panel.getByText('Create a batch',{exact:true}).click();
 await panel.getByLabel('Batch name',{exact:true}).fill('Restart verification');await panel.getByLabel('Batch seeds',{exact:true}).fill('42, 44, 46');await panel.getByLabel('Batch workers',{exact:true}).fill('2');await panel.getByLabel('Batch delay',{exact:true}).fill('1000');await panel.getByRole('button',{name:'Save new batch',exact:true}).click();await expect(panel.getByRole('status')).toContainText('Batch saved');
 await panel.getByRole('button',{name:'Start / resume batch',exact:true}).click();await expect(panel).toContainText(/Seed 42 · running · [1-9]/);await panel.getByRole('button',{name:'Cancel batch',exact:true}).click();await expect(panel.getByRole('status')).toContainText('Stopped.',{timeout:25000});
 expect(await page.evaluate(()=>localStorage.getItem('nexus.battle.runtime.v1'))).toBe(saved);
 await page.reload();await page.getByRole('tab',{name:'Battle',exact:true}).click();await page.getByText('Simulation batches',{exact:true}).click();await panel.getByLabel('Saved batch',{exact:true}).selectOption({label:'Restart verification · 3 runs'});await panel.getByRole('button',{name:'Start / resume batch',exact:true}).click();
 // Navigate away while workers run; panel state is not their execution owner.
 await page.getByRole('tab',{name:'Board',exact:true}).click();await page.getByRole('button',{name:'Toggle Board panel'}).click();await expect(page.getByLabel('Board name',{exact:true})).toBeEditable();await page.getByLabel('Board name',{exact:true}).fill('Editor responsive during simulation');await page.getByRole('tab',{name:'Battle',exact:true}).click();await page.getByText('Simulation batches',{exact:true}).click();await panel.getByLabel('Saved batch',{exact:true}).selectOption({label:'Restart verification · 3 runs'});
 await expect(panel).toContainText('3 finished',{timeout:90000});await expect(panel.getByRole('status')).toContainText('Queue finished');expect(await page.evaluate(()=>localStorage.getItem('nexus.battle.runtime.v1'))).toBe(saved);
 const download=page.waitForEvent('download');await panel.getByRole('button',{name:'Export batch records',exact:true}).click();const file=await download;const raw=JSON.parse(await readFile((await file.path())!,'utf8'));expect(raw.runs).toHaveLength(3);for(const r of raw.runs){expect(r.value.status).toBe('finished');expect(Object.keys(raw.decisions).filter(k=>k.startsWith(r.value.id+':'))).toHaveLength(r.value.checkpoint.automation.steps);}
 await panel.scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath(`batch-${width}.png`)});expect(errors).toEqual([]);
});

test('durable transactions reject stale writers and corruption and preserve atomic journals',async({page})=>{
 await page.goto('/');const result=await page.evaluate(async source=>{
  const {createSimulationBatch,advanceSimulationRun}=await import('/src/simulation/simulationRuns.ts');const {saveNewBatch,checkpointRun,loadRun,loadDecisions}=await import('/src/simulation/runStorage.ts');const {resolveBattleCheck}=await import('/src/simulation/battleCheck.ts');
  const b=createSimulationBatch(source,{name:'Atomic',seeds:[42],concurrency:1,delayMs:0,maxTimeMs:120000});await saveNewBatch(b.manifest,b.runs);const next=await advanceSimulationRun(b.runs[0],resolveBattleCheck);
  const writers=await Promise.allSettled([checkpointRun(next.record,0,next.decision,next.frame),checkpointRun(next.record,0,next.decision,next.frame)]);
  const saved=await loadRun(b.runs[0].id),journal=await loadDecisions(saved.id);
  const second=await advanceSimulationRun(saved,resolveBattleCheck);let aborted=false;
  try{await checkpointRun(second.record,saved.revision,next.decision);}catch{aborted=true;}
  const retained=await loadRun(saved.id);
  await new Promise<void>((resolve,reject)=>{const req=indexedDB.open('nexus.simulation-runs.v1');req.onsuccess=()=>{const db=req.result,tx=db.transaction('runs','readwrite'),store=tx.objectStore('runs'),get=store.get(saved.id);get.onsuccess=()=>{const envelope=get.result;envelope.value.checkpoint.seed++;store.put(envelope,saved.id);};tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>reject(Error('test setup'));};});
  let corrupt=false;try{await loadRun(saved.id);}catch{corrupt=true;}
  return {success:writers.filter(w=>w.status==='fulfilled').length,revision:saved.revision,steps:journal.length,aborted,retained:retained.revision,corrupt};
 },await fixture());expect(result).toEqual({success:1,revision:1,steps:1,aborted:true,retained:1,corrupt:true});
});

test('seeded worker batches agree across concurrency and with interactive engine commands',async({page})=>{
 await page.goto('/');const result=await page.evaluate(async source=>{
  const {createSimulationBatch,summarizeRuns}=await import('/src/simulation/simulationRuns.ts');const {saveNewBatch,loadRun,loadDecisions}=await import('/src/simulation/runStorage.ts');const {useRunScheduler}=await import('/src/simulation/runScheduler.ts');const {executeBattleAction}=await import('/src/simulation/battleRuntime.ts');const {resolveBattleCheck}=await import('/src/simulation/battleCheck.ts');
  const batches=[1,3].map(concurrency=>createSimulationBatch(source,{name:'Repeat',seeds:[42,44,46],concurrency,delayMs:0,maxTimeMs:120000}));
  const outcomes=[];for(const b of batches){await saveNewBatch(b.manifest,b.runs);await useRunScheduler.getState().start(b.manifest);outcomes.push(await Promise.all(b.manifest.runIds.map(loadRun)));}
  const first=outcomes[0][0],journal=await loadDecisions(first.id);let manual=first.initial;
  for(const entry of journal)manual=await executeBattleAction(manual,entry.action,resolveBattleCheck);
  const {automation:_,...actual}=first.checkpoint,{automation:__,...expected}=manual;
  function differences(a:any,b:any,path=''):string[]{if(JSON.stringify(a)===JSON.stringify(b))return [];if(a&&b&&typeof a==='object'&&typeof b==='object')return [...new Set([...Object.keys(a),...Object.keys(b)])].flatMap(k=>differences(a[k],b[k],path+'.'+k));return [path+': '+JSON.stringify(a)+' != '+JSON.stringify(b)];}
  return {differences:differences(outcomes[0].map(r=>r.checkpoint),outcomes[1].map(r=>r.checkpoint)),statesEqual:JSON.stringify(outcomes[0].map(r=>r.checkpoint))===JSON.stringify(outcomes[1].map(r=>r.checkpoint)),summaryEqual:JSON.stringify(summarizeRuns(outcomes[0]))===JSON.stringify(summarizeRuns(outcomes[1])),manualEqual:JSON.stringify(actual)===JSON.stringify(expected),statuses:outcomes.flat().map(r=>r.status)};
 },await fixture());expect(result).toEqual({differences:[],statesEqual:true,summaryEqual:true,manualEqual:true,statuses:Array(6).fill('finished')});
});

test('abrupt page restart resumes the last action once and keeps its full journal',async({page})=>{
 await page.goto('/');const id=await page.evaluate(async source=>{
  const {createSimulationBatch}=await import('/src/simulation/simulationRuns.ts');const {saveNewBatch}=await import('/src/simulation/runStorage.ts');const {useRunScheduler}=await import('/src/simulation/runScheduler.ts');
  const b=createSimulationBatch(source,{name:'Crash recovery',seeds:[42],concurrency:1,delayMs:5000,maxTimeMs:120000});await saveNewBatch(b.manifest,b.runs);void useRunScheduler.getState().start(b.manifest);return b.manifest.id;
 },await fixture());
 await expect.poll(()=>page.evaluate(async id=>{const {loadRun}=await import('/src/simulation/runStorage.ts');return (await loadRun(id+':0')).revision;},id)).toBe(1);
 await page.reload();const result=await page.evaluate(async id=>{
  const {listBatches,loadRun,loadDecisions}=await import('/src/simulation/runStorage.ts');const {useRunScheduler}=await import('/src/simulation/runScheduler.ts');
  const before=await loadRun(id+':0'),batch=(await listBatches()).find(b=>b.id===id);await useRunScheduler.getState().start(batch);const after=await loadRun(id+':0'),journal=await loadDecisions(after.id);
  return {before:before.revision,status:after.status,steps:after.checkpoint.automation.steps,journal:journal.map(d=>d.step),checks:after.checkpoint.checkIndex};
 },id);expect(result).toEqual({before:1,status:'finished',steps:2,journal:[0,1],checks:1});
});

test('mixed failed, capped and complete runs retain outcomes and retry only unfinished work',async({page,context})=>{
 await context.route('**/api/simulation/check',async route=>{const request=route.request().postDataJSON();if(request.seed===42)await route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Python unavailable for this run'})});else await route.continue();});await page.goto('/');
 const first=await page.evaluate(async source=>{
  const {createSimulationBatch}=await import('/src/simulation/simulationRuns.ts');const {saveNewBatch,loadRun}=await import('/src/simulation/runStorage.ts');const {useRunScheduler}=await import('/src/simulation/runScheduler.ts');
  const b=createSimulationBatch(source,{name:'Mixed outcomes',seeds:[42,44,46],concurrency:3,delayMs:0,maxTimeMs:120000});b.runs[1].initial.automation.maxSteps=1;b.runs[1].checkpoint.automation.maxSteps=1;await saveNewBatch(b.manifest,b.runs);await useRunScheduler.getState().start(b.manifest);
  const runs=await Promise.all(b.manifest.runIds.map(loadRun));return {id:b.manifest.id,statuses:runs.map(r=>r.status),revisions:runs.map(r=>r.revision),failedIndex:runs[0].checkpoint.checkIndex,message:runs[0].message};
 },await fixture());expect(first.statuses).toEqual(['failed','capped','finished']);expect(first.failedIndex).toBe(0);expect(first.message).toContain('unavailable');await context.unroute('**/api/simulation/check');
 const next=await page.evaluate(async id=>{const {listBatches,loadRun}=await import('/src/simulation/runStorage.ts');const {useRunScheduler}=await import('/src/simulation/runScheduler.ts');const b=(await listBatches()).find(b=>b.id===id);await useRunScheduler.getState().start(b);const runs=await Promise.all(b.runIds.map(loadRun));return {statuses:runs.map(r=>r.status),revisions:runs.map(r=>r.revision),checks:runs[0].checkpoint.checkIndex};},first.id);
 expect(next.statuses).toEqual(['finished','capped','finished']);expect(next.revisions.slice(1)).toEqual(first.revisions.slice(1));expect(next.checks).toBe(1);
});
