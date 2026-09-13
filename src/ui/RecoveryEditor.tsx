import {useState} from 'react';
import {Action,NumberField,Toggle} from './Controls';
import AuthoringDialog from './AuthoringDialog';
import type {BattleRules} from '../simulation/battleRuntimeTypes';
type Recovery=NonNullable<BattleRules['resourceRecovery']>;
export default function RecoveryEditor({rules,stats,onSave}:{rules:BattleRules;stats:Array<{id:string;name:string;min:number;max:number}>;onSave:(rules:BattleRules)=>void}){
 const [draft,setDraft]=useState<Recovery|null>(null);
 const candidates=stats.filter(s=>s.id!==rules.healthStatId&&s.max>=Math.max(0,s.min));
 const describe=(entries:Recovery)=>entries.map(r=>`${stats.find(s=>s.id===r.statId)?.name??r.statId}: +${r.amount}, cap ${r.cap}`).join(' · ');
 return <section className="economy-summary" aria-label="Recovery settings"><div className="property-line"><span>Round recovery</span><b>{rules.resourceRecovery?.length?'Configured':'Off'}</b></div>
 {rules.resourceRecovery?.length? <p className="hint">{describe(rules.resourceRecovery)}</p>:null}
 <Action onClick={()=>setDraft(structuredClone(rules.resourceRecovery??[]))}>Configure resource recovery</Action>
 {draft&&<AuthoringDialog title="Resource recovery" onClose={()=>setDraft(null)}><div className="authoring-columns"><section className="editor-section">
 {candidates.map(stat=>{const entry=draft.find(r=>r.statId===stat.id);return <section key={stat.id} className="editor-section"><Toggle label={`Recover ${stat.name}`} checked={!!entry} onChange={()=>setDraft(entry?draft.filter(r=>r.statId!==stat.id):[...draft,{statId:stat.id,amount:1,cap:stat.max}])}/>{entry&&<div className="field-grid"><NumberField live label={`${stat.name} recovery amount`} value={entry.amount} min={1} max={1000} onChange={amount=>setDraft(draft.map(r=>r.statId===stat.id?{...r,amount}:r))}/><NumberField live label={`${stat.name} recovery cap`} value={entry.cap} min={Math.max(0,stat.min)} max={stat.max} step={0.01} onChange={cap=>setDraft(draft.map(r=>r.statId===stat.id?{...r,cap}:r))}/></div>}</section>})}
 {!candidates.length&&<p className="hint">Add a non-health resource stat to your library and units first.</p>}
 </section><section className="editor-section"><div className="section-label">AT THE START OF EACH NEW ROUND</div><details><summary>How this works</summary><p className="hint">Living deployed units regain the configured amount, up to the cap. Recovery starts with round 2. Values already above the cap stay unchanged.</p><p className="hint">There is no extra recovery when a unit activates, a team takes its turn, or a battle is paused and resumed. Recovery happens before the new round’s AP grants and initiative order are calculated.</p><p className="hint">These rules do not heal health or replenish ammunition. Up to 16 stats can recover.</p><p className="hint">{describe(draft)||'No recovery enabled.'}</p></details></section></div><div className="button-pair"><Action disabled={draft.length>16} onClick={()=>{onSave({...rules,resourceRecovery:draft});setDraft(null);}}>Save recovery</Action><Action onClick={()=>setDraft(null)}>Cancel</Action></div></AuthoringDialog>}
 </section>;
}
