import {battleInput,openLoad} from './panels';
import {test,expect} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
import {createAutomation,defaultPlayerPolicy} from '../src/simulation/automationTypes';
async function fixture(){const r=JSON.parse(await readFile('verification/phase2-first-battle.json','utf8')).runtime;r.automation=createAutomation(r);for(const id of r.teamOrder)r.automation.teams[id]={...defaultPlayerPolicy(),checks:{morale:'hacking',rally:'hacking',retreatDistance:2}};return r;}
for(const width of [1024,1440])test(`recorded replay and controlled experiment user journey at ${width}`,async({page},info)=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.setViewportSize({width,height:900});await page.goto('/');await page.getByRole('tab',{name:'Battle',exact:true}).click();
  await (await battleInput(page,'Import battle')).setInputFiles({name:'battle.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(await fixture()))});await page.getByRole('button',{name:'Save',exact:true}).click();
  const saved=await page.evaluate(()=>localStorage.getItem('nexus.battle.runtime.v1'));
  await page.getByText('Battle menu',{exact:true}).click();await page.getByRole('button',{name:'Load or simulate',exact:true}).click();await page.getByRole('tab',{name:'Experiments',exact:true}).click();await page.getByText('Create an experiment',{exact:true}).click();
  await page.getByLabel('Experiment name',{exact:true}).fill('Matched damage study');await page.getByLabel('Experiment seeds',{exact:true}).fill('42, 44, 46');await page.getByLabel('Variant value',{exact:true}).fill('9');
  await page.getByRole('button',{name:'Save controlled experiment',exact:true}).click();await expect(page.getByRole('button',{name:'Run baseline',exact:true})).toBeEnabled();
  const workerStart=Date.now();
  await page.getByRole('button',{name:'Run baseline',exact:true}).click();await expect(page.getByRole('button',{name:'Run variant',exact:true})).toBeEnabled({timeout:90000});
  await page.getByRole('button',{name:'Run variant',exact:true}).click();await expect(page.getByRole('button',{name:'Compare saved results',exact:true})).toBeEnabled({timeout:90000});
  const workerEnd=Date.now();
  await page.getByRole('button',{name:'Compare saved results',exact:true}).click();const result=page.getByRole('dialog',{name:'Experiment results',exact:true});await expect(result).toContainText('3 completed pairs · 0 excluded pairs');
  await result.getByText('Underlying results and action effectiveness',{exact:true}).click();await result.getByText('Seed 42',{exact:true}).click();await result.getByRole('button',{name:'Replay baseline, seed 42',exact:true}).click();
  const replay=page.getByRole('dialog',{name:'Battle replay',exact:true});await expect(replay.getByLabel('Replay action',{exact:true})).toBeVisible();await replay.getByRole('button',{name:'Next action',exact:true}).click();await expect(replay).toContainText('Action 1 / 2');await replay.getByRole('button',{name:'Play replay',exact:true}).click();await expect(replay).toContainText('Action 2 / 2');await expect(replay).toContainText('finished');
  await replay.getByRole('button',{name:'Previous action',exact:true}).click();await expect(replay).toContainText('Action 1 / 2');await replay.getByLabel('Replay action',{exact:true}).fill('0');await expect(replay).toContainText('Action 0 / 2');
  await page.keyboard.press('Control+a');await page.keyboard.press('Delete');expect(await page.evaluate(()=>localStorage.getItem('nexus.battle.runtime.v1'))).toBe(saved);
  await page.screenshot({path:info.outputPath(`replay-${width}.png`)});await replay.getByRole('button',{name:'Close Battle replay',exact:true}).click();
  await result.getByLabel('Heatmap activity',{exact:true}).selectOption('casualty');await expect(result.getByRole('img',{name:'casualty heatmap'})).toBeVisible();
  const csvEvent=page.waitForEvent('download');await result.getByRole('button',{name:'Export analysis CSV',exact:true}).click();const csv=await csvEvent;expect((await readFile((await csv.path())!,'utf8')).split('\r\n')).toHaveLength(7);
  await page.screenshot({path:info.outputPath(`comparison-${width}.png`)});await result.getByRole('button',{name:'Close Experiment results',exact:true}).click();
  const archiveEvent=page.waitForEvent('download');await page.getByRole('button',{name:'Export reproducible experiment',exact:true}).click();const archive=await archiveEvent;const raw=JSON.parse(await readFile((await archive.path())!,'utf8'));expect(raw.archives).toHaveLength(2);expect(raw.archives[0].frames[0].frames).toHaveLength(2);const actions=raw.archives.flatMap((a:any)=>a.runs).reduce((n:number,r:any)=>n+r.value.checkpoint.automation.steps,0),elapsedSeconds=(workerEnd-workerStart)/1000;await writeFile(info.outputPath('worker-throughput.json'),JSON.stringify({runs:6,workers:2,actions,elapsedSeconds,actionsPerSecond:actions/elapsedSeconds},null,2));expect(elapsedSeconds).toBeLessThanOrEqual(120);expect(actions/elapsedSeconds).toBeGreaterThanOrEqual(.5);
  await page.reload();await openLoad(page,'experiments');await page.getByLabel('Saved experiment',{exact:true}).selectOption({label:'Matched damage study'});await page.getByRole('button',{name:'Compare saved results',exact:true}).click();await expect(result).toContainText('3 completed pairs · 0 excluded pairs');expect(errors).toEqual([]);
});
test('archive round trip preserves replay, refuses duplicates and corruption atomically',async({page})=>{
 await page.goto('/');const result=await page.evaluate(async source=>{
  const {createExperiment}=await import('/src/simulation/runExperiments.ts');const {advanceSimulationRun}=await import('/src/simulation/simulationRuns.ts');const storage=await import('/src/simulation/runStorage.ts');const {resolveBattleCheck}=await import('/src/simulation/battleCheck.ts');
  const bundle=createExperiment(source,'Portable',[42],{kind:'rule',field:'damage',value:9});await storage.saveExperiment(bundle);
  for(const batch of bundle.batches){let r=batch.runs[0];while(r.status!=='finished'){const next=await advanceSimulationRun(r,resolveBattleCheck);await storage.checkpointRun(next.record,r.revision,next.decision,next.frame);r=next.record;if(r.status!=='running'&&r.status!=='finished')throw Error(r.message);}}
  const raw=await storage.exportExperiment(bundle.experiment.id);let duplicate=false;try{await storage.importSimulationArchive(raw);}catch{duplicate=true;}
  await new Promise<void>((resolve,reject)=>{const req=indexedDB.deleteDatabase('nexus.simulation-runs.v1');req.onsuccess=()=>resolve();req.onerror=()=>reject(req.error);});await storage.importSimulationArchive(raw);
  const replay=await storage.loadReplay(bundle.batches[0].runs[0].id),restored=await storage.loadRun(bundle.batches[0].runs[0].id);
  const corrupt=JSON.parse(raw);corrupt.archives[0].frames[0].frames[0].after='broken';let rejected=false;try{await storage.importSimulationArchive(JSON.stringify(corrupt));}catch{rejected=true;}
  return {duplicate,rejected,steps:replay.steps,final:replay.seek(replay.steps).scores,expected:restored.checkpoint.scores,batches:(await storage.listBatches()).length};
 },await fixture());expect(result).toEqual({duplicate:true,rejected:true,steps:2,final:result.expected,expected:result.expected,batches:2});
});
