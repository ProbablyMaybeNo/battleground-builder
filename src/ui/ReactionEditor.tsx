import {useState} from 'react';
import AuthoringDialog from './AuthoringDialog';
import {Action,NumberField,Toggle} from './Controls';
import type {BattleRules} from '../simulation/battleRuntimeTypes';
export default function ReactionEditor({rules,onSave}:{rules:BattleRules;onSave:(rules:BattleRules)=>void}){
 const [draft,setDraft]=useState<NonNullable<BattleRules['reactions']>|null>(null);
 const settings=rules.reactions;
 return <section className="economy-summary" aria-label="Reaction settings">
  <div className="property-line"><span>Reactions</span><b>{settings&&(settings.afterMove||settings.afterAttack)?`${settings.perUnitPerRound} per unit / round`:'Off'}</b></div>
  <Action onClick={()=>setDraft(settings?{...settings}:{afterMove:false,afterAttack:false,perUnitPerRound:1})}>Configure reactions</Action>
  {draft&&<AuthoringDialog compact title="Reaction rules" onClose={()=>setDraft(null)}>
   <div className="rule-fields"><section className="editor-section">
    <div className="section-label">RETURN FIRE TRIGGERS</div>
    <Toggle label="After being attacked" checked={draft.afterAttack} onChange={()=>setDraft({...draft,afterAttack:!draft.afterAttack})}/>
    <Toggle label="After enemy movement" checked={draft.afterMove} onChange={()=>setDraft({...draft,afterMove:!draft.afterMove})}/>
    <NumberField label="Reactions per unit per round" value={draft.perUnitPerRound} min={1} max={10} onChange={perUnitPerRound=>setDraft({...draft,perUnitPerRound})}/>
   </section><section className="editor-section">
    <div className="section-label">CHOICE WINDOW</div><details><summary>How this works</summary>
    <p className="hint">After an attack resolves, its surviving target may return fire. After movement finishes, eligible enemies may fire at the destination. Range, sight and ammunition still apply.</p>
    <p className="hint">React or pass in the displayed order. Normal actions wait until the window closes. A reaction uses its own round allowance, not normal AP; failed rolls still use that allowance.</p>
    <p className="hint">Reactions do not trigger other reactions. Movement is already complete; this does not check points along the path or interrupt an attack before it resolves.</p></details>
   </section></div>
   <div className="button-pair"><Action className="primary" onClick={()=>{onSave({...rules,reactions:draft});setDraft(null);}}>Save reactions</Action><Action onClick={()=>setDraft(null)}>Cancel</Action></div>
  </AuthoringDialog>}
 </section>;
}
