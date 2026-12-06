import ExperimentPanel from './ExperimentPanel';
import ReplayDialog from './ReplayDialog';
import {useEffect,useState} from 'react';
import {Action} from './Controls';
import {useCombat} from '../state/combat';
import {useRunScheduler} from '../simulation/runScheduler';
import {createSimulationBatch,summarizeRuns,type BatchManifest,type RunRecord} from '../simulation/simulationRuns';
import {listBatches,loadRecordedRun,importSimulationArchive,saveNewBatch,exportBatch} from '../simulation/runStorage';
import AccountSaveAction from '../account/AccountSaveAction';
import type {SavedItem} from '../account/cloudSaves';
/** `page` is the Load page's tab: opened already, and without the experiments that have their own tab. */
export default function SimulationRunsPanel({page=false}:{page?:boolean}){
  const [replay,setReplay]=useState<string>();
  const runtime=useCombat(s=>s.runtime),busy=useCombat(s=>s.busy);
  const runner=useRunScheduler();
  const [batches,setBatches]=useState<BatchManifest[]>([]),[selected,setSelected]=useState(''),[runs,setRuns]=useState<RunRecord[]>([]);
  const [name,setName]=useState('Simulation batch'),[seeds,setSeeds]=useState('1, 2, 3'),[concurrency,setConcurrency]=useState(1),[delay,setDelay]=useState(0),[seconds,setSeconds]=useState(120),[message,setMessage]=useState('');
  useEffect(()=>{let live=true;void listBatches().then(values=>{if(live)setBatches(values.reverse());}).catch(e=>{if(live)setMessage(e.message);});return()=>{live=false;};},[runner.revision]);
  useEffect(()=>{const restore=(event:Event)=>{const item=(event as CustomEvent<SavedItem>).detail;if(item?.itemType!=='simulation_batch'||Array.isArray(item.payload))return;void importSimulationArchive(JSON.stringify(item.payload)).then(async()=>{setBatches((await listBatches()).reverse());setMessage(`Loaded ${item.name} into this session.`);}).catch(error=>setMessage((error as Error).message));};window.addEventListener('bgb:restore-account-item',restore);return()=>window.removeEventListener('bgb:restore-account-item',restore);},[]);
  useEffect(()=>{let live=true;const batch=batches.find(b=>b.id===selected);if(!batch){setRuns([]);return;}void Promise.allSettled(batch.runIds.map(loadRecordedRun)).then(results=>{if(!live)return;setRuns(results.flatMap(r=>r.status==='fulfilled'?[r.value]:[]));const errors=results.filter(r=>r.status==='rejected');if(errors.length)setMessage(`${errors.length} records could not be opened. Export the batch to preserve them.`);});return()=>{live=false;};},[batches,selected]);
  const batch=batches.find(b=>b.id===selected),summary=summarizeRuns(runs);
  const create=async()=>{try{if(!runtime)throw Error('Start a battle and configure both teams first.');if(!seeds.trim()||seeds.split(',').some(s=>!s.trim()))throw Error('Enter comma-separated integer seeds.');const result=createSimulationBatch(runtime,{name,seeds:seeds.split(',').map(Number),concurrency,delayMs:delay,maxTimeMs:seconds*1000});await saveNewBatch(result.manifest,result.runs);setBatches(await listBatches());setSelected(result.manifest.id);setMessage('Batch saved. Start it when ready.');}catch(e){setMessage((e as Error).message);}};
  const download=async()=>{if(!batch)return;try{const raw=await exportBatch(batch.id);const url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=`simulation-${batch.id}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){setMessage((e as Error).message);}};
  return <><details className="simulation-runs" open={page||undefined}><summary>Simulation batches</summary><section aria-label="Simulation batches" className="milestone-play">
    <p className="hint">Each seed starts a fresh copy of this battle’s frozen scenario and team policies. Runs save after every action and continue while you edit the board. Closing the app stops work; reopen and resume explicitly.</p>
    <details><summary>Create a batch</summary><fieldset disabled={!!runner.activeId} className="automation-fields">
      <label className="field">Name<input aria-label="Batch name" maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label>
      <label className="field">Seeds (1–100 runs)<input aria-label="Batch seeds" value={seeds} onChange={e=>setSeeds(e.target.value)}/></label>
      <label className="field">Workers<input aria-label="Batch workers" type="number" min={1} max={4} value={concurrency} onChange={e=>setConcurrency(Number(e.target.value))}/></label>
      <label className="field">Delay per action (ms)<input aria-label="Batch delay" type="number" min={0} max={5000} value={delay} onChange={e=>setDelay(Number(e.target.value))}/></label>
      <label className="field">Time limit per run (seconds)<input aria-label="Batch time limit" type="number" min={1} max={3600} value={seconds} onChange={e=>setSeconds(Number(e.target.value))}/></label>
      <Action disabled={!runtime||busy} onClick={()=>void create()}>Save new batch</Action>
    </fieldset></details>
    <label className="field">Import saved batch or experiment<input aria-label="Import simulation archive" type="file" accept=".json" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file&&file.size>50_000_000){setMessage('Archive exceeds 50 MB.');return;}if(file)void file.text().then(importSimulationArchive).then(async()=>{setBatches(await listBatches());setMessage('Archive imported. Choose the saved batch or reopen experiments.');}).catch(e=>setMessage(e.message));}}/></label>
    <label className="field">Saved batch<select aria-label="Saved batch" value={selected} onChange={e=>{setSelected(e.target.value);setMessage('');}}><option value="">Choose a batch</option>{batches.map(b=><option key={b.id} value={b.id}>{b.name} · {b.seeds.length} runs</option>)}</select></label>
    {batch&&<><p>{batch.seeds.length} runs · {batch.concurrency} workers · {Object.entries(summary.totals).filter(([,n])=>n).map(([s,n])=>`${n} ${s}`).join(', ')}</p>
      <div className="automation-fields"><Action disabled={!!runner.activeId} onClick={()=>void runner.start(batch)}>Start / resume batch</Action><Action disabled={runner.activeId!==batch.id} onClick={runner.cancel}>Cancel batch</Action><AccountSaveAction itemType="simulation_batch" name={batch.name} getPayload={async()=>JSON.parse(await exportBatch(batch.id)) as Record<string,unknown>}/><Action onClick={()=>void download()}>Export batch records</Action></div>
      <p className="hint">Only finished battles count as wins: {Object.entries(summary.wins).map(([id,n])=>`${id}: ${n}`).join(', ')||'none yet'}. Failed runs can be retried; capped, stalled and unsupported runs retain their diagnostics.</p>
      <ol>{runs.map(r=><li key={r.id} className="automation-decision"><details><summary>Seed {r.initial.seed} · {r.status} · {r.checkpoint.automation?.steps} actions</summary><p>{r.message}</p><Action onClick={()=>setReplay(r.id)}>Replay recorded battle</Action><p>Round {r.checkpoint.round} · Checks {r.checkpoint.checkIndex}</p><Action disabled={busy||!!runner.activeId} onClick={()=>useCombat.getState().importBattle(JSON.stringify(r.checkpoint))}>Open run on board</Action></details></li>)}</ol>
    </>}
    <p role="status">{message} {runner.message}</p>
  </section>{replay&&<ReplayDialog runId={replay} onClose={()=>setReplay(undefined)}/>}</details>{!page&&<ExperimentPanel/>}</>;
}
