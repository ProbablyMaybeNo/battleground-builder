import type {StatBinding,StatSource} from '../simulation/statBindings';
import {Action,NumberField} from './Controls';
export default function StatBindingsEditor({bindings,definitions,sources,actorId,targetId,onActor,onTarget,onChange}:{bindings:StatBinding[];definitions:{id:string;name:string}[];sources:StatSource[];actorId:string;targetId:string;onActor:(id:string)=>void;onTarget:(id:string)=>void;onChange:(bindings:StatBinding[])=>void}){
 const update=(index:number,patch:Partial<StatBinding>)=>onChange(bindings.map((b,i)=>i===index?{...b,...patch}:b));
 return <details className="check-bindings"><summary>Unit stat bindings {bindings.length?`(${bindings.length})`:''}</summary>
  <p className="hint">Add or subtract a unit stat, including its equipped bonuses. Bindings follow stat names when renamed.</p>
  {sources.length>0?<>{(['actor','target'] as const).map(source=><label className="field" key={source}><span>{source==='actor'?'Acting unit':'Target unit'}</span><select aria-label={source==='actor'?'Acting unit for check':'Target unit for check'} value={source==='actor'?actorId:targetId} onChange={e=>(source==='actor'?onActor:onTarget)(e.target.value)}>{sources.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>)}</>:<p className="hint">Create unit profiles in the Library to test stat bindings.</p>}
  {bindings.map((binding,i)=><div className="mechanic-result" key={i}>
   <label className="field"><span>Use stat from</span><select aria-label={`Binding ${i+1} source`} value={binding.source} onChange={e=>update(i,{source:e.target.value as StatBinding['source']})}><option value="actor">Acting unit</option><option value="target">Target unit</option></select></label>
   <label className="field"><span>Stat</span><select aria-label={`Binding ${i+1} stat`} value={binding.statId} onChange={e=>update(i,{statId:e.target.value})}>{!definitions.some(s=>s.id===binding.statId)&&<option value={binding.statId}>Missing stat — choose another</option>}{definitions.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
   <label className="field"><span>Contributes to</span><select aria-label={`Binding ${i+1} destination`} value={binding.applyTo} onChange={e=>update(i,{applyTo:e.target.value as StatBinding['applyTo']})}><option value="modifier">Roll modifier</option><option value="target">Target / required successes</option><option value="count">Number of dice</option><option value="defenderModifier">Opponent modifier</option></select></label>
   <NumberField label={`Binding ${i+1} multiplier`} value={binding.multiplier} min={-10} max={10} onChange={multiplier=>update(i,{multiplier})}/>
   <Action className="full" onClick={()=>onChange(bindings.filter((_,index)=>index!==i))}>Remove binding {i+1}</Action>
  </div>)}
  <Action className="full" disabled={!definitions.length||bindings.length>=16} onClick={()=>onChange([...bindings,{source:'actor',statId:definitions[0].id,applyTo:'modifier',multiplier:1}])}>Add stat binding</Action>
 </details>;
}
