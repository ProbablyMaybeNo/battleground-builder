import type {StatBinding,StatSource} from '../simulation/statBindings';
import {Action,NumberField} from './Controls';
export default function StatBindingsEditor({bindings,definitions,sources,actorId,targetId,onActor,onTarget,onChange}:{bindings:StatBinding[];definitions:{id:string;name:string}[];sources:StatSource[];actorId:string;targetId:string;onActor:(id:string)=>void;onTarget:(id:string)=>void;onChange:(bindings:StatBinding[])=>void}){
 const update=(index:number,patch:Partial<StatBinding>)=>onChange(bindings.map((b,i)=>i===index?{...b,...patch}:b));
 return <>
  {bindings.length>0&&sources.length>0&&<div className="field-grid">{(['actor','target'] as const).map(source=><label className="field" key={source}><span>{source==='actor'?'Acting unit for preview':'Target unit for preview'}</span><select aria-label={source==='actor'?'Acting unit for check':'Target unit for check'} value={source==='actor'?actorId:targetId} onChange={e=>(source==='actor'?onActor:onTarget)(e.target.value)}>{sources.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>)}</div>}
  {bindings.map((binding,i)=><div className="mechanic-result" key={i} aria-label={`Unit stat modifier ${i+1}`}>
   <div className="section-label">UNIT STAT MODIFIER {i+1}</div>
   <label className="field"><span>Use stat from</span><select aria-label={`Unit stat modifier ${i+1} source`} value={binding.source} onChange={e=>update(i,{source:e.target.value as StatBinding['source']})}><option value="actor">Acting unit</option><option value="target">Target unit</option></select></label>
   <label className="field"><span>Stat</span><select aria-label={`Unit stat modifier ${i+1} stat`} value={binding.statId} onChange={e=>update(i,{statId:e.target.value})}>{!definitions.some(s=>s.id===binding.statId)&&<option value={binding.statId}>Missing stat — choose another</option>}{definitions.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
   <label className="field"><span>Changes</span><select aria-label={`Unit stat modifier ${i+1} destination`} value={binding.applyTo} onChange={e=>update(i,{applyTo:e.target.value as StatBinding['applyTo']})}><option value="modifier">Roll total</option><option value="target">Target / required successes</option><option value="count">Number of dice</option><option value="defenderModifier">Opponent roll total</option></select></label>
   <NumberField label={`Multiply stat by`} value={binding.multiplier} min={-10} max={10} onChange={multiplier=>update(i,{multiplier})}/>
   <p className="hint">1 adds the stat; −1 subtracts it. Equipment bonuses are included.</p>
   <Action className="full" onClick={()=>onChange(bindings.filter((_,index)=>index!==i))}>Remove unit stat modifier {i+1}</Action>
  </div>)}
 </>;
}
