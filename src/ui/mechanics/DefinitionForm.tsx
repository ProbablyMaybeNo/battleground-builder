/** The left-hand pane: dice, goal, opponent, modifiers, face rules and the advanced options. */
import type {Comparison,Mechanic} from '../../simulation/mechanics';
import type {SandboxState} from '../../simulation/advancedTypes';
import type {StatSource} from '../../simulation/statBindings';
import AdvancedMechanicsEditor from '../AdvancedMechanicsEditor';
import MechanicModifiersEditor from '../MechanicModifiersEditor';
import {Field,Select,Switch} from '../components';
import {NumberField} from '../Controls';

export type StatOption={id:string;name:string;value:number};

interface Props{
 mechanic:Mechanic;change:(patch:Partial<Mechanic>)=>void;
 advancedEnabled:boolean;onAdvancedEnabled:(enabled:boolean)=>void;onValidity:(valid:boolean)=>void;
 sandboxState:SandboxState;onSandbox:(state:SandboxState)=>void;elapsedTicks:number;onElapsedTicks:(ticks:number)=>void;
 actorStats:StatOption[];targetStats:StatOption[];statDefinitions:{id:string;name:string}[];sources:StatSource[];
 actorId:string;targetId:string;onActor:(id:string)=>void;onTarget:(id:string)=>void;
 onCreateStat:()=>void;onLoadReference:(mechanic:Mechanic)=>void;
}

export function DefinitionForm({mechanic,change,advancedEnabled,onAdvancedEnabled,onValidity,sandboxState,onSandbox,elapsedTicks,onElapsedTicks,actorStats,targetStats,statDefinitions,sources,actorId,targetId,onActor,onTarget,onCreateStat,onLoadReference}:Props){
 const customFaces=Boolean(mechanic.advanced?.faces?.length);
 const naturalRulesAvailable=mechanic.mode==='sum'&&mechanic.count===1&&mechanic.goal!=='opposed'&&!customFaces;
 const pool=mechanic.mode==='count_successes';
 /** Changing the goal away from head to head also drops the opposing dice rules. */
 const advancedFor=(goal:Mechanic['goal'])=>mechanic.advanced?{...mechanic.advanced,...(goal==='opposed'?{}:{defender:undefined})}:undefined;
 return <div className="mech-definition">
  <h4>Dice</h4>
  <Field label="Mechanic name" data-field="name" value={mechanic.name} maxLength={200} onChange={event=>change({name:event.target.value})}/>
  <div className="lib-pair">
   <NumberField label="Dice count" value={mechanic.count} min={1} max={20} live={!pool} onChange={count=>change({count,target:pool?Math.min(count,mechanic.target):mechanic.target,...(count===1?{}:{autoFailLowest:false,autoPassHighest:false})})}/>
   <NumberField label="Die sides" value={mechanic.sides} min={2} max={1000000} live onChange={sides=>change({sides})}/>
  </div>
  <Select label="Combine dice" value={mechanic.mode} onChange={event=>{const mode=event.target.value as Mechanic['mode'];const goal=mode==='count_successes'?'>=':mechanic.goal;change({mode,target:mode==='count_successes'?1:4,goal,autoFailLowest:mode==='sum'?mechanic.autoFailLowest:false,autoPassHighest:mode==='sum'?mechanic.autoPassHighest:false,advanced:advancedFor(goal)});}}>
   <option value="sum">Add results</option><option value="keep_highest">Highest die</option><option value="keep_lowest">Lowest die</option><option value="count_successes">Count successes</option>
  </Select>
  {pool&&<NumberField label="Each die succeeds at" value={mechanic.poolThreshold} min={customFaces?-1000000:1} max={customFaces?1000000:mechanic.sides} step={customFaces?0.1:1} onChange={poolThreshold=>change({poolThreshold})}/>}
  <h4>Goal</h4>
  <Select label="Goal" disabled={pool} help={pool?'A success pool always needs at least the required successes.':undefined} value={mechanic.goal} onChange={event=>{const goal=event.target.value as Comparison|'opposed';change({goal,autoFailLowest:goal==='opposed'?false:mechanic.autoFailLowest,autoPassHighest:goal==='opposed'?false:mechanic.autoPassHighest,advanced:advancedFor(goal)});}}>
   <option value=">=">At least (≥)</option><option value=">">Greater than (&gt;)</option><option value="==">Equal to (=)</option><option value="<=">At most (≤)</option><option value="<">Less than (&lt;)</option><option value="!=">Not equal to (≠)</option><option value="opposed">Head to head</option>
  </Select>
  {mechanic.goal!=='opposed'&&<NumberField label={pool?'Required successes':'Target number'} value={mechanic.target} min={pool?1:-1000000} max={pool?mechanic.count:1000000} live={!pool} onChange={target=>change({target})}/>}
  {mechanic.goal==='opposed'&&<>
   <h4>Opponent</h4>
   <div className="lib-pair"><NumberField label="Opponent dice count" value={mechanic.defenderCount} min={1} max={20} live onChange={defenderCount=>change({defenderCount})}/><NumberField label="Opponent die sides" value={mechanic.defenderSides} min={2} max={1000000} live onChange={defenderSides=>change({defenderSides})}/></div>
   <NumberField label="Opponent modifier" value={mechanic.defenderModifier} min={-1000} max={1000} live onChange={defenderModifier=>change({defenderModifier})}/>
   <Select label="Ties go to" value={mechanic.ties} onChange={event=>change({ties:event.target.value as Mechanic['ties']})}><option value="defender">Opponent</option><option value="attacker">Acting unit</option></Select>
  </>}
  <MechanicModifiersEditor modifiers={mechanic.advanced?.modifiers??[]} actorStats={actorStats} targetStats={targetStats} mode={mechanic.mode} opposed={mechanic.goal==='opposed'} sides={mechanic.sides} fixedBonus={mechanic.modifier} onFixedBonus={modifier=>change({modifier})} bindings={mechanic.bindings??[]} statDefinitions={statDefinitions} statSources={sources} actorId={actorId} targetId={targetId} onActor={onActor} onTarget={onTarget} onBindingsChange={bindings=>change({bindings})} onCreateStat={onCreateStat} onChange={modifiers=>change({advanced:{...(mechanic.advanced??{}),modifiers:modifiers.length?modifiers:undefined}})} rerollOnes={mechanic.rerollOnes} explodeMax={mechanic.explodeMax} autoFailLowest={Boolean(mechanic.autoFailLowest)} autoPassHighest={Boolean(mechanic.autoPassHighest)} naturalRulesAvailable={naturalRulesAvailable} customFaces={customFaces} onFaceRuleChange={change}/>
  <details className="advanced-mechanics-options"><summary><span>Other advanced options</span><small>Custom faces, criticals, outcome rules and sandbox state</small></summary>
   <Switch label="Show advanced controls" detail="Custom dice, critical rules, outcomes, and sandbox state." checked={advancedEnabled} onChange={onAdvancedEnabled}/>
   {advancedEnabled&&<AdvancedMechanicsEditor advanced={mechanic.advanced??{}} statNames={actorStats} actorStatNames={actorStats} targetStatNames={targetStats} sandboxState={sandboxState} elapsedTicks={elapsedTicks} opposed={mechanic.goal==='opposed'} mode={mechanic.mode} onChange={advanced=>change({advanced,...(advanced.faces?.length?{autoFailLowest:false,autoPassHighest:false}:{})})} onSandboxChange={onSandbox} onElapsedTicksChange={onElapsedTicks} onValidityChange={onValidity} onLoadReference={onLoadReference}/>}
  </details>
 </div>;
}
