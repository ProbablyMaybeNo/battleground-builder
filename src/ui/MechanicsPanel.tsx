/** The Mechanics workspace: the list, the definition and its live result, with what uses each mechanic. */
import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowRight,Copy,Plus,Save,Target,Trash2,X} from 'lucide-react';
import AccountSaveAction from '../account/AccountSaveAction';
import SavedItemsList from '../account/SavedItemsList';
import {saveAccountItem,type SavedItem} from '../account/cloudSaves';
import {accountConfigured} from '../account/supabase';
import type {SandboxState} from '../simulation/advancedTypes';
import {validateAdvanced} from '../simulation/advancedValidation';
import {simulationInput} from '../simulation/boardAdapter';
import {profileStatBonuses,type ContentDocument} from '../simulation/content';
import {readContent} from '../simulation/contentStorage';
import {hasAdvancedRules} from '../simulation/exactOdds';
import {CHECK_NAMES,duplicateMechanic,mechanicDependants,mechanicMeta,summariseMechanic,type CheckSlot,type Dependant,type DependencySources} from '../simulation/mechanicInsight';
import {defaultMechanic,mechanicSpec,simulationRequest,type CheckRun,type DistributionResult,type Mechanic} from '../simulation/mechanics';
import {resolveStatBindings,type CheckContext,type StatSource} from '../simulation/statBindings';
import {deleteMechanic,readRecords,saveRecord,type SavedRun} from '../simulation/storage';
import {useBattle} from '../state/battle';
import {useBattleChecks} from '../state/battleChecks';
import {useEditor} from '../state/editor';
import {holdForLeave,setLeaveGuard} from '../state/leaveGuard';
import {useLibraryNav} from '../state/libraryNav';
import {useMechanicsNav} from '../state/mechanicsNav';
import {useRulesPacks} from '../state/rulesPacks';
import {Button,Dialog,Field,InlineMessage,ListRow,Panel} from './components';
import {showLibraryStats} from './ContentPanel';
import FormError from './FormError';
import {stripPaths} from './library/validation';
import {DefinitionForm} from './mechanics/DefinitionForm';
import {readDependencySources} from './mechanics/dependencies';
import {LiveResult,type Estimate} from './mechanics/LiveResult';
import {CheckResultCard,exactSingleDieSuccessRate} from './mechanics/results';
import {RulesPackSections} from './RulesPackSections';
import {goToWorkspace,workspaceHotkey} from './shell/navigate';

/** `at` is the id the editor belongs to in the URL; a new mechanic has none yet. `session` changes whenever the form must reset. */
interface Draft{at:string|null;session:number;mechanic:Mechanic;original:Mechanic|null;advancedEnabled:boolean;fromPack?:ContentDocument}

let sessions=0;
const hasOtherAdvancedOptions=(mechanic:Mechanic)=>hasAdvancedRules({...mechanic,advanced:{...mechanic.advanced,modifiers:undefined}});
const opened=(mechanic:Mechanic):Draft=>({at:mechanic.id,session:++sessions,mechanic:structuredClone(mechanic),original:structuredClone(mechanic),advancedEnabled:hasOtherAdvancedOptions(mechanic)});
const fresh=(mechanic:Mechanic=defaultMechanic()):Draft=>({at:null,session:++sessions,mechanic,original:null,advancedEnabled:false});
const isDirty=(draft:Draft|null)=>Boolean(draft&&(!draft.original||JSON.stringify(draft.mechanic)!==JSON.stringify(draft.original)));

/** The draft set aside while the user creates a stat in the Library. */
let pendingMechanicDraft:{draft:Draft;seed:number;trials:number}|null=null;
let handledPackCheck:unknown=null;
let searchQuery='';

export default function MechanicsPanel(){
 const returning=useRef(pendingMechanicDraft).current;
 const mechanicId=useMechanicsNav(s=>s.mechanicId);
 const board=useEditor(s=>s.board);
 const battle=useBattle(s=>s.active?s.setup:null);
 const packCheck=useRulesPacks(s=>s.testCheck);
 const hasPacks=useRulesPacks(s=>s.packs.length>0);
 const checks=useBattleChecks(s=>s.checks);
 const [content,setContent]=useState<ContentDocument|null>(null),[actorChoice,setActorChoice]=useState(''),[targetChoice,setTargetChoice]=useState('');
 const [library,setLibrary]=useState<Mechanic[]>([]),[loaded,setLoaded]=useState(false);
 const libraryRef=useRef(library);
 const [sources,setSources]=useState<Omit<DependencySources,'battleChecks'>|null>(null);
 const [draft,setDraft]=useState<Draft|null>(returning?.draft??null);
 const [seed,setSeed]=useState(returning?.seed??42),[trials,setTrials]=useState(returning?.trials??1000);
 const [advancedInputValid,setAdvancedInputValid]=useState(true),[sandboxState,setSandboxState]=useState<SandboxState>({actor:{},target:{}}),[elapsedTicks,setElapsedTicks]=useState(0);
 const [estimate,setEstimate]=useState<Estimate|null>(null),[saved,setSaved]=useState<SavedRun|null>(null);
 const [query,setQuery]=useState(searchQuery);
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState(''),[saveAttempt,setSaveAttempt]=useState(0);
 const [pending,setPending]=useState<{proceed:()=>void}|null>(null);
 const [deleting,setDeleting]=useState<Mechanic|null>(null),[refusal,setRefusal]=useState<{mechanic:Mechanic;dependants:Dependant[]}|null>(null),[using,setUsing]=useState<Mechanic|null>(null);
 const root=useRef<HTMLElement>(null),handoff=useRef(false);

 const active=draft&&draft.at===mechanicId?draft:null;
 const mechanic=active?.mechanic??null;
 const dirty=isDirty(active);
 const dirtyRef=useRef(dirty);dirtyRef.current=dirty&&!handoff.current;
 const record=active?.original&&active.at?library.find(item=>item.id===active.at)??null:null;

 const keepLibrary=(next:Mechanic[])=>{libraryRef.current=next;setLibrary(next);};
 const focusSoon=(selector:string)=>requestAnimationFrame(()=>root.current?.querySelector<HTMLElement>(selector)?.focus());
 /** Runs `run` now, or after the user has answered the unsaved-changes prompt. */
 const whenClean=(run:()=>void)=>{if(!holdForLeave(run))run();};
 const switchTo=(next:Draft|null,id:string|null,after?:()=>void)=>whenClean(()=>{dirtyRef.current=false;setDraft(next);setError('');setMessage('');useMechanicsNav.getState().show(id);after?.();});

 useEffect(()=>setLeaveGuard(proceed=>{if(!dirtyRef.current)return false;setPending({proceed});return true;}),[]);
 useEffect(()=>{if(!returning)return;pendingMechanicDraft=null;sessionStorage.removeItem('bgb:return-to-mechanic');useMechanicsNav.getState().show(returning.draft.at,true);},[]);
 useEffect(()=>{let live=true;
  readContent().then(value=>{if(live)setContent(value);}).catch(reason=>{if(live)setError(stripPaths((reason as Error).message));});
  readDependencySources().then(value=>{if(live)setSources(value);}).catch(()=>{});
  Promise.all([readRecords<Mechanic>('mechanics'),readRecords<SavedRun>('runs')]).then(([mechanics,runs])=>{if(!live)return;keepLibrary(mechanics);setSaved(runs.sort((a,b)=>b.createdAt.localeCompare(a.createdAt))[0]??null);setLoaded(true);}).catch(reason=>{if(live)setError((reason as Error).message);});
  return()=>{live=false;};},[]);
 // The address decides which mechanic is open. An unknown or deleted id falls back to the list.
 useEffect(()=>{
  if(!loaded)return;
  const found=mechanicId?libraryRef.current.find(item=>item.id===mechanicId):undefined;
  setDraft(current=>current&&current.at===mechanicId?current:found?opened(found):null);
  if(mechanicId&&!found&&draft?.at!==mechanicId)useMechanicsNav.getState().show(null,true);
 },[loaded,mechanicId]);
 useEffect(()=>{setAdvancedInputValid(true);},[active?.session]);
 useEffect(()=>{
  if(!loaded||!packCheck||handledPackCheck===packCheck)return;
  handledPackCheck=packCheck;
  const copy=structuredClone(packCheck.mechanic);
  switchTo({...opened(copy),at:null,fromPack:packCheck.pack.library},null,()=>setMessage(`Testing ${copy.name} from ${packCheck.pack.name}. Save it to keep it in this browser.`));
 },[packCheck,loaded]);
 useEffect(()=>{
  const restore=(event:Event)=>{const item=(event as CustomEvent<SavedItem>).detail;if(!item||!['mechanic','check_run'].includes(item.itemType)||Array.isArray(item.payload))return;void(async()=>{try{if(item.itemType==='mechanic')await saveRecord('mechanics',item.payload as unknown as Mechanic);else{await saveRecord('runs',item.payload as unknown as SavedRun);setSaved(item.payload as unknown as SavedRun);}keepLibrary(await readRecords<Mechanic>('mechanics'));if(item.itemType==='mechanic'&&!dirtyRef.current){const next=item.payload as unknown as Mechanic;setDraft(opened(next));useMechanicsNav.getState().show(next.id);}setMessage(`Loaded ${item.name} into this session.`);}catch(reason){setError((reason as Error).message);}})();};
  window.addEventListener('bgb:restore-account-item',restore);return()=>window.removeEventListener('bgb:restore-account-item',restore);
 },[]);

 const checkContent=battle?.content??active?.fromPack??content;
 const statSources=useMemo(()=>{
  if(!checkContent)return [];
  const statNames=Object.fromEntries(checkContent.stats.map(s=>[s.id,s.name]));
  const templates:StatSource[]=checkContent.profiles.map(p=>({id:'profile:'+p.id,name:'Template · '+p.name,stats:p.stats,bonuses:{},statNames}));
  const live:StatSource[]=battle?.units.map((u,i)=>({id:'unit:'+u.id,name:`Live · ${checkContent.teams.find(t=>t.id===u.teamId)?.name??'Team'} · ${u.profileSnapshot.name} ${i+1}`,stats:u.stats,bonuses:{},statNames}))??[];
  return [...live,...templates];
 },[checkContent,battle]);
 const actorId=statSources.some(s=>s.id===actorChoice)?actorChoice:statSources[0]?.id??'',targetId=statSources.some(s=>s.id===targetChoice)?targetChoice:statSources[1]?.id??statSources[0]?.id??'';
 const sourceContext=(id:string):StatSource|undefined=>{
  const source=statSources.find(s=>s.id===id);if(!source||!checkContent)return undefined;
  const profileId=id.startsWith('unit:')?battle?.units.find(u=>u.id===id.slice(5))?.profileId:id.slice(8);
  const profile=checkContent.profiles.find(p=>p.id===profileId);
  return {...source,bonuses:profile?profileStatBonuses(checkContent,profile):{}};
 };
 const checkContext:CheckContext={actor:sourceContext(actorId),target:sourceContext(targetId)};
 const actorSource=statSources.find(source=>source.id===actorId),targetSource=statSources.find(source=>source.id===targetId);
 const actorStats=useMemo(()=>checkContent?.stats.map(stat=>({id:stat.id,name:stat.name,value:actorSource?.stats[stat.id]??stat.min}))??[],[checkContent,actorSource]);
 const targetStats=useMemo(()=>checkContent?.stats.map(stat=>({id:stat.id,name:stat.name,value:targetSource?.stats[stat.id]??stat.min}))??[],[checkContent,targetSource]);
 useEffect(()=>{if(!checkContent)return;setSandboxState(previous=>({...previous,actor:Object.fromEntries(checkContent.stats.map(stat=>[stat.id,actorSource?.stats[stat.id]??stat.min]))}));},[checkContent,actorSource]);
 useEffect(()=>{if(!checkContent)return;setSandboxState(previous=>({...previous,target:Object.fromEntries(checkContent.stats.map(stat=>[stat.id,targetSource?.stats[stat.id]??stat.min]))}));},[checkContent,targetSource]);

 let resolved:Mechanic|null=null,problem='';
 if(mechanic){try{resolved=resolveStatBindings(mechanic,checkContext).mechanic;}catch(reason){problem=(reason as Error).message;}}
 const signature=JSON.stringify([resolved&&{...resolved,id:'',name:''},seed,trials,sandboxState,elapsedTicks]);
 const usingStats=mechanic?.bindings?.length?`Using ${[...new Set(mechanic.bindings.map(binding=>checkContext[binding.source]?.name??'no unit'))].join(' and ')}.`:'';
 const statName=(id:string)=>checkContent?.stats.find(stat=>stat.id===id)?.name??'missing stat';

 const dependantsOf=(id:string)=>sources?mechanicDependants(id,{...sources,battleChecks:checks}):[];
 const dependants=record?dependantsOf(record.id):[];

 // An edit retires the last "saved" or "test complete" note.
 const change=(patch:Partial<Mechanic>)=>{setMessage('');setDraft(current=>current?{...current,mechanic:{...current.mechanic,...patch}}:current);};

 const test=async(repeat?:SavedRun)=>{
  if(!repeat&&!mechanic)return;
  setBusy(true);setError('');setMessage('');
  try{
   const repeatAdvanced=repeat as SavedRun & {sandboxState?:SandboxState;elapsedTicks?:number};
   const input=repeat?.input??simulationInput(board),m=repeat?.mechanic??structuredClone(mechanic!),rollSeed=repeat?.run.seed??seed;
   const bound=repeat?null:resolveStatBindings(m,checkContext);
   const originalCommand=repeat?.run.commands[0];
   const commandSandbox=repeat?(originalCommand?.sandboxState??repeatAdvanced.sandboxState):sandboxState;
   const commandTicks=repeat?(originalCommand?.elapsedTicks??repeatAdvanced.elapsedTicks):elapsedTicks;
   const run=await simulationRequest<CheckRun>('check',{input,spec:originalCommand?.spec??mechanicSpec(bound!.mechanic),seed:rollSeed,...(commandSandbox?{sandboxState:commandSandbox}:{}),...(commandTicks===undefined?{}:{elapsedTicks:commandTicks}),...(repeat?{expectedEngineHash:repeat.run.engine.source_hash}:{})});
   const result:SavedRun & {sandboxState?:SandboxState;elapsedTicks?:number}={id:crypto.randomUUID(),createdAt:new Date().toISOString(),mechanic:m,input,run,...(commandSandbox?{sandboxState:structuredClone(commandSandbox)}:{}),...(commandTicks===undefined?{}:{elapsedTicks:commandTicks}),...(repeat?.bindingAudit?{bindingAudit:repeat.bindingAudit}:bound?.contributions.length?{bindingAudit:{context:bound.context,contributions:bound.contributions}}:{})};
   setSaved(result);
   try{await saveRecord('runs',result);setMessage(repeat?'Test complete · repeated with the original board and seed.':'Test complete · result kept in this browser session. Save it to your account separately to keep it online.');}
   catch(reason){setError((reason as Error).message);}
  }catch(reason){setError((reason as Error).message);}finally{setBusy(false);}
 };
 const runEstimate=async()=>{
  if(!mechanic||!active)return;
  const session=active.session,asked=signature;
  setBusy(true);setError('');setEstimate(null);
  try{const bound=resolveStatBindings(mechanic,checkContext);const result=await simulationRequest<DistributionResult>('distribution',{input:simulationInput(board),spec:mechanicSpec(bound.mechanic),seed,trials:Math.min(2000,Math.max(1,trials)),sandboxState,elapsedTicks});setEstimate({session,signature:asked,result,exactRate:exactSingleDieSuccessRate(bound.mechanic)});}
  catch(reason){setError((reason as Error).message);}finally{setBusy(false);}
 };

 /** `leaving` is set when the save answers the prompt: the pending move decides where to go next. */
 const save=async(leaving?:()=>void)=>{
  if(!active)return;
  const next=structuredClone(active.mechanic);
  setSaveAttempt(value=>value+1);setError('');setMessage('');setBusy(true);let onlineSaved=false;
  try{
   if(!next.name.trim())throw new Error('Enter a mechanic name before saving.');
   if(!advancedInputValid)throw new Error('Fix the custom numeric faces before saving.');
   if(next.advanced)validateAdvanced(next.advanced,checkContent?.stats.map(stat=>stat.id));
   mechanicSpec(resolveStatBindings(next,checkContext).mechanic);
   if(accountConfigured){await saveAccountItem({itemType:'mechanic',name:next.name,payload:next as unknown as Record<string,unknown>});onlineSaved=true;}
   await saveRecord('mechanics',next);
   keepLibrary(await readRecords<Mechanic>('mechanics'));
   dirtyRef.current=false;
   setDraft({...active,at:next.id,mechanic:next,original:structuredClone(next),fromPack:active.fromPack});
   setMessage(accountConfigured?'Mechanic saved to your account and ready for Battle in this browser.':'Mechanic saved in this browser only.');
   if(leaving)leaving();else useMechanicsNav.getState().show(next.id,true);
  }catch(reason){
   const detail=stripPaths((reason as Error).message);
   setError(onlineSaved?`Saved to your account, but could not add it to this browser's Battle library: ${detail}`:detail);
   if(accountConfigured&&/subscription|sign in/i.test(detail))window.dispatchEvent(new CustomEvent('bgb:open-account',{detail}));
  }finally{setBusy(false);}
 };
 const discard=()=>{dirtyRef.current=false;setDraft(current=>current?.original?{...current,mechanic:structuredClone(current.original),session:++sessions,advancedEnabled:hasOtherAdvancedOptions(current.original)}:null);setError('');};
 const cancel=()=>{const wasNew=!active?.original;discard();setMessage('');if(wasNew)focusSoon('.mech-new');};
 const startNew=()=>switchTo(fresh(),null,()=>focusSoon('[data-field="name"]'));
 const duplicate=(id:string)=>whenClean(()=>{void(async()=>{
  const source=libraryRef.current.find(item=>item.id===id);if(!source)return;
  setBusy(true);setError('');
  try{
   const copy=duplicateMechanic(source,libraryRef.current);
   await saveRecord('mechanics',copy);keepLibrary(await readRecords<Mechanic>('mechanics'));
   dirtyRef.current=false;setDraft(opened(copy));useMechanicsNav.getState().show(copy.id);setMessage(`${copy.name} created. It is independent of the original.`);
  }catch(reason){setError((reason as Error).message);}finally{setBusy(false);}
 })();});
 /** Dependants are read again at the moment of deleting, never trusted from the screen. */
 const checkDependants=async(target:Mechanic)=>{
  const next=await readDependencySources();setSources(next);
  return mechanicDependants(target.id,{...next,battleChecks:useBattleChecks.getState().checks});
 };
 const askDelete=async(target:Mechanic)=>{
  setError('');setMessage('');
  try{const found=await checkDependants(target);if(found.length)setRefusal({mechanic:target,dependants:found});else setDeleting(target);}
  catch(reason){setError(`Not deleted: what uses this mechanic could not be checked. ${stripPaths((reason as Error).message)}`);}
 };
 const confirmDelete=async()=>{
  const target=deleting;if(!target)return;
  setDeleting(null);
  try{
   const found=await checkDependants(target);if(found.length){setRefusal({mechanic:target,dependants:found});return;}
   await deleteMechanic(target.id);keepLibrary(await readRecords<Mechanic>('mechanics'));
   dirtyRef.current=false;setDraft(null);useMechanicsNav.getState().show(null,true);setMessage(`${target.name} deleted.`);focusSoon('.mech-new');
  }catch(reason){setError((reason as Error).message);}
 };
 const createStatInLibrary=()=>{
  if(!active)return;
  pendingMechanicDraft={draft:structuredClone(active),seed,trials};
  sessionStorage.setItem('bgb:return-to-mechanic','1');
  showLibraryStats(active.mechanic.name);
  // The draft is kept, so this is the one way out that does not ask about it.
  handoff.current=true;dirtyRef.current=false;
  goToWorkspace('library');
 };
 const openDependant=(dependant:Dependant)=>{
  setRefusal(null);
  if(dependant.kind==='equipment')useLibraryNav.getState().show('equipment',dependant.entryId);
  else if(dependant.kind!=='battle-choice')useLibraryNav.getState().show('game-system');
  goToWorkspace(dependant.kind==='battle-choice'?'battle':'library');
 };
 const useAs=(slot:CheckSlot)=>{const target=using;setUsing(null);if(!target)return;useBattleChecks.getState().choose(slot,target.id);goToWorkspace('battle');};
 const close=()=>{goToWorkspace('board');if(useEditor.getState().workspace==='board')document.querySelector<HTMLButtonElement>('[data-workspace-tab="board"]')?.focus({preventScroll:true});};

 const search=query.trim().toLocaleLowerCase();
 const sorted=useMemo(()=>[...library].sort((a,b)=>a.name.localeCompare(b.name)),[library]);
 const visible=sorted.filter(item=>item.name.toLocaleLowerCase().includes(search));
 const saveLabel=accountConfigured?'Save mechanic to account':'Save mechanic';
 const dependantList=(list:Dependant[])=><ul className="mech-dependants">{list.map(item=><li key={item.key}>
  <Button variant="tertiary" onClick={()=>openDependant(item)}>{item.label}<ArrowRight size={14} aria-hidden="true"/></Button>
  <small>{item.detail}</small>
  {item.kind==='battle-choice'&&<Button onClick={()=>{useBattleChecks.getState().clear(item.slot);setRefusal(null);}}>Remove {CHECK_NAMES[item.slot].toLowerCase()} choice</Button>}
 </li>)}</ul>;

 return <aside ref={root} id="workspace-panel-mechanics" aria-label="Mechanics lab" className="side-panel panel workspace-mechanics lib mech"
  onKeyDown={event=>{
   if(event.key!=='Escape'||(event.target as HTMLElement).closest('dialog'))return;
   event.stopPropagation();
   if(event.repeat)return;
   // A dirty editor asks first. Left alone, this same key press would then cancel the prompt.
   if(holdForLeave(close))event.preventDefault();else close();
  }}>
  <header className="lib-header">
   <span className="ui-hotkey" aria-hidden="true">{workspaceHotkey.mechanics}</span>
   <div className="lib-title"><h2>Mechanics</h2><p>Dice checks your rules use. Test them here before a battle.</p></div>
   <Button variant="tertiary" className="lib-close" aria-label="Close Mechanics lab" onClick={close}><X size={18} aria-hidden="true"/></Button>
  </header>
  <div className="lib-body mech-body">
   <Panel title="Mechanics" variant="nav" count={loaded?library.length:''} className="mech-list">
    <Button className="mech-new full" disabled={!loaded||busy} onClick={startNew}><Plus size={14} aria-hidden="true"/>New mechanic</Button>
    <Field label="Search mechanics" type="search" placeholder="Search by name" value={query} onChange={event=>{searchQuery=event.target.value;setQuery(event.target.value);}}/>
    <div className="lib-scroll">
     <div role="group" aria-label="Mechanics in this browser">
      {!loaded?<p role="status">Loading mechanics…</p>:visible.length===0?<p className="lib-help" role="status">{library.length?'No matches. Clear the search to see all mechanics.':'No mechanics yet.'}</p>:
       visible.map(item=>{const uses=dependantsOf(item.id).length;return <ListRow key={item.id} aria-label={item.name} title={item.name} meta={mechanicMeta(item)} trailing={sources?<small>{uses?`used ${uses}`:'unused'}</small>:undefined} selected={item.id===mechanicId} onClick={()=>{if(item.id!==mechanicId||!active)switchTo(opened(item),item.id);}}/>;})}
     </div>
     <p className="lib-help">These are available for Battle here. {accountConfigured?'Save a mechanic to your account to open it on another device.':'This local build keeps mechanics in this browser.'}</p>
     {hasPacks&&<section className="mech-packs" aria-label="From rules packs"><h4>From rules packs</h4><RulesPackSections area="mechanics"/></section>}
     <SavedItemsList types={['mechanic','check_run']} title="Saved mechanics and tests"/>
    </div>
   </Panel>
   <div className="mech-main">
    {active&&mechanic&&<header className="mech-heading">
     <div className="mech-heading-row">
      <h3>{mechanic.name.trim()||'Unnamed mechanic'}</h3>
      <Button disabled={!record||busy} onClick={()=>whenClean(()=>setUsing(libraryRef.current.find(item=>item.id===record!.id)??record))}><Target size={14} aria-hidden="true"/>Use as attack check…</Button>
      <Button disabled={!record||busy} onClick={()=>duplicate(record!.id)}><Copy size={14} aria-hidden="true"/>Duplicate</Button>
      <Button variant="danger" disabled={!record||busy} onClick={()=>void askDelete(record!)}><Trash2 size={14} aria-hidden="true"/>Delete</Button>
      {record&&accountConfigured&&<AccountSaveAction label="Save another copy to account" itemType="mechanic" name={record.name} payload={record as unknown as Record<string,unknown>}/>}
     </div>
     <div className="mech-sentence" role="group" aria-label="Mechanic summary">{summariseMechanic(mechanic,statName)}</div>
     <section className="mech-used" aria-label="Used in">
      <h4>Used in</h4>
      {!record?<p className="lib-help">Not used yet. Save it before duplicating, deleting or using it.</p>:!sources?<p className="lib-help">○ Checking…</p>:dependants.length?dependantList(dependants):<p className="lib-help">Not used yet</p>}
     </section>
    </header>}
    <div className="mech-panes">
     <Panel title="Definition" className="mech-pane">
      <div className="lib-scroll">
       {active&&mechanic?<DefinitionForm key={active.session} mechanic={mechanic} change={change}
         advancedEnabled={active.advancedEnabled} onAdvancedEnabled={enabled=>{setDraft(current=>current?{...current,advancedEnabled:enabled}:current);setAdvancedInputValid(true);}} onValidity={setAdvancedInputValid}
         sandboxState={sandboxState} onSandbox={setSandboxState} elapsedTicks={elapsedTicks} onElapsedTicks={setElapsedTicks}
         actorStats={actorStats} targetStats={targetStats} statDefinitions={checkContent?.stats??[]} sources={statSources} actorId={actorId} targetId={targetId} onActor={setActorChoice} onTarget={setTargetChoice}
         onCreateStat={createStatInLibrary}
         onLoadReference={reference=>switchTo({...fresh({...structuredClone(reference),id:crypto.randomUUID(),name:`${reference.name} copy`}),advancedEnabled:true},null,()=>setMessage('Independent reference mechanic copy loaded.'))}/>
       :!loaded?<p role="status">Loading mechanics…</p>:library.length===0?<div className="lib-empty">
         <h3>No mechanics yet</h3>
         <p>A mechanic is a reusable dice check: what to roll, what changes it and what counts as success.</p>
         <p>Create one, see its chance, then use it as a weapon or battle check. For example: 2d6 + Strength ≥ 8.</p>
         <Button variant="primary" onClick={startNew}>Create your first mechanic</Button>
        </div>:<p className="lib-help">Select a mechanic in the list, or create a new one.</p>}
      </div>
     </Panel>
     <Panel title="Live result" className="mech-pane">
      <div className="lib-scroll">
       {active&&mechanic?<LiveResult resolved={resolved} problem={problem} using={usingStats} signature={signature} estimate={estimate?.session===active.session?estimate:null}
         saved={saved} busy={busy} blocked={!advancedInputValid} seed={seed} onSeed={setSeed} trials={trials} onTrials={setTrials}
         onRoll={()=>void test()} onRepeat={run=>void test(run)} onEstimate={()=>void runEstimate()}/>
       :<><p className="lib-help">Select a mechanic to see its chance.</p>{saved&&<><h4>Latest test run</h4><CheckResultCard saved={saved} busy={busy} onRepeat={()=>void test(saved)}/></>}</>}
      </div>
     </Panel>
    </div>
    {active?<footer className="lib-footer">
     <div className="lib-footer-status">
      {dirty&&<p className="lib-unsaved" role="status"><span aria-hidden="true">! </span>Unsaved changes</p>}
      {!advancedInputValid&&<p id="mechanic-save-reason">! Fix the highlighted fields before saving.</p>}
      {message&&<p className="lib-help" role="status">{message}</p>}
      <FormError message={error} attempt={saveAttempt}/>
     </div>
     <Button disabled={busy||(!dirty&&Boolean(active.original))} onClick={cancel}>Cancel</Button>
     <Button variant="primary" disabled={busy||!advancedInputValid} aria-describedby={!advancedInputValid ? 'mechanic-save-reason' : undefined} onClick={()=>void save()}><Save size={14} aria-hidden="true"/>{saveLabel}</Button>
    </footer>:<div className="mech-status">{message&&<InlineMessage tone="success">{message}</InlineMessage>}{error&&<InlineMessage tone="error">{error}</InlineMessage>}</div>}
   </div>
  </div>
  <Dialog open={Boolean(pending)} title={`Save changes to ${mechanic?.name.trim()||'this mechanic'}?`} onClose={()=>setPending(null)} footer={<>
   <Button variant="primary" disabled={busy||!advancedInputValid} onClick={()=>{const next=pending;setPending(null);if(next)void save(next.proceed);}}>Save</Button>
   <Button variant="danger" className="lib-danger-fill" onClick={()=>{const next=pending;setPending(null);discard();next?.proceed();}}>Discard</Button>
   <Button onClick={()=>setPending(null)}>Keep editing</Button>
  </>}><p>You have unsaved changes.</p></Dialog>
  <Dialog open={Boolean(deleting)} title={`Delete ${deleting?.name??''}?`} onClose={()=>setDeleting(null)} footer={<>
   <Button variant="danger" className="lib-danger-fill" onClick={()=>void confirmDelete()}>Delete mechanic</Button>
   <Button onClick={()=>setDeleting(null)}>Keep it</Button>
  </>}><p>This removes it from this browser, with any unsaved changes to it. Past test runs and account copies stay. It cannot be undone.</p></Dialog>
  <Dialog open={Boolean(refusal)} title={`Cannot delete ${refusal?.mechanic.name??''}`} onClose={()=>setRefusal(null)} footer={<Button onClick={()=>setRefusal(null)}>Close</Button>}>
   <p>It is still used. Change these first:</p>
   {refusal&&dependantList(refusal.dependants)}
  </Dialog>
  <Dialog open={Boolean(using)} title={`Use ${using?.name??''} in the next battle`} onClose={()=>setUsing(null)} footer={<>
   <Button variant="primary" onClick={()=>useAs('attack')}>Use as attack check</Button>
   <Button onClick={()=>useAs('hacking')}>Use as hacking check</Button>
   <Button onClick={()=>setUsing(null)}>Cancel</Button>
  </>}><p>Battle setup opens with this mechanic chosen. A battle that is already running keeps its own rules.</p></Dialog>
 </aside>;
}
