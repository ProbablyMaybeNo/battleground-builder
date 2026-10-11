import FormError from './FormError';
import {useBattle} from '../state/battle';
import {readContent} from '../simulation/contentStorage';
import {profileStatBonuses,type ContentDocument} from '../simulation/content';
import {resolveStatBindings,type CheckContext,type StatSource} from '../simulation/statBindings';
import StatBindingsEditor from './StatBindingsEditor';
import {useEffect,useState,useMemo,useRef} from 'react';
import {Dices,Save,Download,RotateCcw} from 'lucide-react';
import {useEditor} from '../state/editor';
import {Action,NumberField,TextField,Toggle} from './Controls';
import {defaultMechanic,mechanicSpec,simulationRequest,type Mechanic,type CheckRun,type Comparison,type DistributionResult} from '../simulation/mechanics';
import {validateAdvanced} from '../simulation/advancedValidation';
import type {SandboxState} from '../simulation/advancedTypes';
import {simulationInput} from '../simulation/boardAdapter';
import {saveRecord,readRecords,downloadRun,type SavedRun} from '../simulation/storage';
import AdvancedMechanicsEditor from './AdvancedMechanicsEditor';
import AuthoringDialog from './AuthoringDialog';
import AccountSaveAction from '../account/AccountSaveAction';
import type {SavedItem} from '../account/cloudSaves';

export default function MechanicsPanel(){
 const board=useEditor(s=>s.board);
 const battle=useBattle(s=>s.active?s.setup:null);
 const [content,setContent]=useState<ContentDocument|null>(null),[actorChoice,setActorChoice]=useState(''),[targetChoice,setTargetChoice]=useState('');
 useEffect(()=>{let active=true;readContent().then(c=>{if(active)setContent(c);}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[]);
 const checkContent=battle?.content??content;
 const sources=useMemo(()=>{
  if(!checkContent)return [];
  const statNames=Object.fromEntries(checkContent.stats.map(s=>[s.id,s.name]));
  const templates:StatSource[]=checkContent.profiles.map(p=>({id:'profile:'+p.id,name:'Template · '+p.name,stats:p.stats,bonuses:{},statNames}));
  const live:StatSource[]=battle?.units.map((u,i)=>({id:'unit:'+u.id,name:`Live · ${checkContent.teams.find(t=>t.id===u.teamId)?.name??'Team'} · ${u.profileSnapshot.name} ${i+1}`,stats:u.stats,bonuses:{},statNames}))??[];
  return [...live,...templates];
 },[checkContent,battle]);
 const actorId=sources.some(s=>s.id===actorChoice)?actorChoice:sources[0]?.id??'',targetId=sources.some(s=>s.id===targetChoice)?targetChoice:sources[1]?.id??sources[0]?.id??'';
 const sourceContext=(id:string):StatSource|undefined=>{
  const source=sources.find(s=>s.id===id);if(!source||!checkContent)return undefined;
  const profileId=id.startsWith('unit:')?battle?.units.find(u=>u.id===id.slice(5))?.profileId:id.slice(8);
  const profile=checkContent.profiles.find(p=>p.id===profileId);
  return {...source,bonuses:profile?profileStatBonuses(checkContent,profile):{}};
 };
 const checkContext:CheckContext={actor:sourceContext(actorId),target:sourceContext(targetId)};
 const [mechanic,setMechanic]=useState<Mechanic>(defaultMechanic),[seed,setSeed]=useState(42);
 const [advancedEnabled,setAdvancedEnabled]=useState(false),[advancedInputValid,setAdvancedInputValid]=useState(true),[sandboxState,setSandboxState]=useState<SandboxState>({actor:{},target:{}}),[elapsedTicks,setElapsedTicks]=useState(0);
 const [distribution,setDistribution]=useState<DistributionResult|null>(null),[distributionTrials,setDistributionTrials]=useState(1000);
 const [library,setLibrary]=useState<Mechanic[]>([]),[saved,setSaved]=useState<SavedRun|null>(null),[expandedMechanicId,setExpandedMechanicId]=useState<string|null>(null);
 const [dialog,setDialog]=useState<'new'|'edit'|'test'|null>(null),[draftAvailable,setDraftAvailable]=useState(false);
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 const [saveAttempt,setSaveAttempt]=useState(0);
 const change=(patch:Partial<Mechanic>)=>setMechanic(m=>({...m,...patch}));
 const actorSource=sources.find(source=>source.id===actorId),targetSource=sources.find(source=>source.id===targetId);
 const actorStatNames=useMemo(()=>checkContent?.stats.map(stat=>({id:stat.id,name:stat.name,value:actorSource?.stats[stat.id]??stat.min}))??[],[checkContent,actorSource]);
 const targetStatNames=useMemo(()=>checkContent?.stats.map(stat=>({id:stat.id,name:stat.name,value:targetSource?.stats[stat.id]??stat.min}))??[],[checkContent,targetSource]);
 const statNames=actorStatNames;
 useEffect(()=>{ if(!checkContent)return; setSandboxState(previous=>({ ...previous, actor:Object.fromEntries(checkContent.stats.map(stat=>[stat.id,actorSource?.stats[stat.id]??stat.min])) })); },[checkContent,actorSource]);
 useEffect(()=>{
  const restore=(event:Event)=>{const item=(event as CustomEvent<SavedItem>).detail;if(!item||!['mechanic','check_run'].includes(item.itemType)||Array.isArray(item.payload))return;void(async()=>{try{if(item.itemType==='mechanic')await saveRecord('mechanics',item.payload as unknown as Mechanic);else await saveRecord('runs',item.payload as unknown as SavedRun);setLibrary(await readRecords<Mechanic>('mechanics'));setMessage(`Loaded ${item.name} into this session.`);}catch(error){setError((error as Error).message);}})();};
  window.addEventListener('bgb:restore-account-item',restore);return()=>window.removeEventListener('bgb:restore-account-item',restore);
 },[]);
 useEffect(()=>{ if(!checkContent)return; setSandboxState(previous=>({ ...previous, target:Object.fromEntries(checkContent.stats.map(stat=>[stat.id,targetSource?.stats[stat.id]??stat.min])) })); },[checkContent,targetSource]);
 useEffect(()=>{let active=true;Promise.all([readRecords<Mechanic>('mechanics'),readRecords<SavedRun>('runs')]).then(([checks,runs])=>{if(active){setLibrary(checks);setSaved(runs.sort((a,b)=>b.createdAt.localeCompare(a.createdAt))[0]??null);}}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[]);
 const test=async(repeat?:SavedRun)=>{
  setBusy(true);setError('');setMessage('');
  try{
   const repeatAdvanced=repeat as SavedRun & {sandboxState?:SandboxState;elapsedTicks?:number};
   const input=repeat?.input??simulationInput(board),m=repeat?.mechanic??structuredClone(mechanic),rollSeed=repeat?.run.seed??seed;
   const resolved=repeat?null:resolveStatBindings(m,checkContext);
   const originalCommand=repeat?.run.commands[0];
   const commandSandbox=repeat?(originalCommand?.sandboxState??repeatAdvanced.sandboxState):sandboxState;
   const commandTicks=repeat?(originalCommand?.elapsedTicks??repeatAdvanced.elapsedTicks):elapsedTicks;
   const run=await simulationRequest<CheckRun>('check',{input,spec:originalCommand?.spec??mechanicSpec(resolved!.mechanic),seed:rollSeed,...(commandSandbox?{sandboxState:commandSandbox}:{}),...(commandTicks===undefined?{}:{elapsedTicks:commandTicks}),...(repeat?{expectedEngineHash:repeat.run.engine.source_hash}:{})});
   const record:SavedRun & {sandboxState?:SandboxState;elapsedTicks?:number}={id:crypto.randomUUID(),createdAt:new Date().toISOString(),mechanic:m,input,run,...(commandSandbox?{sandboxState:structuredClone(commandSandbox)}:{}),...(commandTicks===undefined?{}:{elapsedTicks:commandTicks}),...(repeat?.bindingAudit?{bindingAudit:repeat.bindingAudit}:resolved?.contributions.length?{bindingAudit:{context:resolved.context,contributions:resolved.contributions}}:{})};
   setSaved(record);
   try{await saveRecord('runs',record);setMessage(repeat?'Saved test repeated with its original board and seed.':'Test saved with a snapshot of this board.');}
   catch(e){setError((e as Error).message);}
  }catch(e){setError((e as Error).message);}finally{setBusy(false);}
 };
 const duplicate=()=>{
  const base=mechanic.name.slice(0,180)+" copy";let name=base,index=2;
  while(library.some(m=>m.name===name))name=`${base} ${index++}`;
  setMechanic({...structuredClone(mechanic),id:crypto.randomUUID(),name});setAdvancedEnabled(Boolean(mechanic.advanced));setAdvancedInputValid(true);setMessage("Independent mechanic copy created. Save it to keep this variant.");setError("");
 };
 const save=async()=>{setSaveAttempt(value=>value+1);setError('');try{if(!mechanic.name.trim())throw new Error('Enter a mechanic name before saving.');if(advancedEnabled&&!advancedInputValid)throw new Error('Fix the custom numeric faces before saving.');if(advancedEnabled&&mechanic.advanced)validateAdvanced(mechanic.advanced,checkContent?.stats.map(stat=>stat.id));const resolved=resolveStatBindings(mechanic,checkContext);mechanicSpec(resolved.mechanic);await saveRecord('mechanics',mechanic);setLibrary(await readRecords<Mechanic>('mechanics'));setMessage('Mechanic saved.');setDraftAvailable(false);setDialog(null);}catch(e){setError((e as Error).message);}};
 const runDistribution=async()=>{setBusy(true);setError('');setDistribution(null);try{const resolved=resolveStatBindings(mechanic,checkContext);const result=await simulationRequest<DistributionResult>('distribution',{input:simulationInput(board),spec:mechanicSpec(resolved.mechanic),seed,trials:Math.min(2000,Math.max(1,distributionTrials)),sandboxState,elapsedTicks});setDistribution(result);}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 const verify=async()=>{setBusy(true);setError('');try{const result=await simulationRequest<{counts:{structures:number;elements:number;markers:number}}>('validate-board',{input:simulationInput(board)});setMessage(`Board connected: ${result.counts.structures} structures, ${result.counts.elements} elements, ${result.counts.markers} board objects.`);}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 const roll=saved?.run.result;
 const attacker=(roll?.audit.attacker??roll?.audit) as {original?:number[];after_face_rerolls?:number[];explosion_bonus?:number[]}|undefined;
 const defender=roll?.audit.defender as {score:number;rolls:number[]}|undefined;
 const [view,setView]=useState<'definition'|'advanced'|'test'>('definition');
 const viewNavigation=useRef<HTMLElement>(null);
 useEffect(()=>{viewNavigation.current?.closest('.authoring-body')?.scrollTo(0,0);},[view]);
 return <>
  <section hidden={Boolean(dialog)} className="mechanics-library" aria-label="Mechanics library">
   <p className="hint">Create and test reusable dice checks.</p>
   <details className="mechanics-utilities">
    <summary>BOARD CHECK UTILITIES</summary>
    <p className="hint">Confirm the current board can be passed to the dice engine before testing a mechanic.</p>
    <Action className="full" disabled={busy} onClick={verify}>Check current board</Action>
   </details>
   <div className="divider"/>
   <div className="mechanics-section-heading"><div className="section-label">SAVED MECHANICS</div><Action className="section-action" disabled={busy} onClick={()=>{const fresh=defaultMechanic();setMechanic(fresh);setAdvancedEnabled(false);setAdvancedInputValid(true);setError('');setMessage('');setDistribution(null);setDraftAvailable(true);setView('definition');setDialog('new');}}><span aria-hidden="true">+</span> New mechanic</Action></div>
   {library.length===0&&<div className="empty-state"><p className="hint">No mechanics yet. Create a check, test it, then use it in battle rules.</p><p className="quiet-note">Example: 2d6 + Strength ≥ 8</p></div>}
   <div className="mechanic-library-list">{library.map(item=><div className="mechanic-library-entry" key={item.id}>
    <div className="mechanic-library-row">
    <button className="mechanic-library-toggle" aria-expanded={expandedMechanicId===item.id} onClick={()=>setExpandedMechanicId(expandedMechanicId===item.id?null:item.id)}>
     <strong>{item.name}</strong><small>{item.count}d{item.sides}{item.modifier>=0?` + ${item.modifier}`:` − ${Math.abs(item.modifier)}`} · {item.goal==='opposed'?'Head to head':item.mode==='count_successes'?`${item.target} successes`:`Target ${item.target}`}</small>
    </button>
    <div className="button-pair"><Action onClick={()=>{setMechanic(structuredClone(item));setAdvancedEnabled(Boolean(item.advanced));setAdvancedInputValid(true);setDistribution(null);setError('');setMessage('');setView('definition');setDialog('edit');}}>Edit</Action><Action onClick={()=>{setMechanic(structuredClone(item));setAdvancedEnabled(Boolean(item.advanced));setAdvancedInputValid(true);setDistribution(null);setError('');setMessage('');setView('test');setDialog('test');}}>Test</Action></div>
    </div>
    {expandedMechanicId===item.id&&<div className="mechanic-library-detail" aria-label={`${item.name} details`}>
     <div className="property-line"><span>Dice</span><b>{item.count}d{item.sides}</b></div>
     <div className="property-line"><span>Resolution</span><b>{item.mode==='count_successes'?`Count successes at ${item.poolThreshold}, need ${item.target}`:`${item.mode==='sum'?'Add results':item.mode==='keep_highest'?'Keep highest':'Keep lowest'}${item.modifier ? ` · ${item.modifier>0?'+':''}${item.modifier} modifier`:''}`}</b></div>
     <div className="property-line"><span>Goal</span><b>{item.goal==='opposed'?'Head to head':`${item.goal} ${item.target}`}</b></div>
     <div className="property-line"><span>Bindings</span><b>{item.bindings?.length ? `${item.bindings.length} stat binding${item.bindings.length===1?'':'s'}` : 'None'}</b></div>
     <div className="property-line"><span>Advanced rules</span><b>{item.advanced ? 'Configured' : 'None'}</b></div>
     <AccountSaveAction itemType="mechanic" name={item.name} payload={item as unknown as Record<string,unknown>}/>
    </div>}
   </div>)}</div>
   {draftAvailable&&<Action className="full" disabled={busy} onClick={()=>setDialog('edit')}>Resume draft</Action>}
   {!dialog&&message&&<p className="hint" role="status">{message}</p>}{!dialog&&error&&<p className="hazard-note" role="alert">{error}</p>}
  </section>
  {!dialog&&saved&&roll&&<section className="mechanic-result" aria-label="Check result">
   <div className="section-label">LATEST TEST · {saved.mechanic.name}</div><h3>{roll.success?'SUCCESS':'FAILURE'} · {roll.score}</h3>
   {saved.bindingAudit&&<div className="binding-audit" aria-label="Stat contributions">{saved.bindingAudit.contributions.map((c,i)=><p className="hint" key={i}>{c.sourceName} / {c.statName}: ({c.base} base + {c.equipment} equipment) × {c.multiplier} = {c.amount}</p>)}</div>}
   <p className="hint">Seed {saved.run.seed} · Board: {saved.input.board.name}</p>
   <div className="button-pair"><Action className="mechanic-result-icon-action" ariaLabel="Repeat saved test" title="Repeat saved test" disabled={busy} onClick={()=>test(saved)}><RotateCcw size={18}/></Action><Action className="mechanic-result-icon-action" ariaLabel="Export test run" title="Export test run" onClick={()=>downloadRun(saved)}><Download size={18}/></Action><AccountSaveAction compactIconOnly itemType="check_run" name={`${saved.mechanic.name} · test ${saved.run.seed}`} payload={saved as unknown as Record<string,unknown>}/></div>
  </section>}
  {dialog&&<AuthoringDialog title={dialog==='new'?'New mechanic':dialog==='edit'?'Edit mechanic':'Test mechanic'} onClose={()=>{setDraftAvailable(true);setDialog(null);}}>
  <nav ref={viewNavigation} className="view-navigation" aria-label="Mechanic views">{(['definition','advanced','test'] as const).map(item=><button key={item} aria-pressed={view===item} onClick={()=>setView(item)}>{item[0].toUpperCase()+item.slice(1)}</button>)}</nav>
  <div hidden={view!=='definition'} className="authoring-columns">

  <div className="editor-section">
  <p className="hint">Tests use a snapshot of the board already open here.</p>
  <TextField label="Mechanic name" value={mechanic.name} onChange={name=>change({name})}/>
  <div className="field-grid">
   <NumberField label="Die sides" value={mechanic.sides} min={2} max={1000000} onChange={sides=>change({sides})}/>
   <NumberField label="Dice count" value={mechanic.count} min={1} max={20} onChange={count=>change({count,target:mechanic.mode==='count_successes'?Math.min(count,mechanic.target):mechanic.target})}/>
  </div>
  <label className="field"><span>Combine dice</span><select aria-label="Combine dice" value={mechanic.mode} onChange={e=>{const mode=e.target.value as Mechanic['mode'];const goal=mode==='count_successes'?'>=':mechanic.goal;change({mode,target:mode==='count_successes'?1:4,goal,advanced:mechanic.advanced?{...mechanic.advanced,...(goal==='opposed'?{}:{defender:undefined})}:undefined});}}><option value="sum">Add results</option><option value="keep_highest">Highest die</option><option value="keep_lowest">Lowest die</option><option value="count_successes">Count successes</option></select></label>
  {mechanic.mode==='count_successes'?<NumberField label="Each die succeeds at" value={mechanic.poolThreshold} min={advancedEnabled&&mechanic.advanced?.faces?.length ? -1000000 : 1} max={advancedEnabled&&mechanic.advanced?.faces?.length ? 1000000 : mechanic.sides} step={advancedEnabled&&mechanic.advanced?.faces?.length ? 0.1 : 1} onChange={poolThreshold=>change({poolThreshold})}/>:<NumberField label="Modifier" value={mechanic.modifier} min={-1000} max={1000} onChange={modifier=>change({modifier})}/>}
  <label className="field"><span>Goal</span><select disabled={mechanic.mode==='count_successes'} aria-label="Goal" value={mechanic.goal} onChange={e=>{const goal=e.target.value as Comparison|'opposed';change({goal,advanced:mechanic.advanced?{...mechanic.advanced,...(goal==='opposed'?{}:{defender:undefined})}:undefined});}}><option value=">=">At least (≥)</option><option value=">">Greater than (&gt;)</option><option value="==">Equal to (=)</option><option value="<=">At most (≤)</option><option value="<">Less than (&lt;)</option><option value="!=">Not equal to (≠)</option><option value="opposed">Head to head</option></select></label>
  {mechanic.goal==='opposed'?<>
   <div className="section-label">OPPOSING CHECK / SUM</div>
   <div className="field-grid"><NumberField label="Opponent die sides" value={mechanic.defenderSides} min={2} max={1000000} onChange={defenderSides=>change({defenderSides})}/><NumberField label="Opponent dice count" value={mechanic.defenderCount} min={1} max={20} onChange={defenderCount=>change({defenderCount})}/></div>
   <NumberField label="Opponent modifier" value={mechanic.defenderModifier} min={-1000} max={1000} onChange={defenderModifier=>change({defenderModifier})}/>
   <label className="field"><span>Ties go to</span><select value={mechanic.ties} onChange={e=>change({ties:e.target.value as Mechanic['ties']})}><option value="defender">Opponent</option><option value="attacker">Acting unit</option></select></label>
  </>:<NumberField label={mechanic.mode==='count_successes'?'Required successes':'Target number'} value={mechanic.target} min={mechanic.mode==='count_successes'?1:-1000000} max={mechanic.mode==='count_successes'?mechanic.count:1000000} onChange={target=>change({target})}/>}
  </div><div className="editor-section">
  <StatBindingsEditor bindings={mechanic.bindings??[]} definitions={checkContent?.stats??[]} sources={sources} actorId={actorId} targetId={targetId} onActor={setActorChoice} onTarget={setTargetChoice} onChange={bindings=>change({bindings})}/>
  {advancedEnabled&&mechanic.advanced?.faces?.length?<label className="toggle-row"><span>Reroll ones<small>Disabled while custom numeric faces are active; configure Advanced reroll instead.</small></span><input aria-label="Reroll ones" type="checkbox" checked={mechanic.rerollOnes} disabled onChange={()=>{}}/></label>:<Toggle label="Reroll ones" detail="Reroll each natural 1 once" checked={mechanic.rerollOnes} onChange={()=>change({rerollOnes:!mechanic.rerollOnes})}/>} 
  {advancedEnabled&&mechanic.advanced?.faces?.length?<label className="toggle-row"><span>Explode maximum<small>Disabled while custom numeric faces are active; configure Advanced explode instead.</small></span><input aria-label="Explode maximum" type="checkbox" checked={mechanic.explodeMax} disabled onChange={()=>{}}/></label>:<Toggle label="Explode maximum" detail="One extra die per maximum; no chain" checked={mechanic.explodeMax} onChange={()=>change({explodeMax:!mechanic.explodeMax})}/>} 
  </div></div><div hidden={view!=='advanced'}>
  <label className="toggle-row"><span>Advanced mechanics enabled<small>Advanced reroll/explode settings supersede the simple toggles when configured.</small></span><input aria-label="Advanced mechanics enabled" type="checkbox" checked={advancedEnabled} onChange={event=>{const enabled=event.target.checked;setAdvancedEnabled(enabled);setAdvancedInputValid(true);change({advanced:enabled?(mechanic.advanced??{}):undefined});setDistribution(null);}} /></label>
  {advancedEnabled&&<AdvancedMechanicsEditor advanced={mechanic.advanced??{}} statNames={statNames} actorStatNames={actorStatNames} targetStatNames={targetStatNames} sandboxState={sandboxState} elapsedTicks={elapsedTicks} opposed={mechanic.goal==='opposed'} mode={mechanic.mode} onChange={advanced=>change({advanced})} onSandboxChange={setSandboxState} onElapsedTicksChange={setElapsedTicks} onValidityChange={setAdvancedInputValid} onLoadReference={reference=>{setMechanic({...structuredClone(reference),id:crypto.randomUUID(),name:`${reference.name} copy`});setAdvancedEnabled(true);setAdvancedInputValid(true);setMessage('Independent reference mechanic copy loaded.');setError('');}} />}
  </div><div hidden={view!=='test'}>
  <NumberField label="Random seed" value={seed} min={0} max={2147483647} onChange={setSeed}/>
  <Action className="primary full" disabled={busy||!advancedInputValid} onClick={()=>test()}><Dices size={16}/>{busy?'Working…':'Test mechanic'}</Action>
  <section className="mechanic-result" aria-label="Dice distribution"><div className="section-label">DICE DISTRIBUTION</div><p className="hint">Sampled dice sandbox checks; this does not run automated battles.</p><NumberField label="Distribution trials" value={distributionTrials} min={1} max={2000} onChange={setDistributionTrials}/><Action className="full" disabled={busy||!advancedInputValid} onClick={runDistribution}>Run dice distribution</Action>{distribution&&<DistributionView result={distribution}/>}</section>

  {saved&&roll&&<section className="mechanic-result" aria-label="Check result">
   <div className="section-label">{saved.mechanic.name}</div>
   <h3>{roll.success?'SUCCESS':'FAILURE'} · {roll.score}</h3>
   <div className="property-line"><span>Rolled</span><b>{(attacker?.original??roll.rolls).join(', ')}</b></div>
   {saved.mechanic.rerollOnes&&<div className="property-line"><span>After rerolls</span><b>{attacker?.after_face_rerolls?.join(', ')}</b></div>}
   {saved.mechanic.explodeMax&&<div className="property-line"><span>Extra dice</span><b>{attacker?.explosion_bonus?.filter(n=>n>0).join(', ')||'None'}</b></div>}
   <div className="property-line"><span>Kept</span><b>{roll.kept.join(', ')||'None'}</b></div>
   <div className="property-line"><span>Modifier</span><b>{saved.run.commands[0].spec.modifier}</b></div>
   {defender?<><div className="property-line"><span>Opponent dice</span><b>{defender.rolls.join(', ')}</b></div><div className="property-line"><span>Opponent score</span><b>{defender.score}</b></div></>:<div className="property-line"><span>Goal</span><b>{saved.mechanic.mode==='count_successes'?'≥':saved.mechanic.goal} {saved.run.commands[0].spec.target.value}</b></div>}
   {saved.bindingAudit&&<div className="binding-audit" aria-label="Stat contributions"><p className="hint">Fixed modifier: {saved.mechanic.modifier}</p>{saved.bindingAudit.contributions.map((c,i)=><p className="hint" key={i}>{c.sourceName} / {c.statName}: ({c.base} base + {c.equipment} equipment) × {c.multiplier} = {c.amount} → {{modifier:'result modifier',target:'target number',count:'dice count',defenderModifier:'opponent modifier'}[c.applyTo]}</p>)}</div>}
   {roll?.audit.advanced&&<details><summary>Outcome audit</summary><AdvancedAuditView audit={roll.audit.advanced}/></details>}
   <p className="hint">Seed {saved.run.seed} · Board: {saved.input.board.name}</p>
   <Action className="full" disabled={busy} onClick={()=>test(saved)}><RotateCcw size={14}/>Repeat saved test</Action>
   <AccountSaveAction itemType="check_run" name={`${saved.mechanic.name} · test ${saved.run.seed}`} payload={saved as unknown as Record<string,unknown>}/>
   <Action className="full" onClick={()=>downloadRun(saved)}><Download size={14}/>Export test run</Action>
  </section>}
  <p className="hint">Checks use saved profiles or live units and their equipment bonuses.</p>
  </div><div className="authoring-actions">{message&&<p className="hint" role="status">{message}</p>}<FormError message={error} attempt={saveAttempt}/>  <div className="button-pair"><Action disabled={busy||!advancedInputValid} onClick={save}><Save size={14}/>Save mechanic</Action><Action disabled={busy} onClick={()=>{const fresh=defaultMechanic();setMechanic(fresh);setAdvancedEnabled(false);setAdvancedInputValid(true);setSandboxState({actor:Object.fromEntries(actorStatNames.map(stat=>[stat.id,stat.value])),target:Object.fromEntries(targetStatNames.map(stat=>[stat.id,stat.value]))});setElapsedTicks(0);setDistribution(null);}}>New mechanic</Action></div>
  <Action className="full" disabled={busy} onClick={duplicate}>Duplicate mechanic</Action>
</div></AuthoringDialog>}
 </>;
}

function AdvancedAuditView({ audit }: { audit: Record<string, unknown> }) {
 const ruleResults=Array.isArray(audit.ruleResults)?audit.ruleResults as Array<{name?:string;applied?:boolean;reason?:string}>:[];
 const steps=Array.isArray(audit.steps)?audit.steps:[];
 return <section className="mechanic-result" aria-label="Advanced outcome audit"><div className="section-label">ADVANCED OUTCOME AUDIT</div>{audit.critical !== undefined&&<div className="property-line"><span>Critical</span><b>{String(audit.critical)}</b></div>}{audit.tie !== undefined&&<div className="property-line"><span>Tie</span><b>{String(audit.tie)}</b></div>}{steps.length>0&&<div><div className="section-label">EXPLAINED STEPS</div>{steps.map((step,index)=><p className="hint" key={index}>{typeof step==='string'?step:String(JSON.stringify(step))}</p>)}</div>}{ruleResults.length>0&&<div><div className="section-label">RULE STATUS</div>{ruleResults.map((rule,index)=><p className="hint" key={index}><b>{rule.name??`Rule ${index+1}`}</b> · {rule.applied?'Applied':'Skipped'}{rule.reason?` · ${rule.reason}`:''}</p>)}</div>}{audit.stateBefore !== undefined&&<ReadableState heading="State before" value={audit.stateBefore}/>} {audit.stateAfter !== undefined&&<ReadableState heading="Outcome values" value={audit.stateAfter}/>} {audit.statuses !== undefined&&<ReadableStatuses value={audit.statuses}/>}</section>;
}

function ReadableState({ heading, value }: { heading: string; value: unknown }) {
 const state=value&&typeof value==='object'?value as Record<string, unknown>:{};
 return <div><div className="section-label">{heading.toUpperCase()}</div>{(['actor','target'] as const).map(side=>{const values=state[side]&&typeof state[side]==='object'?state[side] as Record<string, unknown>:{};return <div key={side}><p className="hint">{side[0].toUpperCase()+side.slice(1)}</p>{Object.entries(values).map(([key,next])=><div className="property-line" key={`${side}-${key}`}><span>{key}</span><b>{String(next)}</b></div>)}</div>;})}</div>;
}

function ReadableStatuses({ value }: { value: unknown }) {
 const statuses=value&&typeof value==='object'?value as Record<string, unknown>:{};
 return <div><div className="section-label">STATUSES</div>{(['actor','target'] as const).map(side=>{const values=statuses[side]&&typeof statuses[side]==='object'?statuses[side] as Record<string, unknown>:{};return Object.entries(values).map(([key,status])=>{const record=status&&typeof status==='object'?status as Record<string, unknown>:{};return <div className="property-line" key={`${side}-${key}`}><span>{side} · {key}</span><b>{String(record.stacks??0)} stacks · {record.remaining===null?'unlimited':`${String(record.remaining)} ticks`}</b></div>;});})}</div>;
}

function DistributionView({ result }: { result: DistributionResult }) {
 const entries=Object.entries(result.histogram).sort((a,b)=>Number(a[0])-Number(b[0]));
 return <div className="mechanic-result" aria-label="Dice distribution result"><div className="property-line"><span>Trials</span><b>{result.trials}</b></div><div className="property-line"><span>Success rate</span><b>{(result.successRate*100).toFixed(1)}%</b></div><div className="property-line"><span>Mean score</span><b>{result.meanScore}</b></div><div className="property-line"><span>Critical count</span><b>{result.criticalCount}</b></div><table className="compact-table"><thead><tr><th>Score</th><th>Count</th></tr></thead><tbody>{entries.map(([score,count])=><tr key={score}><td>{score}</td><td>{count}</td></tr>)}</tbody></table></div>;
}
