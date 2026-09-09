import type {Mechanic} from './mechanics';
export interface StatBinding {source:'actor'|'target';statId:string;applyTo:'modifier'|'target'|'count'|'defenderModifier';multiplier:number}
export interface StatSource {id:string;name:string;stats:Record<string,number>;bonuses:Record<string,number>;statNames:Record<string,string>}
export interface CheckContext {actor?:StatSource;target?:StatSource}
export interface StatContribution extends StatBinding {sourceName:string;statName:string;base:number;equipment:number;amount:number}

/** Resolve explicit stat bindings before handing a numeric check to the engine. */
export function resolveStatBindings(mechanic:Mechanic,context:CheckContext){
 const resolved=structuredClone(mechanic),contributions:StatContribution[]=[];
 for(const binding of mechanic.bindings??[]){
  if(!['actor','target'].includes(binding.source)||!['modifier','target','count','defenderModifier'].includes(binding.applyTo)||!Number.isFinite(binding.multiplier))throw Error('Invalid stat binding.');
  const source=context[binding.source];if(!source)throw Error(`Choose a ${binding.source} for the stat binding.`);
  if(!Object.hasOwn(source.stats,binding.statId))throw Error(`${source.name} is missing the selected stat. Reassign the binding.`);
  const base=source.stats[binding.statId],equipment=source.bonuses[binding.statId]??0,amount=(base+equipment)*binding.multiplier;
  if(!Number.isFinite(amount))throw Error('Stat values and bonuses must be finite numbers.');
  if(binding.applyTo==='modifier'&&mechanic.mode==='count_successes')throw Error('Success pools cannot use a numeric result modifier. Bind the dice count or required successes instead.');
  if(binding.applyTo==='defenderModifier'&&mechanic.goal!=='opposed')throw Error('Opponent modifiers require a head-to-head goal.');
  if(binding.applyTo==='target'&&mechanic.goal==='opposed')throw Error('Head-to-head checks compare scores; bind an opponent modifier instead of a target number.');
  resolved[binding.applyTo]+=amount;
  contributions.push({...binding,sourceName:source.name,statName:source.statNames[binding.statId]??binding.statId,base,equipment,amount});
 }
 if(!Number.isInteger(resolved.count)||resolved.count<1||resolved.count>20)throw Error('The resolved dice count must be a whole number from 1 to 20.');
 if(mechanic.mode==='count_successes'&&(!Number.isInteger(resolved.target)||resolved.target<1||resolved.target>resolved.count))throw Error('Required successes must be a whole number from 1 to the resolved dice count.');
 resolved.bindings=[];
 return {mechanic:resolved,contributions,context:structuredClone(context)};
}
