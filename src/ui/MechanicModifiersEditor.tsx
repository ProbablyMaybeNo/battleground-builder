import {useEffect,useState} from 'react';
import {Cloud,Plus,Trash2} from 'lucide-react';
import {Action,NumberField,TextField} from './Controls';
import {accountConfigured} from '../account/supabase';
import {listSavedItems,saveAccountItem} from '../account/cloudSaves';
import {useEntitlement} from '../account/subscription';
import {createModifierStarter,modifierStarters,type ModifierStarterId} from '../simulation/modifierStarters';
import StatBindingsEditor from './StatBindingsEditor';
import type {StatBinding,StatSource} from '../simulation/statBindings';
import type {MechanicModifier,ModifierCondition,ModifierEffect} from '../simulation/advancedTypes';
import type {Comparison,Mechanic} from '../simulation/mechanics';

type StatOption={id:string;name:string;value:number};
const OPS:Comparison[]=['>=','>','==','<=','<','!='];
const newModifier=():MechanicModifier=>({id:crypto.randomUUID(),name:'New modifier',enabled:true,conditions:[],effects:[{type:'roll_add',amount:1}]});
const isSavedModifier=(value:unknown):value is MechanicModifier=>{
 if(!value||typeof value!=='object')return false;
 const item=value as Partial<MechanicModifier>;
 return typeof item.id==='string'&&typeof item.name==='string'&&typeof item.enabled==='boolean'&&Array.isArray(item.conditions)&&Array.isArray(item.effects);
};

export default function MechanicModifiersEditor({modifiers,actorStats,targetStats,mode,opposed,sides,bindings,statDefinitions,statSources,actorId,targetId,onActor,onTarget,onBindingsChange,onChange,onCreateStat}:{modifiers:MechanicModifier[];actorStats:StatOption[];targetStats:StatOption[];mode:Mechanic['mode'];opposed:boolean;sides:number;bindings:StatBinding[];statDefinitions:{id:string;name:string}[];statSources:StatSource[];actorId:string;targetId:string;onActor:(id:string)=>void;onTarget:(id:string)=>void;onBindingsChange:(bindings:StatBinding[])=>void;onChange:(modifiers:MechanicModifier[])=>void;onCreateStat:()=>void}){
 const entitlement=useEntitlement();
 const [starter,setStarter]=useState<ModifierStarterId>('roll_bonus');
 const [savedTemplates,setSavedTemplates]=useState<MechanicModifier[]>([]);
 const [savedId,setSavedId]=useState('');
 const [notice,setNotice]=useState('');
 const [busy,setBusy]=useState(false);
 const availableStarters=modifierStarters.filter(item=>!(mode==='count_successes'&&(item.id==='roll_bonus'||item.id==='roll_penalty'))&&!(opposed&&item.id==='target_adjustment'));
 const chosenStarter=availableStarters.some(item=>item.id===starter)?starter:availableStarters[0].id;
 useEffect(()=>{if(!accountConfigured||entitlement.state!=='active')return;let live=true;void listSavedItems().then(items=>{if(live)setSavedTemplates(items.flatMap(item=>{if(item.itemType!=='other'||Array.isArray(item.payload)||item.payload.kind!=='mechanic_modifier'||!isSavedModifier(item.payload.modifier))return [];return [item.payload.modifier];}));}).catch(()=>{if(live)setNotice('Saved modifiers could not be loaded. Try again from your account.');});return()=>{live=false;};},[entitlement.state]);
 const patch=(index:number,next:Partial<MechanicModifier>)=>onChange(modifiers.map((item,row)=>row===index?{...item,...next}:item));
 const remove=(index:number)=>onChange(modifiers.filter((_,row)=>row!==index));
 const add=()=>onChange([...modifiers,newModifier()]);
 const saveTemplate=async(modifier:MechanicModifier)=>{setBusy(true);setNotice('');try{await saveAccountItem({itemType:'other',name:modifier.name,payload:{kind:'mechanic_modifier',modifier}});setSavedTemplates(items=>[...items,structuredClone(modifier)]);setNotice(`${modifier.name} saved to your account for reuse.`);}catch(error){const detail=(error as Error).message;setNotice(detail);if(/subscription|sign in/i.test(detail))window.dispatchEvent(new CustomEvent('bgb:open-account',{detail}));}finally{setBusy(false);}};
 return <section className="mechanic-result" aria-label="Modifiers">
  <div className="section-label">MODIFIERS</div>
  <p className="hint">Choose a starter or build your own. WHEN conditions are optional; THEN effects change this check, not separate attacks or actions.</p>
  <div className="modifier-starters"><label className="field"><span>Start with</span><select aria-label="Modifier starter" value={chosenStarter} onChange={event=>setStarter(event.target.value as ModifierStarterId)}>{availableStarters.map(item=><option key={item.id} value={item.id}>{item.name} · {item.description}</option>)}</select></label><Action disabled={modifiers.length>=16} onClick={()=>onChange([...modifiers,createModifierStarter(chosenStarter,sides)])}><Plus size={14}/>Add starter</Action></div>
  {modifiers.map((modifier,index)=><article className="mechanic-result" key={modifier.id} aria-label={`Modifier ${index+1}`}>
   <div className="toggle-row"><label className="toggle-row"><span>Modifier enabled</span><input aria-label={`${modifier.name} enabled`} type="checkbox" checked={modifier.enabled} onChange={event=>patch(index,{enabled:event.target.checked})}/></label><button type="button" className="icon-button" aria-label={`Remove modifier ${modifier.name}`} onClick={()=>remove(index)}><Trash2 size={15}/></button></div>
   <TextField label={`Modifier ${index+1} name`} value={modifier.name} onChange={name=>patch(index,{name})}/>
   <div className="property-line"><span>WHEN</span><b>{modifier.conditions.length?`${modifier.conditions.length} condition${modifier.conditions.length===1?'':'s'} · all must match`:'Always, while enabled'}</b></div>
   {modifier.conditions.map((condition,conditionIndex)=><ConditionEditor key={`${modifier.id}-condition-${conditionIndex}`} condition={condition} index={conditionIndex} actorStats={actorStats} targetStats={targetStats} onChange={next=>patch(index,{conditions:modifier.conditions.map((entry,row)=>row===conditionIndex?next:entry)})} onRemove={()=>patch(index,{conditions:modifier.conditions.filter((_,row)=>row!==conditionIndex)})}/>)}
   <Action className="full" disabled={modifier.conditions.length>=8||(!actorStats.length&&!targetStats.length)} onClick={()=>{const source:ModifierCondition['source']=actorStats.length?'actor':'target';const stat=(source==='actor'?actorStats:targetStats)[0];patch(index,{conditions:[...modifier.conditions,{source,key:stat.id,op:'>=',value:stat.value}]});}}>Add stat condition</Action>
   <div className="property-line"><span>THEN</span><b>{modifier.effects.length} effect{modifier.effects.length===1?'':'s'}</b></div>
   {modifier.effects.map((effect,effectIndex)=><EffectEditor key={`${modifier.id}-effect-${effectIndex}`} effect={effect} index={effectIndex} mode={mode} opposed={opposed} onChange={next=>patch(index,{effects:modifier.effects.map((entry,row)=>row===effectIndex?next:entry)})} onRemove={()=>patch(index,{effects:modifier.effects.filter((_,row)=>row!==effectIndex)})} canRemove={modifier.effects.length>1}/>)}
   <Action className="full" disabled={modifier.effects.length>=8} onClick={()=>patch(index,{effects:[...modifier.effects,{type:'roll_add',amount:1}]})}><Plus size={14}/>Add effect</Action>
   {accountConfigured&&<Action className="full" disabled={busy} onClick={()=>void saveTemplate(modifier)}><Cloud size={14}/>Save this modifier to account</Action>}
  </article>)}
  {modifiers.length===0&&<p className="hint">No custom modifiers yet. Add one for a roll bonus, harder target, extra die, reroll, or exploding die.</p>}
  <Action className="full" disabled={modifiers.length>=16} onClick={add}><Plus size={14}/>Add modifier</Action>
  {savedTemplates.length>0&&<div className="modifier-starters"><label className="field"><span>My saved modifiers</span><select aria-label="My saved modifiers" value={savedId} onChange={event=>setSavedId(event.target.value)}><option value="">Choose a saved modifier…</option>{savedTemplates.map((item,index)=><option key={`${item.id}-${index}`} value={String(index)}>{item.name}</option>)}</select></label><Action disabled={modifiers.length>=16||savedId===''} onClick={()=>{const item=savedTemplates[Number(savedId)];if(item)onChange([...modifiers,{...structuredClone(item),id:crypto.randomUUID()}]);}}>Add saved modifier</Action></div>}
  {(!actorStats.length&&!targetStats.length)&&<div className="mechanic-dependency"><p className="hint">To add a stat condition, create a stat in Library. Your mechanic draft will be waiting when you return. Unconditional modifiers work now.</p><Action onClick={onCreateStat}>Create a stat in Library</Action></div>}
  <StatBindingsEditor bindings={bindings} definitions={statDefinitions} sources={statSources} actorId={actorId} targetId={targetId} onActor={onActor} onTarget={onTarget} onChange={onBindingsChange}/>
  {notice&&<p className="hint" role="status">{notice}</p>}
 </section>;
}

function ConditionEditor({condition,index,actorStats,targetStats,onChange,onRemove}:{condition:ModifierCondition;index:number;actorStats:StatOption[];targetStats:StatOption[];onChange:(next:ModifierCondition)=>void;onRemove:()=>void}){
 const stats=condition.source==='actor'?actorStats:targetStats;
 const selected=stats.some(stat=>stat.id===condition.key)?condition.key:stats[0]?.id??'';
 return <div className="mechanic-result"><div className="field-grid"><label className="field"><span>Condition {index+1} source</span><select value={condition.source} onChange={event=>{const source=event.target.value as ModifierCondition['source'];const nextStats=source==='actor'?actorStats:targetStats;onChange({...condition,source,key:nextStats[0]?.id??''});}}><option value="actor">Actor</option><option value="target">Target</option></select></label><label className="field"><span>Stat</span><select value={selected} disabled={!stats.length} onChange={event=>onChange({...condition,key:event.target.value})}>{stats.map(stat=><option key={stat.id} value={stat.id}>{stat.name}</option>)}</select></label><label className="field"><span>Comparison</span><select value={condition.op} onChange={event=>onChange({...condition,op:event.target.value as Comparison})}>{OPS.map(op=><option key={op}>{op}</option>)}</select></label><NumberField label="Value" value={condition.value} min={-1000000} max={1000000} onChange={value=>onChange({...condition,value})}/></div><Action onClick={onRemove}>Remove condition</Action></div>;
}

function EffectEditor({effect,index,mode,opposed,onChange,onRemove,canRemove}:{effect:ModifierEffect;index:number;mode:Mechanic['mode'];opposed:boolean;onChange:(next:ModifierEffect)=>void;onRemove:()=>void;canRemove:boolean}){
 const typeChanged=(type:ModifierEffect['type'])=>onChange(type==='reroll'||type==='explode'?{type,op:'==',value:6,limit:1}:{type,amount:1});
 return <div className="mechanic-result" aria-label={`Effect ${index+1}`}><div className="field-grid"><label className="field"><span>Effect {index+1}</span><select value={effect.type==='roll_modifier'?(effect.amount<0?'roll_subtract':'roll_add'):effect.type} onChange={event=>typeChanged(event.target.value as ModifierEffect['type'])}><option value="roll_add" disabled={mode==='count_successes'}>Add to roll total{mode==='count_successes'?' (use target adjustment for pools)':''}</option><option value="roll_subtract" disabled={mode==='count_successes'}>Subtract from roll total{mode==='count_successes'?' (use target adjustment for pools)':''}</option><option value="target_number" disabled={opposed}>Adjust target number{opposed?' (not available for opposed checks)':''}</option><option value="dice_count">Add/remove dice</option><option value="reroll">Reroll matching die</option><option value="explode">Explode matching die</option></select></label>{'amount'in effect&&<NumberField label={effect.type==='roll_add'?'Amount to add':effect.type==='roll_subtract'?'Amount to subtract':effect.type==='roll_modifier'?'Legacy signed roll change':effect.type==='target_number'?'Target number change':'Dice count change'} value={effect.amount} min={effect.type==='dice_count'?-200:effect.type==='roll_modifier'?-1000000:0} max={effect.type==='dice_count'?200:1000000} step={effect.type==='dice_count'||(effect.type==='target_number'&&mode==='count_successes')?1:0.1} onChange={amount=>onChange({...effect,amount})}/>}</div>{('op'in effect)&&<><div className="field-grid"><label className="field"><span>{effect.type==='reroll'?'Reroll when die is':'Explode when die is'}</span><select value={effect.op} onChange={event=>onChange({...effect,op:event.target.value as Comparison})}>{OPS.map(op=><option key={op}>{op}</option>)}</select></label><NumberField label="Die face value" value={effect.value} min={-1000000} max={1000000} step={0.1} onChange={value=>onChange({...effect,value})}/><NumberField label={effect.type==='reroll'?'Reroll limit':'Explosion chain limit'} value={effect.limit} min={0} max={10} onChange={limit=>onChange({...effect,limit})}/></div><p className="hint">{effect.type==='reroll'?'Each matching die is rolled again, up to the limit.':'A matching die adds another die; matching new dice can continue the chain up to the limit.'}</p></>}{canRemove&&<Action onClick={onRemove}>Remove effect</Action>}</div>;
}
