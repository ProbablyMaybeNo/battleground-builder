import {useState} from 'react';
import AuthoringDialog from './AuthoringDialog';
import {Action} from './Controls';
import type {BattleRules} from '../simulation/battleRuntimeTypes';

export default function InitiativeEditor({rules,stats,onSave}:{rules:BattleRules;stats:Array<{id:string;name:string}>;onSave:(rules:BattleRules)=>void}) {
 const [draft,setDraft]=useState<BattleRules|null>(null);
 const configured=stats.find(s=>s.id===rules.initiativeStatId);
 return <section className="economy-summary initiative-summary" aria-label="Initiative settings">
  <div className="property-line"><span>Initiative stat</span><b>{configured?.name??'Choose a stat'}</b></div>
  <Action onClick={()=>setDraft(structuredClone(rules))}>Configure initiative</Action>
  <p className="hint">{rules.initiativeDirection==='lowest'?'Lowest':'Highest'} first. All teams share one unit sequence.</p>
  {!configured&&<p className="hint">Choose the ordering stat before starting this battle.</p>}
  {draft&&<AuthoringDialog title="Initiative ordering" onClose={()=>setDraft(null)}>
   <div className="authoring-columns"><section className="editor-section">
    <div className="section-label">ORDER BY UNIT STAT</div>
    <label className="field"><span>Initiative stat</span><select aria-label="Initiative stat" value={draft.initiativeStatId??''} onChange={e=>setDraft({...draft,initiativeStatId:e.target.value||null})}><option value="">Choose a stat</option>{stats.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
    <label className="field"><span>Initiative direction</span><select aria-label="Initiative direction" value={draft.initiativeDirection??'highest'} onChange={e=>setDraft({...draft,initiativeDirection:e.target.value as 'highest'|'lowest'})}><option value="highest">Highest first</option><option value="lowest">Lowest first</option></select></label>
   </section><section className="editor-section">
    <div className="section-label">ROUND TIMING</div><details><summary>How this works</summary>
    <p className="hint">The sequence uses each living unit’s stat plus equipment bonuses. Scores and order are kept for the whole round; changes take effect next round.</p>
    <p className="hint">Equal scores use the battle seed to break ties. Ties do not consume combat dice. Eliminated units are skipped.</p>
    <p className="hint">Only the next unit may activate. Its action allowance begins on activation; End activation forfeits unused AP.</p></details>
   </section></div>
   <div className="button-pair"><Action className="primary" disabled={!stats.some(s=>s.id===draft.initiativeStatId)} onClick={()=>{onSave(draft);setDraft(null);}}>Save initiative</Action><Action onClick={()=>setDraft(null)}>Cancel</Action></div>
  </AuthoringDialog>}
 </section>;
}
