import {useState} from 'react';
import {createAutomation,defaultPlayerPolicy} from '../simulation/automationTypes';
import {referenceBattle} from '../simulation/referenceBattles';
import {REFERENCE_SYSTEMS,createPhase2Bundle,type ReferenceSystemKind} from '../simulation/phase2Completion';
import {useCombat} from '../state/combat';
import {exportPhase2Bundle} from '../simulation/phase2Storage';
import {Action} from './Controls';

const fail=(e:unknown)=>useCombat.setState({message:(e as Error).message});

export function PortableSaveActions(){const combat=useCombat();return <>
 <Action disabled={combat.busy||!combat.runtime?.phase2} onClick={()=>void combat.savePortable()}>Save portable battle</Action>
 <Action disabled={combat.busy} onClick={()=>void combat.loadPortable()}>Load portable battle</Action>
 <Action disabled={combat.busy} onClick={()=>void combat.loadPortable(true)}>Recover previous portable save</Action>
 <Action disabled={combat.busy} onClick={()=>combat.recoverSaved()}>Recover previous quick save</Action>
</>;}

export function PortableExportActions(){const combat=useCombat();return <>
 <Action disabled={combat.busy||!combat.runtime?.phase2} onClick={()=>{try{const r=combat.runtime!;exportPhase2Bundle(createPhase2Bundle(r.setup,r.phase2!.configuration,r));}catch(e){fail(e);}}}>Export portable battle</Action>
 <Action disabled={combat.busy||!combat.runtime?.phase2?.resetSnapshot} onClick={()=>{try{const r=combat.runtime!,snapshot=r.phase2!.resetSnapshot!;exportPhase2Bundle(createPhase2Bundle(snapshot.setup,snapshot.rules.phase2!,undefined,snapshot.rules.milestone,snapshot.rules));}catch(e){fail(e);}}}>Export scenario starting state</Action>
</>;}

export function ReferenceBattles(){
 const busy=useCombat(s=>s.busy),[automated,setAutomated]=useState(false);
 const loadReference=(kind:ReferenceSystemKind)=>{const runtime=referenceBattle(kind);runtime.automation=createAutomation(runtime);if(automated)for(const team of runtime.teamOrder)runtime.automation.teams[team]={...defaultPlayerPolicy(),checks:{morale:'hacking',rally:'hacking',retreatDistance:2}};useCombat.getState().importBattle(JSON.stringify(runtime));};
 return <><label className="ui-checkbox"><input type="checkbox" checked={automated} onChange={e=>setAutomated(e.target.checked)}/><span>Configure both teams for automation</span></label>
  <div className="setup-row">{(Object.keys(REFERENCE_SYSTEMS) as ReferenceSystemKind[]).map(kind=><Action key={kind} disabled={busy} onClick={()=>loadReference(kind)}>Load {REFERENCE_SYSTEMS[kind].name}</Action>)}</div></>;
}

export default function PortableBattleControls(){return <details><summary>Portable saves and recovery</summary><p className="hint">Portable saves include the board, content, frozen system and scenario, dice and pending decisions. Local database saves support up to 50 MB and retain one previous copy.</p><div className="button-pair"><PortableSaveActions/><PortableExportActions/></div><details><summary>Reference battles</summary><ReferenceBattles/></details><p className="hint">Import a portable file using Import battle. Recovery opens the older copy without overwriting your saves.</p></details>;}
