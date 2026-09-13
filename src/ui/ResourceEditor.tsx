import {useState} from 'react';
import {Action,NumberField} from './Controls';
import AuthoringDialog from './AuthoringDialog';
import {actionLabels} from './ActionEconomyEditor';
import type {BattleRules} from '../simulation/battleRuntimeTypes';
const labels={...actionLabels,react:'Reaction attack'};
type Costs=NonNullable<BattleRules['resourceCosts']>;
export default function ResourceEditor({rules,stats,onSave}:{rules:BattleRules;stats:Array<{id:string;name:string}>;onSave:(rules:BattleRules)=>void}){
 const [draft,setDraft]=useState<Costs|null>(null),[action,setAction]=useState<keyof Costs>('ranged');
 const currencies=stats.filter(s=>s.id!==rules.healthStatId);
 return <section className="economy-summary" aria-label="Resource settings">
 <div className="property-line"><span>Resource costs</span><b>{Object.values(rules.resourceCosts??{}).flat().filter(c=>c.amount>0).length?'Configured':'None'}</b></div>
 <Action onClick={()=>setDraft(structuredClone(rules.resourceCosts??{}))}>Configure resource costs</Action>
 {draft&&<AuthoringDialog title="Resource costs" onClose={()=>setDraft(null)}>
 <div className="authoring-columns"><section className="editor-section">
 <label className="field"><span>Resource action</span><select aria-label="Resource action" value={action} onChange={e=>setAction(e.target.value as keyof Costs)}>{Object.entries(labels).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
 {currencies.map(s=><NumberField live key={`${action}:${s.id}`} label={`${s.name} cost`} min={0} max={1000} value={draft[action]?.find(c=>c.statId===s.id)?.amount??0} onChange={amount=>setDraft({...draft,[action]:[...(draft[action]??[]).filter(c=>c.statId!==s.id),...(amount>0?[{statId:s.id,amount}]:[])]})}/>)}
 {!currencies.length&&<p className="hint">Add a resource stat to your library and units first. Health cannot be spent as a resource.</p>}
 </section><section className="editor-section"><div className="section-label">SPENDING RULES</div><details><summary>How this works</summary>
 <p className="hint">Costs are paid from each unit’s current stat values in addition to AP. Use stats such as Energy, Stamina or Mana. Zero means no cost.</p>
 <p className="hint">Legal attempts spend resources even when their dice fail. Invalid actions spend nothing. Units cannot spend below zero or the stat’s minimum. Equipment bonuses do not add spendable resources.</p>
 <p className="hint">Resources only refill when a resource recovery rule is configured. Reaction attack has its own costs; it does not also pay ranged attack costs. Passing is free. Up to 16 currencies per action.</p></details>
 <table className="compact-table"><thead><tr><th>Action</th><th>Costs</th></tr></thead><tbody>{Object.entries(labels).map(([id,label])=><tr key={id}><td>{label}</td><td>{draft[id as keyof Costs]?.filter(c=>c.amount>0).map(c=>`${c.amount} ${stats.find(s=>s.id===c.statId)?.name??c.statId}`).join(', ')||'None'}</td></tr>)}</tbody></table>
 </section></div><div className="button-pair"><Action disabled={Object.values(draft).some(cs=>cs.length>16)} onClick={()=>{onSave({...rules,resourceCosts:draft});setDraft(null);}}>Save resource costs</Action><Action onClick={()=>setDraft(null)}>Cancel</Action></div>
 </AuthoringDialog>}
 </section>;
}
