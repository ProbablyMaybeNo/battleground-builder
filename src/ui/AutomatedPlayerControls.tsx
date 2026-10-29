import {Action} from './Controls';
import {useEffect} from 'react';
import {useCombat} from '../state/combat';
import {useBattle} from '../state/battle';
import {createAutomation,defaultPlayerPolicy,type PlayerPolicy} from '../simulation/automationTypes';
import {automatedChoiceOwner,automationUnsupported} from '../simulation/automatedPlayer';
import {SHOWCASE_BRIEF} from '../simulation/showcaseBattle';
import {MOTION_MS,useBattleVisuals} from '../state/battleVisuals';
import {useReducedMotion} from './useReducedMotion';

export default function AutomatedPlayerControls(){
  const {runtime,busy,configureAutomation,stepAutomation,stopAutomation}=useCombat();
  const active=useBattle(s=>s.active);
  const animate=useBattleVisuals(state=>state.animate),reduced=useReducedMotion();
  useEffect(()=>()=>stopAutomation(),[stopAutomation]);
  const automation=runtime?.automation;
  const owner=runtime?automatedChoiceOwner(runtime):'';
  useEffect(()=>{
    if(!active||busy||runtime?.status!=='playing'||!automation||!['running','waiting'].includes(automation.status))return;
    if(!automation.teams[owner]){if(automation.status!=='waiting')configureAutomation({status:'waiting',message:`Waiting for human team ${owner}.`});return;}
    const timer=setTimeout(()=>void stepAutomation(),animate&&!reduced?Math.max(automation.delayMs,MOTION_MS+50):automation.delayMs);
    return ()=>clearTimeout(timer);
  },[active,busy,runtime,automation,owner,stepAutomation,animate,reduced]);
  if(!runtime)return null;
  const state=automation??createAutomation(runtime);
  const policyChange=(id:string,patch:Partial<PlayerPolicy>)=>configureAutomation({teams:{...state.teams,[id]:{...(state.teams[id]??defaultPlayerPolicy()),...patch}},status:'paused'});
  return <details className="automated-player-controls" open={runtime.rules.objectiveId === 'showcase-relay' ? true : undefined}>
    <summary>Automated players</summary>
    <section aria-label="Automated players" className="milestone-play">
      <p className="hint">{runtime.rules.objectiveId === 'showcase-relay' ? SHOWCASE_BRIEF : 'Policies choose from legal actions. Bind checks for morale and authored sequences before starting. Routes use a bounded search through legal movement; unsupported rules stop with an explanation.'}</p>
      {runtime.teamOrder.map(id=><fieldset key={id} disabled={busy} className="automation-team">
        <legend>{runtime.setup.content.teams.find(t=>t.id===id)?.name??id}</legend>
        <label className="field">Control <select aria-label={`${id} control`} value={state.teams[id]?'automated':'human'} onChange={e=>configureAutomation({teams:{...state.teams,[id]:e.target.value==='human'?null:defaultPlayerPolicy()},status:'paused'})}>
          <option value="human">Human</option><option value="automated">Automated</option>
        </select></label>
        {state.teams[id]&&<details><summary>Behaviour settings</summary><div className="automation-fields">
          {(['objectives','aggression','caution'] as const).map(key=><label className="field" key={key}>{key} <input className="w-14" type="number" min="0" max="20" aria-label={`${id} ${key}`} value={state.teams[id]![key]} onChange={e=>policyChange(id,{[key]:Number(e.target.value)})}/></label>)}
          <label className="field">Target <select aria-label={`${id} target preference`} value={state.teams[id]!.target} onChange={e=>policyChange(id,{target:e.target.value as PlayerPolicy['target']})}><option value="weakest">Weakest</option><option value="nearest">Nearest</option></select></label>
          <label className="field">Movement <select aria-label={`${id} movement preference`} value={state.teams[id]!.movement} onChange={e=>policyChange(id,{movement:e.target.value as PlayerPolicy['movement']})}><option value="advance">Advance</option><option value="hold">Hold position</option></select></label>
          <label className="field">Reactions <select aria-label={`${id} reaction preference`} value={state.teams[id]!.reactions} onChange={e=>policyChange(id,{reactions:e.target.value as PlayerPolicy['reactions']})}><option value="take">React</option><option value="pass">Pass</option></select></label>
          {runtime.milestone&&<>
            {(['morale','rally'] as const).map(kind=><label className="field" key={kind}>{kind} check<select aria-label={`${id} ${kind} check`} value={state.teams[id]!.checks?.[kind]??''} onChange={e=>policyChange(id,{checks:{...state.teams[id]!.checks,[kind]:e.target.value||undefined}})}><option value="">Choose a saved check</option>{runtime.milestone!.system.system.mechanics.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>)}
            <label className="field">Retreat distance<input aria-label={`${id} retreat distance`} type="number" min="0.1" max="24" step="0.5" value={state.teams[id]!.checks?.retreatDistance??''} onChange={e=>policyChange(id,{checks:{...state.teams[id]!.checks,retreatDistance:Number(e.target.value)||undefined}})}/></label>
            {runtime.milestone.configuration.sequences.flatMap(seq=>seq.steps.map(step=>{const key=`${seq.id}/${step.id}`;return <label className="field" key={key}>{seq.name} / {step.name}<select aria-label={`${id} sequence ${key}`} value={state.teams[id]!.checks?.sequences?.[key]??''} onChange={e=>{const sequences={...state.teams[id]!.checks?.sequences};if(e.target.value)sequences[key]=e.target.value;else delete sequences[key];policyChange(id,{checks:{...state.teams[id]!.checks,sequences}});}}><option value="">Not automated</option>{runtime.milestone!.system.system.mechanics.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>;}))}
          </>}
          {[...new Set(['attack','move','objectiveInteract',...(runtime.milestone?.system.system.actions??[]).map(a=>a.id)])].map(key=><label className="field" key={key}>{key} priority<input aria-label={`${id} ${key} priority`} type="number" min="-1000" max="1000" value={state.teams[id]!.priorities?.[key]??0} onChange={e=>policyChange(id,{priorities:{...state.teams[id]!.priorities,[key]:Number(e.target.value)}})}/></label>)}
        </div></details>}
      </fieldset>)}
      <div className="automation-fields">
        <label className="field">Action interval <select aria-label="Automation speed" disabled={busy} value={state.delayMs} onChange={e=>configureAutomation({delayMs:Number(e.target.value)})}><option value="1000">1 second</option><option value="500">0.5 seconds</option><option value="50">Fast</option></select></label>
        <label className="field">Step limit <input className="w-20" type="number" min="1" max="10000" disabled={busy} aria-label="Automation step limit" value={state.maxSteps} onChange={e=>configureAutomation({maxSteps:Number(e.target.value)})}/></label>
        <label className="field">Round limit <input className="w-20" type="number" min="1" max="1000" disabled={busy} aria-label="Automation round limit" value={state.maxRounds} onChange={e=>configureAutomation({maxRounds:Number(e.target.value)})}/></label>
      </div>
      {!!automationUnsupported({...runtime,automation:state}).length&&<p className="hint">{automationUnsupported({...runtime,automation:state}).join(' ')}</p>}
      <p role="status">{state.status} · {state.steps} steps · Decision owner: {owner}. {state.message}</p>
      <div className="automation-fields">
        <Action disabled={busy||runtime.status!=='playing'||!Object.values(state.teams).some(Boolean)} onClick={()=>configureAutomation({status:'running'})}>Run automation</Action>
        <Action disabled={busy||runtime.status!=='playing'||!state.teams[owner]||state.status==='running'} onClick={async()=>{await stepAutomation();stopAutomation();}}>Step one action</Action>
        <Action disabled={!automation} title="Stops after any in-flight action finishes." onClick={stopAutomation}>Pause automation</Action>
      </div>
      <details><summary>Decision explanations ({state.history.length} recent)</summary>
        <ol>{state.history.map(record=><li key={record.step} className="automation-decision">
          #{record.step+1} · {record.teamId} · {record.action?.type} · Policy v{record.policy.version}. {record.reason} Seed {record.seed}, check index {record.checkIndex}.
          {!!record.rejected.length&&<details><summary>Rejected alternatives (up to 20)</summary><ul>{record.rejected.map((item,i)=><li key={i}>{item.action.type}: {item.reason}</li>)}</ul></details>}
        </li>)}</ol>
      </details>
    </section>
  </details>;
}
