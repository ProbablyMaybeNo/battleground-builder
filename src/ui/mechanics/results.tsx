/** A tested roll and an estimate, explained. */
import {Download,RotateCcw} from 'lucide-react';
import AccountSaveAction from '../../account/AccountSaveAction';
import type {CheckResult,DistributionResult,Mechanic} from '../../simulation/mechanics';
import {downloadRun,type SavedRun} from '../../simulation/storage';
import {compareScore as compareNumber} from '../../simulation/exactOdds';
import {Action} from '../Controls';

export function CheckResultCard({saved,busy,onRepeat}:{saved:SavedRun;busy:boolean;onRepeat:()=>void}){
 const roll=saved.run.result;
 const attacker=(roll.audit.attacker??roll.audit) as {original?:number[];after_face_rerolls?:number[];explosion_bonus?:number[]}|undefined;
 const defender=roll.audit.defender as {score:number;rolls:number[]}|undefined;
 const plainResultSummary=explainCheckResult(saved.mechanic,roll,defender,saved.run.commands[0].spec);
 return <section className="mechanic-result" aria-label="Check result">
   <div className="section-label">{saved.mechanic.name}</div><h3>{roll.success?'SUCCESS':'FAILURE'} · {roll.score}</h3>
    <div className="plain-language-result"><b>In plain language</b><p>{plainResultSummary}</p><small>This one seeded roll is an example, not the overall chance. Choose Estimate success chance to see how often the mechanic succeeds.</small></div>
   <details><summary>Detailed roll breakdown</summary>
    <div className="property-line"><span>Rolled</span><b>{(attacker?.original??roll.rolls).join(', ')}</b></div>
    {saved.mechanic.rerollOnes&&<div className="property-line"><span>After rerolls</span><b>{attacker?.after_face_rerolls?.join(', ')}</b></div>}
    {saved.mechanic.explodeMax&&<div className="property-line"><span>Extra dice</span><b>{attacker?.explosion_bonus?.filter(n=>n>0).join(', ')||'None'}</b></div>}
    <div className="property-line"><span>Kept</span><b>{roll.kept.join(', ')||'None'}</b></div><div className="property-line"><span>Score</span><b>{roll.score}</b></div><div className="property-line"><span>Modifier</span><b>{saved.run.commands[0].spec.modifier}</b></div>
    {defender?<><div className="property-line"><span>Opponent dice</span><b>{defender.rolls.join(', ')}</b></div><div className="property-line"><span>Opponent score</span><b>{defender.score}</b></div></>:<div className="property-line"><span>Goal</span><b>{saved.mechanic.mode==='count_successes'?'≥':saved.mechanic.goal} {saved.run.commands[0].spec.target.value}</b></div>}
    {saved.bindingAudit&&<div className="binding-audit" aria-label="Stat contributions"><p className="hint">Fixed modifier: {saved.mechanic.modifier}</p>{saved.bindingAudit.contributions.map((c,i)=><p className="hint" key={i}>{c.sourceName} / {c.statName}: ({c.base} base + {c.equipment} equipment) × {c.multiplier} = {c.amount} → {{modifier:'result modifier',target:'target number',count:'dice count',defenderModifier:'opponent modifier'}[c.applyTo]}</p>)}</div>}
    {roll.audit.advanced&&<details><summary>Advanced outcome audit</summary><AdvancedAuditView audit={roll.audit.advanced}/></details>}
    <p className="hint">Seed {saved.run.seed} · Board: {saved.input.board.name}</p>
   </details>
   <div className="button-pair"><Action className="mechanic-result-icon-action" ariaLabel="Repeat saved test" title="Repeat saved test" disabled={busy} onClick={onRepeat}><RotateCcw size={18}/></Action><Action className="mechanic-result-icon-action" ariaLabel="Export test run" title="Export test run" onClick={()=>downloadRun(saved)}><Download size={18}/></Action><AccountSaveAction compactIconOnly itemType="check_run" name={`${saved.mechanic.name} · test ${saved.run.seed}`} payload={saved as unknown as Record<string,unknown>}/></div>
  </section>;
}

function AdvancedAuditView({ audit }: { audit: Record<string, unknown> }) {
 const ruleResults=Array.isArray(audit.ruleResults)?audit.ruleResults as Array<{name?:string;applied?:boolean;reason?:string}>:[];
 const modifierResults=Array.isArray(audit.modifierResults)?audit.modifierResults as Array<{name?:string;applied?:boolean;reason?:string}>:[];
 const steps=Array.isArray(audit.steps)?audit.steps:[];
 return <section className="mechanic-result" aria-label="Advanced outcome audit"><div className="section-label">ADVANCED OUTCOME AUDIT</div>{audit.critical !== undefined&&<div className="property-line"><span>Critical</span><b>{String(audit.critical)}</b></div>}{audit.tie !== undefined&&<div className="property-line"><span>Tie</span><b>{String(audit.tie)}</b></div>}{modifierResults.length>0&&<div><div className="section-label">MODIFIER STATUS</div>{modifierResults.map((item,index)=><p className="hint" key={index}><b>{item.name??`Modifier ${index+1}`}</b> · {item.applied?'Applied':'Skipped'}{item.reason?` · ${item.reason}`:''}</p>)}</div>}{steps.length>0&&<div><div className="section-label">EXPLAINED STEPS</div>{steps.map((step,index)=><p className="hint" key={index}>{typeof step==='string'?step:String(JSON.stringify(step))}</p>)}</div>}{ruleResults.length>0&&<div><div className="section-label">RULE STATUS</div>{ruleResults.map((rule,index)=><p className="hint" key={index}><b>{rule.name??`Rule ${index+1}`}</b> · {rule.applied?'Applied':'Skipped'}{rule.reason?` · ${rule.reason}`:''}</p>)}</div>}{audit.stateBefore !== undefined&&<ReadableState heading="State before" value={audit.stateBefore}/>} {audit.stateAfter !== undefined&&<ReadableState heading="Outcome values" value={audit.stateAfter}/>} {audit.statuses !== undefined&&<ReadableStatuses value={audit.statuses}/>}</section>;
}

function ReadableState({ heading, value }: { heading: string; value: unknown }) {
 const state=value&&typeof value==='object'?value as Record<string, unknown>:{};
 return <div><div className="section-label">{heading.toUpperCase()}</div>{(['actor','target'] as const).map(side=>{const values=state[side]&&typeof state[side]==='object'?state[side] as Record<string, unknown>:{};return <div key={side}><p className="hint">{side[0].toUpperCase()+side.slice(1)}</p>{Object.entries(values).map(([key,next])=><div className="property-line" key={`${side}-${key}`}><span>{key}</span><b>{String(next)}</b></div>)}</div>;})}</div>;
}

function ReadableStatuses({ value }: { value: unknown }) {
 const statuses=value&&typeof value==='object'?value as Record<string, unknown>:{};
 return <div><div className="section-label">STATUSES</div>{(['actor','target'] as const).map(side=>{const values=statuses[side]&&typeof statuses[side]==='object'?statuses[side] as Record<string, unknown>:{};return Object.entries(values).map(([key,status])=>{const record=status&&typeof status==='object'?status as Record<string, unknown>:{};return <div className="property-line" key={`${side}-${key}`}><span>{side} · {key}</span><b>{String(record.stacks??0)} stacks · {record.remaining===null?'unlimited':`${String(record.remaining)} ticks`}</b></div>;});})}</div>;
}

export function exactSingleDieSuccessRate(mechanic:Mechanic):number|null {
  if(mechanic.mode!=='sum'||mechanic.count!==1||mechanic.goal==='opposed'||mechanic.rerollOnes||mechanic.explodeMax||mechanic.bindings?.length||mechanic.advanced&&Object.values(mechanic.advanced).some(Boolean))return null;
 const natural=Boolean(mechanic.autoFailLowest||mechanic.autoPassHighest);
 let successes=0;
 for(let face=1;face<=mechanic.sides;face+=1){
  const passed=natural&&mechanic.autoFailLowest&&face===1?false:natural&&mechanic.autoPassHighest&&face===mechanic.sides?true:compareNumber(face+mechanic.modifier,mechanic.goal,mechanic.target);
  if(passed)successes+=1;
 }
 return successes/mechanic.sides;
}

function explainCheckResult(mechanic:Mechanic,roll:CheckResult,defender:{score:number;rolls:number[]}|undefined,spec:unknown):string {
 const natural=(spec&&typeof spec==='object'?(spec as {natural?:{fail?:number;success?:number}}).natural:undefined);
 const audit=roll.audit as Record<string,unknown>,advanced=audit.advanced&&typeof audit.advanced==='object'?audit.advanced as Record<string,unknown>:undefined;
 const original=Array.isArray(audit.original)?audit.original:Array.isArray(advanced?.original)?advanced.original:undefined;
 const face=original?.[0];
 if(advanced?.naturalOverride==='automatic failure'||(natural?.fail!==undefined&&face===natural.fail))return `The natural ${face} is set to fail automatically, so this check fails regardless of its total.`;
 if(advanced?.naturalOverride==='automatic success'||(natural?.success!==undefined&&face===natural.success))return `The natural ${face} is set to pass automatically, so this check succeeds regardless of its total.`;
 if(mechanic.mode==='count_successes')return `The dice produced ${roll.score} successes; this check needs ${mechanic.target}. It ${roll.success?'passes':'does not pass'}.`;
 if(defender)return `Your score is ${roll.score}; the opponent's score is ${defender.score}. ${roll.success?'You win this opposed check.':'You do not win this opposed check.'}${roll.score===defender.score?` The tie goes to the ${mechanic.ties==='attacker'?'acting unit':'opponent'}.`:''}`;
 const goal=mechanic.goal==='>='?`at least ${mechanic.target}`:mechanic.goal==='>'?`more than ${mechanic.target}`:mechanic.goal==='<='?`at most ${mechanic.target}`:mechanic.goal==='<'?`less than ${mechanic.target}`:mechanic.goal==='=='?`exactly ${mechanic.target}`:`anything except ${mechanic.target}`;
 return `Your total is ${roll.score}. The target is ${goal}, so this check ${roll.success?'passes':'does not pass'}.`;
}

export function DistributionView({ result,exactSuccessRate }: { result: DistributionResult; exactSuccessRate:number|null }) {
 const entries=Object.entries(result.histogram).sort((a,b)=>Number(b[1])-Number(a[1])||Number(a[0])-Number(b[0]));
 const shown=entries.slice(0,12),omitted=entries.length-shown.length;
 const standardDeviation=Math.sqrt(entries.reduce((sum,[score,count])=>sum+(Number(score)-result.meanScore)**2*Number(count),0)/result.trials);
 const common=entries[0];
 return <div className="distribution-summary" aria-label="Dice distribution result" role="status">
  <div className="section-label">WHAT THESE RUNS SUGGEST</div>
  <p><b>Success chance (estimate): {(result.successRate*100).toFixed(1)}%</b> — {result.successes} of {result.trials} runs passed.</p>
  {exactSuccessRate!==null&&<p><b>Exact chance for this simple one-die check: {(exactSuccessRate*100).toFixed(1)}%.</b> The sample can land a little above or below that.</p>}
  <div className="distribution-metrics"><div><small>Average score (expected result)</small><b>{result.meanScore.toFixed(1)}</b></div>{common&&<div><small>Most common score (mode)</small><b>{common[0]} · {common[1]} runs</b></div>}<div><small>Typical score spread</small><b>about ±{standardDeviation.toFixed(1)}</b></div>{result.criticalCount>0&&<div><small>Critical outcomes</small><b>{result.criticalCount} · {(result.criticalCount/result.trials*100).toFixed(1)}%</b></div>}</div>
  <p className="hint">Average is the mean across all runs. The mode is the single score seen most often. “±” is standard deviation: a rough measure of how spread out scores are, not a guaranteed minimum or maximum.</p>
  <details className="distribution-score-list"><summary>Most common results ({entries.length} distinct scores)</summary>
   <table className="compact-table"><thead><tr><th>Score</th><th>Runs</th><th>Share</th></tr></thead><tbody>{shown.map(([score,count])=><tr key={score}><td>{score}</td><td>{count}</td><td>{(Number(count)/result.trials*100).toFixed(1)}%</td></tr>)}</tbody></table>
   {omitted>0&&<small className="hint">Showing the 12 most common scores; {omitted} less-common score values omitted.</small>}
  </details>
 </div>;
}
