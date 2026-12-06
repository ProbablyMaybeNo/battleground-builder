/** The right-hand pane: the chance for the mechanic as it stands, one seeded roll, and the estimate. */
import {useEffect,useState} from 'react';
import {Dices} from 'lucide-react';
import {exactOdds,percent,type ExactOdds,type ScoreOdds} from '../../simulation/exactOdds';
import type {DistributionResult,Mechanic} from '../../simulation/mechanics';
import type {SavedRun} from '../../simulation/storage';
import {Button,InlineMessage} from '../components';
import {NumberField} from '../Controls';
import {CheckResultCard,DistributionView} from './results';

/** How long an edit settles before the chance is worked out again. */
export const ODDS_DELAY=200;
const MAX_BARS=24;

export interface Estimate{session:number;signature:string;result:DistributionResult;exactRate:number|null}

interface Props{
 /** Bindings already resolved for the preview units; null when they cannot be. */
 resolved:Mechanic|null;problem:string;
 using:string;
 signature:string;estimate:Estimate|null;
 saved:SavedRun|null;busy:boolean;blocked:boolean;
 seed:number;onSeed:(seed:number)=>void;trials:number;onTrials:(trials:number)=>void;
 onRoll:()=>void;onRepeat:(run:SavedRun)=>void;onEstimate:()=>void;
}

export function LiveResult({resolved,problem,using,signature,estimate,saved,busy,blocked,seed,onSeed,trials,onTrials,onRoll,onRepeat,onEstimate}:Props){
 const key=resolved?JSON.stringify({...resolved,id:'',name:''}):'';
 const [live,setLive]=useState<{key:string;odds:ExactOdds}|null>(null);
 useEffect(()=>{
  if(!resolved){setLive(null);return;}
  const timer=setTimeout(()=>setLive({key,odds:exactOdds(resolved)}),ODDS_DELAY);
  return()=>clearTimeout(timer);
 },[key]);
 const odds=live?.odds,updating=Boolean(resolved)&&live?.key!==key;
 const current=estimate?.signature===signature;
 const reestimate=<Button disabled={busy||blocked||!resolved} onClick={onEstimate}>Re-estimate</Button>;
 return <>
  <div className="mech-chance" role="group" aria-label="Success chance" aria-live="polite" data-state={problem?'invalid':updating?'updating':odds?.status}>
   {problem?<InlineMessage tone="warning" word="Chance unavailable">{problem}</InlineMessage>
   :!odds?<p className="lib-help">○ Working out the chance…</p>
   :odds.status==='exact'?<>
    <p className="mech-headline"><b>{percent(odds.chance)}</b> <span>exact chance to succeed{updating?' · ○ updating':''}</span></p>
    {using&&<p className="lib-help">{using}</p>}
   </>
   :odds.status==='invalid'?<InlineMessage tone="warning" word="Chance unavailable">{odds.reason}</InlineMessage>
   :current?<><p className="mech-headline"><b>≈ {percent(estimate!.result.successRate)}</b> <span>estimated chance, from {estimate!.result.trials} runs</span></p><p className="lib-help">{odds.reason}</p></>
   :<><p className="mech-stale"><span aria-hidden="true">! </span>Out of date · Re-estimate</p><p className="lib-help">{odds.reason}</p>{reestimate}</>}
  </div>
  <div className="lib-scroll mech-result-scroll">
  {!problem&&odds?.status==='exact'&&<Histogram scores={odds.scores}/>}
  <section className="mech-block">
   <h4>Try one roll</h4>
   <p className="lib-help">One seeded, explained outcome on the current board.</p>
   <Button className="full" disabled={busy||blocked} onClick={onRoll}><Dices size={16} aria-hidden="true"/>{busy?'Working…':'Try one roll'}</Button>
  </section>
  {saved&&<CheckResultCard saved={saved} busy={busy} onRepeat={()=>onRepeat(saved)}/>}
  <section className="mech-block">
   <h4>Estimate</h4>
   <p className="lib-help">Repeat the current rule many times to see how often it succeeds.</p>
   <Button className="full" disabled={busy||blocked} onClick={onEstimate}>Estimate success chance</Button>
   {estimate&&!current&&<div className="mech-old-estimate">{odds?.status==='estimate'?<p className="lib-help">Earlier estimate, from before your last change.</p>:<><p className="mech-stale"><span aria-hidden="true">! </span>Out of date · Re-estimate</p>{reestimate}</>}</div>}
   {estimate&&<section className="mechanic-result" aria-label="Dice distribution" data-stale={!current||undefined}><div className="section-label">ESTIMATED ODDS</div><DistributionView result={estimate.result} exactSuccessRate={estimate.exactRate}/></section>}
  </section>
  <details className="mechanic-test-settings"><summary>Test settings · seed and sample size</summary><NumberField label="Random seed" value={seed} min={0} max={2147483647} onChange={onSeed}/><p className="lib-help">The same seed and settings reproduce the same sample. Changing it does not change the underlying odds.</p><NumberField label="Distribution trials" value={trials} min={1} max={2000} onChange={onTrials}/><p className="lib-help">More trials make the estimate steadier. One roll can pass or fail, but cannot measure the long-run chance.</p></details>
  </div>
 </>;
}

interface Bar{label:string;pass:number;fail:number}
function bars(scores:ScoreOdds[]):Bar[]{
 const size=Math.ceil(scores.length/MAX_BARS);
 return Array.from({length:Math.ceil(scores.length/size)},(_,index)=>{
  const group=scores.slice(index*size,(index+1)*size);
  return {label:group.length>1?`${group[0].score}–${group.at(-1)!.score}`:`${group[0].score}`,pass:group.reduce((total,entry)=>total+entry.pass,0),fail:group.reduce((total,entry)=>total+entry.fail,0)};
 });
}

function Histogram({scores}:{scores:ScoreOdds[]}){
 const list=bars(scores),tallest=Math.max(...list.map(bar=>bar.pass+bar.fail));
 const text=list.map(bar=>`${bar.label}: ${percent(bar.pass+bar.fail)}${bar.pass&&bar.fail?', partly passes':bar.pass?', passes':', fails'}`).join('; ');
 const every=Math.ceil(list.length/12);
 return <figure className="mech-histogram">
  <div className="mech-bars" role="img" aria-label={`Chance of each score. ${text}.`}>{list.map((bar,index)=><div key={bar.label} className="mech-bar" title={`${bar.label}: ${percent(bar.pass+bar.fail)}`}>
   <div className="mech-bar-column"><i className="mech-fail" style={{height:`${bar.fail/tallest*100}%`}}/><i className="mech-pass" style={{height:`${bar.pass/tallest*100}%`}}/></div>
   <small aria-hidden="true">{index%every===0?bar.label:' '}</small>
  </div>)}</div>
  <figcaption><span><i className="mech-pass" aria-hidden="true"/>Passes</span><span><i className="mech-fail" aria-hidden="true"/>Fails</span><span>by score</span></figcaption>
 </figure>;
}
