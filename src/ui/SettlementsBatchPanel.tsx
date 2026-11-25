import { useEffect, useRef, useState } from 'react';
import { HOLD_THE_BLOCK, SETTLEMENTS_DRILLS } from '../simulation/settlementsFixtures';
import { BATCH_FIXTURES, SETTLEMENTS_POLICY, type SettlementsBatchResult } from '../simulation/settlementsBatch';
import { settlementsCoverage } from '../simulation/settlementsCoverage';
import type { RulesPack } from '../simulation/rulesPacks';
import type { SettlementsBattle, SettlementsVariant } from '../simulation/settlementsBattle';
import { useSettlementsBattle } from '../state/settlementsBattle';
import { Action, NumberField } from './Controls';
import FormError from './FormError';

export default function SettlementsBatchPanel({ pack }: {pack: RulesPack}) {
  const worker = useRef<Worker>(null);
  const [fixture,setFixture] = useState('melee-contact');
  const [seed,setSeed] = useState(42), [size,setSize] = useState(2);
  const [compare,setCompare] = useState(false);
  const [rows,setRows] = useState<SettlementsBatchResult[]>([]);
  const [samples,setSamples] = useState<SettlementsBattle[]>([]);
  const [running,setRunning] = useState(false), [error,setError] = useState(''), [total,setTotal] = useState(0);
  const [manifest,setManifest] = useState<{fixture:string;seeds:number[];compareOffhand:boolean}>();
  const complete = rows.filter(row => row.status === 'finished');
  const failed = rows.filter(row => row.status === 'failed');
  const variantName = (variant:SettlementsVariant) => variant==='baseline'?'Baseline':'Full off-hand ATK';
  useEffect(() => () => worker.current?.terminate(), []);
  function cancel() { worker.current?.terminate(); worker.current = null; setRunning(false); }
  function run() {
    if (running) return;
    if (seed + size - 1 > 0xffffffff) { setError('The seed bank exceeds the maximum seed.'); return; }
    const seeds = Array.from({length:size},(_,index) => seed + index);
    const compareOffhand=fixture==='dual-swords'&&compare;
    setManifest({fixture,seeds,compareOffhand});setTotal(size*(compareOffhand?8:4));setRows([]);setSamples([]);setError('');setRunning(true);
    worker.current = new Worker(new URL('../simulation/settlementsBatchWorker.ts',import.meta.url),{type:'module'});
    worker.current.onmessage = ({data}) => {
      if (data.type === 'case') {setRows(rows => [...rows,data.result]);if (data.sample)setSamples(samples=>[...samples,data.sample]);}
      else {if (data.type === 'error')setError(data.message);cancel();}
    };
    worker.current.onerror = event => {setError(event.message || 'The batch worker failed.');cancel();};
    worker.current.postMessage({pack,fixture,seeds,compareOffhand});
  }
  function download(value:unknown,name:string) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(value)],{type:'application/json'}));
    const link = document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function exportResults() {
    const value={schema:'nexus.settlements_batch',version:2,packRevision:pack.revision,sourceHash:pack.sourceHash,policy:SETTLEMENTS_POLICY,
      qualification:'diagnostic',...manifest,total,results:rows,sample:samples[0],samples};
    download(value,'settlements-experiment.json');
  }
  return <details><summary>Repeatable experiments</summary>
    <p className="hint">Diagnostic policy using the guided rules. Each seed crosses both board sides and both first activators. Failed and interrupted runs stay visible.</p>
    <label className="field"><span>Batch fixture</span><select disabled={running} value={fixture} onChange={e=>setFixture(e.target.value)}>{BATCH_FIXTURES.map(id=><option key={id} value={id}>{id===HOLD_THE_BLOCK?'Hold the Block':SETTLEMENTS_DRILLS.find(drill=>drill.id===id)?.name}</option>)}</select></label>
    {fixture==='dual-swords'&&<label className="property-line"><span>Compare full off-hand ATK</span><input type="checkbox" disabled={running} checked={compare} onChange={event=>setCompare(event.target.checked)}/></label>}
    <div className="field-grid"><NumberField label="Starting seed" value={seed} onChange={setSeed} max={4294967295}/><NumberField label="Seed count" value={size} onChange={setSize} min={1} max={16}/></div>
    <div className="button-pair"><Action disabled={running} onClick={run}>Run diagnostic batch</Action><Action disabled={!running} onClick={cancel}>Cancel batch</Action></div>
    {total > 0 && <p role="status">{rows.length}/{total} recorded · {complete.length} finished · {failed.length} failed</p>}
    {[...new Set(complete.map(row=>row.variant))].map(variant=>{
      const group=complete.filter(row=>row.variant===variant);
      return <div key={variant}><b>{variantName(variant)}</b>{[...new Set(group.map(row=>row.winner))].map(winner=><p key={winner??'draw'} className="hint">{winner??'Draw'} · {group.filter(row=>row.winner===winner).length} of {group.length} finished</p>)}
        <p className="hint">{group.reduce((total,row)=>total+row.attacks,0)} attacks · {group.reduce((total,row)=>total+row.reactions.fired,0)} of {group.reduce((total,row)=>total+row.reactions.opportunities,0)} reaction choices fired</p>
      </div>;
    })}
    {failed.length > 0 && <details><summary>Failed cases</summary>{failed.map(row=><p key={`${row.seed}/${row.swapped}/${row.first}/${row.variant}`}>{row.seed} · {row.first} · {variantName(row.variant)} · {row.error}</p>)}</details>}
    <div className="button-pair"><Action disabled={running||!rows.length} onClick={exportResults}>Export results and sample</Action>
      <Action disabled={running} onClick={()=>download(settlementsCoverage(pack,rows),'settlements-rule-coverage.json')}>Export rule coverage</Action>
      {samples.map(sample=><Action key={sample.variant} disabled={running} onClick={()=>useSettlementsBattle.getState().restore(JSON.stringify(sample))}>{samples.length>1?`Open ${variantName(sample.variant)} journal`:'Open sample journal'}</Action>)}
    </div>
    <FormError message={error}/>
  </details>;
}
