import FormError from './FormError';
import {useBattle} from '../state/battle';
import {readContent} from '../simulation/contentStorage';
import {profileStatBonuses,type ContentDocument} from '../simulation/content';
import {resolveStatBindings,type CheckContext,type StatSource} from '../simulation/statBindings';
import {useCallback,useEffect,useState,useMemo,useRef} from 'react';
import {Dices,Save,Download,RotateCcw} from 'lucide-react';
import {useEditor} from '../state/editor';
import {Action,NumberField,TextField,Toggle} from './Controls';
import {defaultMechanic,mechanicSpec,simulationRequest,type Mechanic,type CheckRun,type CheckResult,type Comparison,type DistributionResult} from '../simulation/mechanics';
import {validateAdvanced} from '../simulation/advancedValidation';
import type {SandboxState} from '../simulation/advancedTypes';
import {simulationInput} from '../simulation/boardAdapter';
import {saveRecord,readRecords,downloadRun,type SavedRun} from '../simulation/storage';
import AdvancedMechanicsEditor from './AdvancedMechanicsEditor';
import MechanicModifiersEditor from './MechanicModifiersEditor';
import AuthoringDialog from './AuthoringDialog';
import AccountSaveAction from '../account/AccountSaveAction';
import SavedItemsList from '../account/SavedItemsList';
import {accountConfigured} from '../account/supabase';
import {saveAccountItem} from '../account/cloudSaves';
import {showLibraryStats} from './ContentPanel';
import type {SavedItem} from '../account/cloudSaves';
import {useRulesPacks} from '../state/rulesPacks';
import {mechanicEditChangesEstimate} from './mechanicsEstimate';

type MechanicDraft={mechanic:Mechanic;seed:number;distributionTrials:number;advancedEnabled:boolean};
let pendingMechanicDraft:MechanicDraft|null=null;

export default function MechanicsPanel(){
 const returningDraft=pendingMechanicDraft;
 const board=useEditor(s=>s.board);
 const battle=useBattle(s=>s.active?s.setup:null);
 const packCheck=useRulesPacks(s=>s.testCheck);
 const [content,setContent]=useState<ContentDocument|null>(null),[actorChoice,setActorChoice]=useState(''),[targetChoice,setTargetChoice]=useState('');
 useEffect(()=>{let active=true;readContent().then(c=>{if(active)setContent(c);}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[]);
 const checkContent=battle?.content??packCheck?.pack.library??content;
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
 const [mechanic,setMechanic]=useState<Mechanic>(()=>returningDraft?.mechanic??defaultMechanic()),[seed,setSeed]=useState(returningDraft?.seed??42);
 const [advancedEnabled,setAdvancedEnabled]=useState(returningDraft?.advancedEnabled??false),[advancedInputValid,setAdvancedInputValid]=useState(true),[sandboxState,setSandboxState]=useState<SandboxState>({actor:{},target:{}}),[elapsedTicks,setElapsedTicks]=useState(0);
 const [distribution,setDistribution]=useState<DistributionResult|null>(null),[distributionTrials,setDistributionTrials]=useState(returningDraft?.distributionTrials??1000),[distributionExactRate,setDistributionExactRate]=useState<number|null>(null),[distributionRule,setDistributionRule]=useState<string|null>(null);
 const estimateEpoch=useRef(0),distributionRequest=useRef(0);
 const invalidateEstimate=useCallback(()=>{estimateEpoch.current+=1;setDistribution(null);setDistributionExactRate(null);setDistributionRule(null);},[]);
 const [library,setLibrary]=useState<Mechanic[]>([]),[saved,setSaved]=useState<SavedRun|null>(null),[expandedMechanicId,setExpandedMechanicId]=useState<string|null>(null);
 const [dialog,setDialog]=useState<'new'|'edit'|'test'|null>(returningDraft?'edit':null),[draftAvailable,setDraftAvailable]=useState(Boolean(returningDraft));
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 const [saveAttempt,setSaveAttempt]=useState(0);
 useEffect(()=>{if(packCheck){setMechanic(structuredClone(packCheck.mechanic));setAdvancedEnabled(Boolean(packCheck.mechanic.advanced));setAdvancedInputValid(true);setError('');setMessage('');invalidateEstimate();setView('test');setDialog('test');}},[packCheck,invalidateEstimate]);
 const change=(patch:Partial<Mechanic>)=>{setMechanic(m=>({...m,...patch}));if(mechanicEditChangesEstimate(patch))invalidateEstimate();};
 useEffect(()=>{if(returningDraft){pendingMechanicDraft=null;sessionStorage.removeItem('bgb:return-to-mechanic');}},[]);
 const createStatInLibrary=()=>{
  pendingMechanicDraft={mechanic:structuredClone(mechanic),seed,distributionTrials,advancedEnabled};
  sessionStorage.setItem('bgb:return-to-mechanic','1');
  showLibraryStats();
  useEditor.getState().setWorkspace('library');
 };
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
   try{await saveRecord('runs',record);setMessage(repeat?'Test complete · repeated with the original board and seed.':'Test complete · result kept in this browser session. Save it to your account separately to keep it online.');}
   catch(e){setError((e as Error).message);}
  }catch(e){setError((e as Error).message);}finally{setBusy(false);}
 };
 const duplicate=()=>{
  const base=mechanic.name.slice(0,180)+" copy";let name=base,index=2;
  while(library.some(m=>m.name===name))name=`${base} ${index++}`;
  setMechanic({...structuredClone(mechanic),id:crypto.randomUUID(),name});setAdvancedEnabled(hasOtherAdvancedOptions(mechanic));setAdvancedInputValid(true);setMessage("Independent mechanic copy created. Save it to keep this variant.");setError("");
 };
 const save=async()=>{setSaveAttempt(value=>value+1);setError('');setBusy(true);let onlineSaved=false;try{if(!mechanic.name.trim())throw new Error('Enter a mechanic name before saving.');if(!advancedInputValid)throw new Error('Fix the custom numeric faces before saving.');if(mechanic.advanced)validateAdvanced(mechanic.advanced,checkContent?.stats.map(stat=>stat.id));const resolved=resolveStatBindings(mechanic,checkContext);mechanicSpec(resolved.mechanic);if(accountConfigured){await saveAccountItem({itemType:'mechanic',name:mechanic.name,payload:mechanic as unknown as Record<string,unknown>});onlineSaved=true;}await saveRecord('mechanics',mechanic);setLibrary(await readRecords<Mechanic>('mechanics'));setMessage(accountConfigured?'Mechanic saved to your account and ready for Battle in this browser.':'Mechanic saved in this browser only.');setDraftAvailable(false);setDialog(null);}catch(e){const detail=(e as Error).message;setError(onlineSaved?`Saved to your account, but could not add it to this browser's Battle library: ${detail}`:detail);if(accountConfigured&&/subscription|sign in/i.test(detail))window.dispatchEvent(new CustomEvent('bgb:open-account',{detail}));}finally{setBusy(false);}};
 const runDistribution=async()=>{
  const epoch=estimateEpoch.current,request=++distributionRequest.current;
  const trials=Math.min(2000,Math.max(1,distributionTrials));
  setBusy(true);setError('');setDistribution(null);setDistributionExactRate(null);setDistributionRule(null);
  try{
   const resolved=resolveStatBindings(mechanic,checkContext);
   const result=await simulationRequest<DistributionResult>('distribution',{input:simulationInput(board),spec:mechanicSpec(resolved.mechanic),seed,trials,sandboxState,elapsedTicks});
   if(estimateEpoch.current!==epoch||distributionRequest.current!==request)return;
   setDistribution(result);setDistributionExactRate(exactSingleDieSuccessRate(resolved.mechanic));setDistributionRule(estimateRuleSnapshot(resolved.mechanic,seed,trials));
  }catch(e){if(estimateEpoch.current===epoch&&distributionRequest.current===request)setError((e as Error).message);}
  finally{if(distributionRequest.current===request)setBusy(false);}
 };
 const verify=async()=>{setBusy(true);setError('');try{const result=await simulationRequest<{counts:{structures:number;elements:number;markers:number}}>('validate-board',{input:simulationInput(board)});setMessage(`Board connected: ${result.counts.structures} structures, ${result.counts.elements} elements, ${result.counts.markers} board objects.`);}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 const roll=saved?.run.result;
 const attacker=(roll?.audit.attacker??roll?.audit) as {original?:number[];after_face_rerolls?:number[];explosion_bonus?:number[]}|undefined;
 const defender=roll?.audit.defender as {score:number;rolls:number[]}|undefined;
 const plainResultSummary=saved&&roll?explainCheckResult(saved.mechanic,roll,defender,saved.run.commands[0].spec):'';
 const [view,setView]=useState<'definition'|'test'>('definition');
 const naturalRulesAvailable=mechanic.mode==='sum'&&mechanic.count===1&&mechanic.goal!=='opposed'&&!mechanic.advanced?.faces?.length;
 const ruleSummary=describeMechanic(mechanic);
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
   <div className="mechanics-section-heading"><div className="section-label">MECHANICS IN THIS BROWSER</div><Action className="section-action" disabled={busy} onClick={()=>{const fresh=defaultMechanic();setMechanic(fresh);setAdvancedEnabled(false);setAdvancedInputValid(true);setError('');setMessage('');invalidateEstimate();setDraftAvailable(true);setView('definition');setDialog('new');}}><span aria-hidden="true">+</span> New mechanic</Action></div>
   <p className="hint">These are available for Battle here. {accountConfigured?'Save a mechanic to your account to open it on another device.':'This local build keeps mechanics in this browser.'}</p>
   {library.length===0&&<div className="empty-state"><p className="hint">No mechanics yet. Create a check, test it, then use it in battle rules.</p><p className="quiet-note">Example: 2d6 + Strength ≥ 8</p></div>}
   <div className="mechanic-library-list">{library.map(item=><div className="mechanic-library-entry" key={item.id}>
    <div className="mechanic-library-row">
    <button className="mechanic-library-toggle" aria-expanded={expandedMechanicId===item.id} onClick={()=>setExpandedMechanicId(expandedMechanicId===item.id?null:item.id)}>
     <strong>{item.name}</strong><small>{item.count}d{item.sides}{item.modifier>=0?` + ${item.modifier}`:` − ${Math.abs(item.modifier)}`} · {item.goal==='opposed'?'Head to head':item.mode==='count_successes'?`${item.target} successes`:`Target ${item.target}`}</small>
    </button>
    <div className="button-pair"><Action onClick={()=>{setMechanic(structuredClone(item));setAdvancedEnabled(hasOtherAdvancedOptions(item));setAdvancedInputValid(true);invalidateEstimate();setError('');setMessage('');setView('definition');setDialog('edit');}}>Edit</Action><Action onClick={()=>{setMechanic(structuredClone(item));setAdvancedEnabled(hasOtherAdvancedOptions(item));setAdvancedInputValid(true);invalidateEstimate();setError('');setMessage('');setView('test');setDialog('test');}}>Test</Action></div>
    </div>
    {expandedMechanicId===item.id&&<div className="mechanic-library-detail" aria-label={`${item.name} details`}>
     <div className="property-line"><span>Dice</span><b>{item.count}d{item.sides}</b></div>
     <div className="property-line"><span>Resolution</span><b>{item.mode==='count_successes'?`Count successes at ${item.poolThreshold}, need ${item.target}`:`${item.mode==='sum'?'Add results':item.mode==='keep_highest'?'Keep highest':'Keep lowest'}${item.modifier ? ` · ${item.modifier>0?'+':''}${item.modifier} modifier`:''}`}</b></div>
     <div className="property-line"><span>Goal</span><b>{item.goal==='opposed'?'Head to head':`${item.goal} ${item.target}`}</b></div>
     <div className="property-line"><span>Unit stat modifiers</span><b>{item.bindings?.length ? `${item.bindings.length} applied` : 'None'}</b></div>
     <div className="property-line"><span>Advanced rules</span><b>{item.advanced ? 'Configured' : 'None'}</b></div>
     <p className="hint">Use in Battle: choose this mechanic as an Attack or Hacking check under Rules &amp; play → Checks and objective.</p><Action onClick={()=>useEditor.getState().setWorkspace('battle')}>Open Battle setup</Action>
     {accountConfigured&&<AccountSaveAction label="Save another copy to account" itemType="mechanic" name={item.name} payload={item as unknown as Record<string,unknown>}/>}
    </div>}
   </div>)}</div>
   {draftAvailable&&<Action className="full" disabled={busy} onClick={()=>setDialog('edit')}>Resume draft</Action>}
   {!dialog&&message&&<p className="hint" role="status">{message}</p>}{!dialog&&error&&<p className="hazard-note" role="alert">{error}</p>}
  </section>
  <SavedItemsList types={['mechanic','check_run']} title="Saved mechanics and tests"/>
  {!dialog&&saved&&roll&&<section className="mechanic-result" aria-label="Check result">
   <div className="section-label">LATEST TEST · {saved.mechanic.name}</div><h3>{roll.success?'SUCCESS':'FAILURE'} · {roll.score}</h3>
   <div className="plain-language-result"><b>In plain language</b><p>{plainResultSummary}</p><small>This is one repeatable example, not the overall chance of success. Open Test and choose Estimate success chance to see the odds.</small></div>
   <details><summary>Detailed roll breakdown</summary>
    <div className="property-line"><span>Rolled</span><b>{(attacker?.original??roll.rolls).join(', ')}</b></div>
    {saved.mechanic.rerollOnes&&<div className="property-line"><span>After rerolls</span><b>{attacker?.after_face_rerolls?.join(', ')}</b></div>}
    {saved.mechanic.explodeMax&&<div className="property-line"><span>Extra dice</span><b>{attacker?.explosion_bonus?.filter(n=>n>0).join(', ')||'None'}</b></div>}
    <div className="property-line"><span>Kept</span><b>{roll.kept.join(', ')||'None'}</b></div><div className="property-line"><span>Score</span><b>{roll.score}</b></div>
    {defender?<><div className="property-line"><span>Opponent dice</span><b>{defender.rolls.join(', ')}</b></div><div className="property-line"><span>Opponent score</span><b>{defender.score}</b></div></>:<div className="property-line"><span>Goal</span><b>{saved.mechanic.mode==='count_successes'?`need ${saved.mechanic.target} successes`: `${saved.mechanic.goal} ${saved.mechanic.target}`}</b></div>}
    {saved.bindingAudit&&<div className="binding-audit" aria-label="Stat contributions"><p className="hint">Fixed modifier: {saved.mechanic.modifier}</p>{saved.bindingAudit.contributions.map((c,i)=><p className="hint" key={i}>{c.sourceName} / {c.statName}: ({c.base} base + {c.equipment} equipment) × {c.multiplier} = {c.amount} → {{modifier:'result modifier',target:'target number',count:'dice count',defenderModifier:'opponent modifier'}[c.applyTo]}</p>)}</div>}
    {roll.audit.advanced&&<details><summary>Advanced outcome audit</summary><AdvancedAuditView audit={roll.audit.advanced}/></details>}
    <p className="hint">Seed {saved.run.seed} · Board: {saved.input.board.name}</p>
   </details>
   <div className="button-pair"><Action className="mechanic-result-icon-action" ariaLabel="Repeat saved test" title="Repeat saved test" disabled={busy} onClick={()=>test(saved)}><RotateCcw size={18}/></Action><Action className="mechanic-result-icon-action" ariaLabel="Export test run" title="Export test run" onClick={()=>downloadRun(saved)}><Download size={18}/></Action><AccountSaveAction compactIconOnly itemType="check_run" name={`${saved.mechanic.name} · test ${saved.run.seed}`} payload={saved as unknown as Record<string,unknown>}/></div>
  </section>}
  {dialog&&<AuthoringDialog title={dialog==='new'?'New mechanic':dialog==='edit'?'Edit mechanic':'Test mechanic'} onClose={()=>{setDraftAvailable(true);setDialog(null);}}>
   <div className="mechanic-sticky-heading"><nav ref={viewNavigation} className="view-navigation" aria-label="Mechanic views">{(['definition','test'] as const).map(item=><button key={item} aria-pressed={view===item} onClick={()=>setView(item)}>{item==='definition'?'Definition':'Test'}</button>)}</nav><p className="mechanic-rule-summary" aria-label="Current rule summary"><b>{mechanic.name}</b> · {ruleSummary}</p></div>
  <div hidden={view!=='definition'} className="authoring-columns mechanics-definition">

  <div className="editor-section">
  <p className="hint">Tests use a snapshot of the board already open here.</p>
  <TextField label="Mechanic name" value={mechanic.name} onChange={name=>change({name})}/>
  <div className="field-grid">
   <NumberField label="Die sides" value={mechanic.sides} min={2} max={1000000} onChange={sides=>change({sides})}/>
   <NumberField label="Dice count" value={mechanic.count} min={1} max={20} onChange={count=>change({count,target:mechanic.mode==='count_successes'?Math.min(count,mechanic.target):mechanic.target,...(count===1?{}:{autoFailLowest:false,autoPassHighest:false})})}/>
  </div>
  <label className="field"><span>Combine dice</span><select aria-label="Combine dice" value={mechanic.mode} onChange={e=>{const mode=e.target.value as Mechanic['mode'];const goal=mode==='count_successes'?'>=':mechanic.goal;change({mode,target:mode==='count_successes'?1:4,goal,autoFailLowest:mode==='sum'?mechanic.autoFailLowest:false,autoPassHighest:mode==='sum'?mechanic.autoPassHighest:false,advanced:mechanic.advanced?{...mechanic.advanced,...(goal==='opposed'?{}:{defender:undefined})}:undefined});}}><option value="sum">Add results</option><option value="keep_highest">Highest die</option><option value="keep_lowest">Lowest die</option><option value="count_successes">Count successes</option></select></label>
  {mechanic.mode==='count_successes'&&<NumberField label="Each die succeeds at" value={mechanic.poolThreshold} min={mechanic.advanced?.faces?.length ? -1000000 : 1} max={mechanic.advanced?.faces?.length ? 1000000 : mechanic.sides} step={mechanic.advanced?.faces?.length ? 0.1 : 1} onChange={poolThreshold=>change({poolThreshold})}/>}
  <label className="field"><span>Goal</span><select disabled={mechanic.mode==='count_successes'} aria-label="Goal" value={mechanic.goal} onChange={e=>{const goal=e.target.value as Comparison|'opposed';change({goal,autoFailLowest:goal==='opposed'?false:mechanic.autoFailLowest,autoPassHighest:goal==='opposed'?false:mechanic.autoPassHighest,advanced:mechanic.advanced?{...mechanic.advanced,...(goal==='opposed'?{}:{defender:undefined})}:undefined});}}><option value=">=">At least (≥)</option><option value=">">Greater than (&gt;)</option><option value="==">Equal to (=)</option><option value="<=">At most (≤)</option><option value="<">Less than (&lt;)</option><option value="!=">Not equal to (≠)</option><option value="opposed">Head to head</option></select></label>
  {mechanic.goal==='opposed'?<>
   <div className="section-label">OPPOSING CHECK / SUM</div>
   <div className="field-grid"><NumberField label="Opponent die sides" value={mechanic.defenderSides} min={2} max={1000000} onChange={defenderSides=>change({defenderSides})}/><NumberField label="Opponent dice count" value={mechanic.defenderCount} min={1} max={20} onChange={defenderCount=>change({defenderCount})}/></div>
   <NumberField label="Opponent modifier" value={mechanic.defenderModifier} min={-1000} max={1000} onChange={defenderModifier=>change({defenderModifier})}/>
   <label className="field"><span>Ties go to</span><select value={mechanic.ties} onChange={e=>change({ties:e.target.value as Mechanic['ties']})}><option value="defender">Opponent</option><option value="attacker">Acting unit</option></select></label>
  </>:<NumberField label={mechanic.mode==='count_successes'?'Required successes':'Target number'} value={mechanic.target} min={mechanic.mode==='count_successes'?1:-1000000} max={mechanic.mode==='count_successes'?mechanic.count:1000000} onChange={target=>change({target})}/>}
  </div><div className="mechanic-wide-section"><MechanicModifiersEditor modifiers={mechanic.advanced?.modifiers??[]} actorStats={actorStatNames} targetStats={targetStatNames} mode={mechanic.mode} opposed={mechanic.goal==='opposed'} sides={mechanic.sides} fixedBonus={mechanic.modifier} onFixedBonus={modifier=>change({modifier})} bindings={mechanic.bindings??[]} statDefinitions={checkContent?.stats??[]} statSources={sources} actorId={actorId} targetId={targetId} onActor={id=>{setActorChoice(id);invalidateEstimate();}} onTarget={id=>{setTargetChoice(id);invalidateEstimate();}} onBindingsChange={bindings=>change({bindings})} onCreateStat={createStatInLibrary} onChange={modifiers=>change({advanced:{...(mechanic.advanced??{}),modifiers:modifiers.length?modifiers:undefined}})} rerollOnes={mechanic.rerollOnes} explodeMax={mechanic.explodeMax} autoFailLowest={Boolean(mechanic.autoFailLowest)} autoPassHighest={Boolean(mechanic.autoPassHighest)} naturalRulesAvailable={naturalRulesAvailable} customFaces={Boolean(mechanic.advanced?.faces?.length)} onFaceRuleChange={change}/></div>
  <details className="advanced-mechanics-options mechanic-wide-section"><summary><span>Other advanced options</span><small>Custom faces, criticals, outcome rules and sandbox state</small></summary>
   <Toggle label="Show advanced controls" detail="Custom dice, critical rules, outcomes, and sandbox state." checked={advancedEnabled} onChange={()=>{setAdvancedEnabled(!advancedEnabled);setAdvancedInputValid(true);}} />
   {advancedEnabled&&<AdvancedMechanicsEditor advanced={mechanic.advanced??{}} statNames={statNames} actorStatNames={actorStatNames} targetStatNames={targetStatNames} sandboxState={sandboxState} elapsedTicks={elapsedTicks} opposed={mechanic.goal==='opposed'} mode={mechanic.mode} onChange={advanced=>change({advanced,...(advanced.faces?.length?{autoFailLowest:false,autoPassHighest:false}:{})})} onSandboxChange={next=>{setSandboxState(next);invalidateEstimate();}} onElapsedTicksChange={ticks=>{setElapsedTicks(ticks);invalidateEstimate();}} onValidityChange={setAdvancedInputValid} onLoadReference={reference=>{setMechanic({...structuredClone(reference),id:crypto.randomUUID(),name:`${reference.name} copy`});setAdvancedEnabled(true);setAdvancedInputValid(true);setMessage('Independent reference mechanic copy loaded.');setError('');invalidateEstimate();}} />}
   </details>
    </div><div hidden={view!=='test'}>
   <p className="hint">{ruleSummary}. A single roll is one example; the chance estimate repeats this rule many times.</p>
   <div className="mechanic-test-actions"><section className="mechanic-result"><div className="section-label">TRY ONE ROLL</div><p className="hint">See one explained outcome on the current board.</p><Action className="primary full" disabled={busy||!advancedInputValid} onClick={()=>test()}><Dices size={16}/>{busy?'Working…':'Try one roll'}</Action></section><section className="mechanic-result"><div className="section-label">ESTIMATE SUCCESS CHANCE</div><p className="hint">Repeat the current rule to see how often it succeeds.</p><Action className="full" disabled={busy||!advancedInputValid} onClick={runDistribution}>Estimate success chance</Action></section></div>

  {saved&&roll&&<section className="mechanic-result" aria-label="Check result">
   <div className="section-label">{saved.mechanic.name}</div><h3>{roll.success?'SUCCESS':'FAILURE'} · {roll.score}</h3>
    <div className="plain-language-result"><b>In plain language</b><p>{plainResultSummary}</p><small>This one seeded roll is an example, not the overall chance. Choose Estimate success chance to see how often the mechanic succeeds.</small></div>
   <details><summary>Detailed roll breakdown</summary>
    <div className="property-line"><span>Rolled</span><b>{(attacker?.original??roll.rolls).join(', ')}</b></div>
    {saved.mechanic.rerollOnes&&<div className="property-line"><span>After rerolls</span><b>{attacker?.after_face_rerolls?.join(', ')}</b></div>}
    {saved.mechanic.explodeMax&&<div className="property-line"><span>Extra dice</span><b>{attacker?.explosion_bonus?.filter(n=>n>0).join(', ')||'None'}</b></div>}
    <div className="property-line"><span>Kept</span><b>{roll.kept.join(', ')||'None'}</b></div><div className="property-line"><span>Modifier</span><b>{saved.run.commands[0].spec.modifier}</b></div>
    {defender?<><div className="property-line"><span>Opponent dice</span><b>{defender.rolls.join(', ')}</b></div><div className="property-line"><span>Opponent score</span><b>{defender.score}</b></div></>:<div className="property-line"><span>Goal</span><b>{saved.mechanic.mode==='count_successes'?'≥':saved.mechanic.goal} {saved.run.commands[0].spec.target.value}</b></div>}
    {saved.bindingAudit&&<div className="binding-audit" aria-label="Stat contributions"><p className="hint">Fixed modifier: {saved.mechanic.modifier}</p>{saved.bindingAudit.contributions.map((c,i)=><p className="hint" key={i}>{c.sourceName} / {c.statName}: ({c.base} base + {c.equipment} equipment) × {c.multiplier} = {c.amount} → {{modifier:'result modifier',target:'target number',count:'dice count',defenderModifier:'opponent modifier'}[c.applyTo]}</p>)}</div>}
    {roll.audit.advanced&&<details><summary>Advanced outcome audit</summary><AdvancedAuditView audit={roll.audit.advanced}/></details>}
    <p className="hint">Seed {saved.run.seed} · Board: {saved.input.board.name}</p>
   </details>
   <div className="button-pair"><Action className="mechanic-result-icon-action" ariaLabel="Repeat saved test" title="Repeat saved test" disabled={busy} onClick={()=>test(saved)}><RotateCcw size={18}/></Action><Action className="mechanic-result-icon-action" ariaLabel="Export test run" title="Export test run" onClick={()=>downloadRun(saved)}><Download size={18}/></Action><AccountSaveAction compactIconOnly itemType="check_run" name={`${saved.mechanic.name} · test ${saved.run.seed}`} payload={saved as unknown as Record<string,unknown>}/></div>
  </section>}
   {distribution&&<section className="mechanic-result" aria-label="Dice distribution"><div className="section-label">ESTIMATED ODDS</div>{distributionRule&&<p className="hint">Computed for {distributionRule}.</p>}<DistributionView result={distribution} exactSuccessRate={distributionExactRate}/></section>}
   <details className="mechanic-test-settings"><summary>Test settings · seed and sample size</summary><NumberField label="Random seed" value={seed} min={0} max={2147483647} onChange={value=>{setSeed(value);invalidateEstimate();}}/><p className="hint">The same seed and settings reproduce the same sample. Changing it does not change the underlying odds.</p><NumberField label="Distribution trials" value={distributionTrials} min={1} max={2000} onChange={value=>{setDistributionTrials(value);invalidateEstimate();}}/><p className="hint">More trials make the estimate steadier. One roll can pass or fail, but cannot measure the long-run chance.</p></details>
  <p className="hint">Checks use saved profiles or live units and their equipment bonuses.</p>
   </div><div className="authoring-actions">{message&&<p className="hint" role="status">{message}</p>}<FormError message={error} attempt={saveAttempt}/>  <div className="button-pair"><Action disabled={busy||!advancedInputValid} onClick={save}><Save size={14}/>{accountConfigured?'Save mechanic to account':'Save mechanic in this browser'}</Action><Action disabled={busy} onClick={()=>{const fresh=defaultMechanic();setMechanic(fresh);setAdvancedEnabled(false);setAdvancedInputValid(true);setSandboxState({actor:Object.fromEntries(actorStatNames.map(stat=>[stat.id,stat.value])),target:Object.fromEntries(targetStatNames.map(stat=>[stat.id,stat.value]))});setElapsedTicks(0);invalidateEstimate();}}>New mechanic</Action></div>
  <Action className="full" disabled={busy} onClick={duplicate}>Duplicate mechanic</Action>
</div></AuthoringDialog>}
 </>;
}

function AdvancedAuditView({ audit }: { audit: Record<string, unknown> }) {
 const ruleResults=Array.isArray(audit.ruleResults)?audit.ruleResults as Array<{name?:string;applied?:boolean;reason?:string}>:[];
 const modifierResults=Array.isArray(audit.modifierResults)?audit.modifierResults as Array<{name?:string;applied?:boolean;reason?:string}>:[];
 const steps=Array.isArray(audit.steps)?audit.steps:[];
 return <section className="mechanic-result" aria-label="Advanced outcome audit"><div className="section-label">ADVANCED OUTCOME AUDIT</div>{audit.critical !== undefined&&<div className="property-line"><span>Critical</span><b>{String(audit.critical)}</b></div>}{audit.tie !== undefined&&<div className="property-line"><span>Tie</span><b>{String(audit.tie)}</b></div>}{modifierResults.length>0&&<div><div className="section-label">MODIFIER STATUS</div>{modifierResults.map((item,index)=><p className="hint" key={index}><b>{item.name??`Modifier ${index+1}`}</b> · {item.applied?'Applied':'Skipped'}{item.reason?` · ${item.reason}`:''}</p>)}</div>}{steps.length>0&&<div><div className="section-label">EXPLAINED STEPS</div>{steps.map((step,index)=><p className="hint" key={index}>{typeof step==='string'?step:String(JSON.stringify(step))}</p>)}</div>}{ruleResults.length>0&&<div><div className="section-label">RULE STATUS</div>{ruleResults.map((rule,index)=><p className="hint" key={index}><b>{rule.name??`Rule ${index+1}`}</b> · {rule.applied?'Applied':'Skipped'}{rule.reason?` · ${rule.reason}`:''}</p>)}</div>}{audit.stateBefore !== undefined&&<ReadableState heading="State before" value={audit.stateBefore}/>} {audit.stateAfter !== undefined&&<ReadableState heading="Outcome values" value={audit.stateAfter}/>} {audit.statuses !== undefined&&<ReadableStatuses value={audit.statuses}/>}</section>;
}

function ReadableState({ heading, value }: { heading: string; value: unknown }) {
 const state=value&&typeof value==='object'?value as Record<string, unknown>:{};
 return <div><div className="section-label">{heading.toUpperCase()}</div>{(['actor','target'] as const).map(side=>{const values=state[side]&&typeof state[side]==='object'?state[side] as Record<string, unknown>:{};return <div key={side}><p className="hint">{side[0].toUpperCase()+side.slice(1)}</p>{Object.entries(values).map(([key,next])=><div className="property-line" key={`${side}-${key}`}><span>{key}</span><b>{String(next)}</b></div>)}</div>;})}</div>;
}

function ReadableStatuses({ value }: { value: unknown }) {
 const statuses=value&&typeof value==='object'?value as Record<string, unknown>:{};
 return <div><div className="section-label">STATUSES</div>{(['actor','target'] as const).map(side=>{const values=statuses[side]&&typeof statuses[side]==='object'?statuses[side] as Record<string, unknown>:{};return Object.entries(values).map(([key,status])=>{const record=status&&typeof status==='object'?status as Record<string, unknown>:{};return <div className="property-line" key={`${side}-${key}`}><span>{side} · {key}</span><b>{String(record.stacks??0)} stacks · {record.remaining===null?'unlimited':`${String(record.remaining)} ticks`}</b></div>;});})}</div>;
}

function exactSingleDieSuccessRate(mechanic:Mechanic):number|null {
  if(mechanic.mode!=='sum'||mechanic.count!==1||mechanic.goal==='opposed'||mechanic.rerollOnes||mechanic.explodeMax||mechanic.bindings?.length||mechanic.advanced&&Object.values(mechanic.advanced).some(Boolean))return null;
 const natural=Boolean(mechanic.autoFailLowest||mechanic.autoPassHighest);
 let successes=0;
 for(let face=1;face<=mechanic.sides;face+=1){
  const passed=natural&&mechanic.autoFailLowest&&face===1?false:natural&&mechanic.autoPassHighest&&face===mechanic.sides?true:compareNumber(face+mechanic.modifier,mechanic.goal,mechanic.target);
  if(passed)successes+=1;
 }
 return successes/mechanic.sides;
}

function estimateRuleSnapshot(mechanic:Mechanic,seed:number,trials:number):string{
 const mode=mechanic.mode==='keep_highest'?'keep highest · ':mechanic.mode==='keep_lowest'?'keep lowest · ':'';
 return `${mode}${describeMechanic(mechanic)} · seed ${seed} · ${trials} runs`;
}

function describeMechanic(mechanic:Mechanic):string{
 const dice=`${mechanic.count}d${mechanic.sides}`;
 const goal=mechanic.goal==='opposed'?`against ${mechanic.defenderCount}d${mechanic.defenderSides}`:mechanic.mode==='count_successes'?`each die ≥ ${mechanic.poolThreshold}; need ${mechanic.target} successes`:`${mechanic.goal} ${mechanic.target}`;
 const fixed=mechanic.mode==='count_successes'||mechanic.modifier===0?'':` ${mechanic.modifier>0?'+':'−'} ${Math.abs(mechanic.modifier)}`;
 const modifiers=mechanic.advanced?.modifiers?.filter(item=>item.enabled).length??0;
 const chance=exactSingleDieSuccessRate(mechanic);
 return `${dice}${fixed} ${goal}${modifiers?` · ${modifiers} active custom modifier${modifiers===1?'':'s'}`:''}${chance===null?'':` · exact chance ${(chance*100).toFixed(1)}%`}`;
}

function hasOtherAdvancedOptions(mechanic:Mechanic):boolean{
 const advanced=mechanic.advanced;
 return Boolean(advanced&&Object.entries(advanced).some(([key,value])=>key!=='modifiers'&&value!==undefined));
}

function compareNumber(score:number,op:Comparison,target:number):boolean {
 return op==='>='?score>=target:op==='>'?score>target:op==='<='?score<=target:op==='<'?score<target:op==='=='?score===target:score!==target;
}

function explainCheckResult(mechanic:Mechanic,roll:CheckResult,defender:{score:number;rolls:number[]}|undefined,spec:unknown):string {
 const natural=(spec&&typeof spec==='object'?(spec as {natural?:{fail?:number;success?:number}}).natural:undefined);
 const audit=roll.audit as Record<string,unknown>,advanced=audit.advanced&&typeof audit.advanced==='object'?audit.advanced as Record<string,unknown>:undefined;
 const original=Array.isArray(audit.original)?audit.original:Array.isArray(advanced?.original)?advanced.original:undefined;
 const face=original?.[0];
 if(advanced?.naturalOverride==='automatic failure'||(natural?.fail!==undefined&&face===natural.fail))return `The natural ${face} is set to fail automatically, so this check fails regardless of its total.`;
 if(advanced?.naturalOverride==='automatic success'||(natural?.success!==undefined&&face===natural.success))return `The natural ${face} is set to pass automatically, so this check succeeds regardless of its total.`;
 if(mechanic.mode==='count_successes')return `The dice produced ${roll.score} successes; this check needs ${mechanic.target}. It ${roll.success?'passes':'does not pass'}.`;
 if(defender)return `Your score is ${roll.score}; the opponent's score is ${defender.score}. ${roll.success?'You win this opposed check.':'You do not win this opposed check.'}${roll.score===defender.score?` The tie goes to the ${mechanic.ties==='attacker'?'acting unit':'opponent'}.`:''}`;
 const goal=mechanic.goal==='>='?`at least ${mechanic.target}`:mechanic.goal==='>'?`more than ${mechanic.target}`:mechanic.goal==='<='?`at most ${mechanic.target}`:mechanic.goal==='<'?`less than ${mechanic.target}`:mechanic.goal==='=='?`exactly ${mechanic.target}`:`anything except ${mechanic.target}`;
 return `Your total is ${roll.score}. The target is ${goal}, so this check ${roll.success?'passes':'does not pass'}.`;
}

function DistributionView({ result,exactSuccessRate }: { result: DistributionResult; exactSuccessRate:number|null }) {
 const entries=Object.entries(result.histogram).sort((a,b)=>Number(b[1])-Number(a[1])||Number(a[0])-Number(b[0]));
 const shown=entries.slice(0,12),omitted=entries.length-shown.length;
 const standardDeviation=Math.sqrt(entries.reduce((sum,[score,count])=>sum+(Number(score)-result.meanScore)**2*Number(count),0)/result.trials);
 const common=entries[0];
 return <div className="distribution-summary" aria-label="Dice distribution result" role="status">
  <div className="section-label">WHAT THESE RUNS SUGGEST</div>
  <p><b>Success chance (estimate): {(result.successRate*100).toFixed(1)}%</b> — {result.successes} of {result.trials} runs passed.</p>
  {exactSuccessRate!==null&&<p><b>Exact chance for this simple one-die check: {(exactSuccessRate*100).toFixed(1)}%.</b> The sample can land a little above or below that.</p>}
  <div className="distribution-metrics"><div><small>Average score (expected result)</small><b>{result.meanScore.toFixed(1)}</b></div>{common&&<div><small>Most common score (mode)</small><b>{common[0]} · {common[1]} runs</b></div>}<div><small>Typical score spread</small><b>about ±{standardDeviation.toFixed(1)}</b></div>{result.criticalCount>0&&<div><small>Critical outcomes</small><b>{result.criticalCount} · {(result.criticalCount/result.trials*100).toFixed(1)}%</b></div>}</div>
  <p className="hint">Average is the mean across all runs. The mode is the single score seen most often. “±” is standard deviation: a rough measure of how spread out scores are, not a guaranteed minimum or maximum.</p>
  <details className="distribution-score-list"><summary>Most common results ({entries.length} distinct scores)</summary>
   <table className="compact-table"><thead><tr><th>Score</th><th>Runs</th><th>Share</th></tr></thead><tbody>{shown.map(([score,count])=><tr key={score}><td>{score}</td><td>{count}</td><td>{(Number(count)/result.trials*100).toFixed(1)}%</td></tr>)}</tbody></table>
   {omitted>0&&<small className="hint">Showing the 12 most common scores; {omitted} less-common score values omitted.</small>}
  </details>
 </div>;
}
