import {useState} from 'react';
import AuthoringDialog from './AuthoringDialog';
import {Action,NumberField} from './Controls';
import type {BattleRules} from '../simulation/battleRuntimeTypes';

export const actionLabels = {move:'Movement',ranged:'Ranged attack',melee:'Melee attack',hack:'Hacking',interact:'Terrain interaction',capture:'Objective capture',demolish:'Damage terrain'} as const;

export default function ActionEconomyEditor({rules,stats,onSave}:{rules:BattleRules;stats:Array<{id:string;name:string}>;onSave:(rules:BattleRules)=>void}){
 const [draft,setDraft]=useState<BattleRules|null>(null);
 const overrides=Object.entries(actionLabels).filter(([key])=>(rules.actionCosts?.[key as keyof typeof actionLabels]??1)!==1);
 return <section className="economy-summary" aria-label="Action economy settings">
  <div className="property-line"><span>Action allowance</span><b>{rules.actionStatId?stats.find(s=>s.id===rules.actionStatId)?.name:`${rules.actionsPerUnit} AP per unit`}</b></div>
  <p className="hint">{overrides.length?`${overrides.map(([key,name])=>`${name}: ${rules.actionCosts?.[key as keyof typeof actionLabels]} AP`).join(' · ')}. Other actions: 1 AP.`:'All actions cost 1 AP.'}</p>
  <Action onClick={()=>setDraft(structuredClone(rules))}>Configure action economy</Action>
  {draft&&<AuthoringDialog title="Action economy" onClose={()=>setDraft(null)}>
   <div className="authoring-columns"><section className="editor-section">
    <div className="section-label">ALLOWANCE PER UNIT</div>
    <label className="field"><span>Action allowance source</span><select aria-label="Action allowance source" value={draft.actionStatId??''} onChange={e=>setDraft({...draft,actionStatId:e.target.value||null})}><option value="">Fixed allowance</option>{stats.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
    {!draft.actionStatId&&<NumberField label="Actions per activation" value={draft.actionsPerUnit} min={1} max={1000} onChange={actionsPerUnit=>setDraft({...draft,actionsPerUnit})}/>}
    <p className="hint">Each unit receives its own action points (AP) when its team turn or activation starts. Unused points expire when it ends.</p>
    {draft.actionStatId&&<p className="hint">Uses the live stat plus equipment bonuses, rounded down and limited to 0–1000 AP. Changes take effect at the next allowance; the current allowance is kept. A unit with zero AP can still end its activation.</p>}
   </section><section className="editor-section">
    <div className="section-label">ACTION COSTS</div><div className="field-grid">{Object.entries(actionLabels).map(([key,label])=><NumberField key={key} label={`${label} AP cost`} value={draft.actionCosts?.[key as keyof typeof actionLabels]??1} min={1} max={1000} onChange={cost=>setDraft({...draft,actionCosts:{...draft.actionCosts,[key]:cost}})}/>)}</div>
    <p className="hint">Costs apply to every unit. Legal attempts spend AP even if their dice check fails. Invalid actions spend nothing. Movement distance is configured separately.</p>
   </section></div>
   <div className="button-pair"><Action className="primary" onClick={()=>{onSave(draft);setDraft(null);}}>Save action economy</Action><Action onClick={()=>setDraft(null)}>Cancel</Action></div>
  </AuthoringDialog>}
 </section>;
}
