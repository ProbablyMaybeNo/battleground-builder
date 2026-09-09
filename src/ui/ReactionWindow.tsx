import {useState,useEffect,useRef} from 'react';
import {availableReactionWeapons} from '../simulation/battleRuntime';
import {Action} from './Controls';
import type {BattleRuntime,BattleAction} from '../simulation/battleRuntimeTypes';
export default function ReactionWindow({runtime,busy,onAction}:{runtime:BattleRuntime;busy:boolean;onAction:(action:BattleAction)=>void}){
 const [weapon,setWeapon]=useState(''),[rolls,setRolls]=useState(''),[error,setError]=useState('');
 const window=runtime.reaction;
 const ref=useRef<HTMLElement>(null);
 useEffect(()=>{ref.current?.scrollIntoView({block:'nearest'});},[window?.triggerActorId,window?.index]);
 if(!window)return null;
 const actorId=window.eligible[window.index],unit=runtime.setup.units.find(u=>u.id===actorId),target=runtime.setup.units.find(u=>u.id===window.triggerActorId);
 if(!unit||!target)return null;
 const team=runtime.setup.content.teams.find(t=>t.id===unit.teamId)?.name??unit.teamId;
 const remaining=(runtime.rules.reactions?.perUnitPerRound??0)-(runtime.reactionsUsed?.[actorId]??0);
 const weapons=(unit.profileSnapshot.loadout??[]).map(l=>runtime.setup.content.equipment?.find(e=>e.id===l.equipmentId)).filter(e=>e?.weapon);
 const choices=availableReactionWeapons(runtime,actorId);
 const chosen=choices.includes(weapon||null)?weapon:(choices[0]??'');
 const disabled=busy||runtime.status!=='playing';
 return <section ref={ref} className="reaction-window" aria-label="Pending reaction">
  <div className="section-label">REACTION / {window.index+1} OF {window.eligible.length}</div>
  <p className="hint">{team} chooses: {unit.profileSnapshot.name} may return fire at {target.profileSnapshot.name} after {window.trigger==='move'?'movement':'the attack'}. Other actions are waiting.</p>
  <div className="property-line"><span>Remaining this round</span><b>{remaining}</b></div>
  {(runtime.rules.resourceCosts?.react??[]).map(c=><div className="property-line" key={c.statId}><span>{runtime.setup.content.stats.find(s=>s.id===c.statId)?.name??c.statId}</span><b>{unit.stats[c.statId]??0} left / cost {c.amount}</b></div>)}
  <label className="field"><span>Reaction weapon</span><select aria-label="Reaction weapon" value={chosen} onChange={e=>setWeapon(e.target.value)}>{choices.includes(null)&&<option value="">Default ranged attack</option>}{weapons.filter(e=>choices.includes(e!.id)).map(e=><option key={e!.id} value={e!.id}>{e!.name}</option>)}</select></label>
  <details><summary>Reaction manual dice</summary><label className="field"><span>Reaction rolls</span><input aria-label="Reaction rolls" value={rolls} onChange={e=>setRolls(e.target.value)} placeholder="Blank for seeded dice"/></label></details>
  {error&&<p role="alert" className="hazard-note">{error}</p>}
  <div className="button-pair"><Action disabled={disabled} onClick={()=>{
   const manualRolls=rolls.trim()?rolls.trim().split(/[\s,]+/).map(Number):undefined;
   if(manualRolls?.some(v=>!Number.isFinite(v))){setError('Enter finite dice values separated by spaces or commas.');return;}
   setError('');onAction({type:'react',actorId,weaponId:chosen||undefined,manualRolls});
  }}>Return fire</Action><Action disabled={disabled} onClick={()=>{setError('');onAction({type:'passReaction',actorId});}}>Pass reaction</Action></div>
 </section>;
}
