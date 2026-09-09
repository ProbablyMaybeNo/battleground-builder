import type {BattleRuntime} from '../simulation/battleRuntimeTypes';
import {activationCandidates} from '../simulation/battleActivations';

export default function InitiativeQueue({runtime,busy,onSelect}:{runtime:BattleRuntime;busy:boolean;onSelect:(id:string)=>void}) {
 const queue=runtime.initiative;
 if(!queue)return null;
 const next=activationCandidates(runtime)[0];
 return <section className="initiative-queue" aria-label="Initiative queue">
  <div className="section-label">ROUND {runtime.round} / INITIATIVE</div>
  <p className="hint">{runtime.setup.content.stats.find(s=>s.id===runtime.rules.initiativeStatId)?.name} · {runtime.rules.initiativeDirection==='lowest'?'Lowest':'Highest'} first · scores fixed this round</p>
  <table className="compact-table"><thead><tr><th scope="col">Unit / team</th><th scope="col">Score</th><th scope="col">State</th></tr></thead><tbody>{queue.order.map(id=>{
   const unit=runtime.setup.units.find(u=>u.id===id);
   if(!unit)return null;
   const eliminated=runtime.eliminated.includes(id)||!unit.position||(unit.stats[runtime.rules.healthStatId]??0)<=0;
   const status=eliminated?'Eliminated':runtime.activation?.completed.includes(id)?'Done':runtime.activation?.unitIds.includes(id)?'Active':id===next?'Next':'Waiting';
   const team=runtime.setup.content.teams.find(t=>t.id===unit.teamId)?.name??unit.teamId;
   return <tr key={id} className={status==='Next'||status==='Active'?'queue-current':''}>
    <td><button type="button" disabled={busy||eliminated} className="queue-unit" onClick={()=>onSelect(id)} aria-label={`Select ${unit.profileSnapshot.name} ${team} in initiative queue`}>{unit.profileSnapshot.name} #{runtime.setup.units.indexOf(unit)+1}<small>{team}</small></button></td><td>{queue.scores[id]}</td><td>{status}</td>
   </tr>;
  })}</tbody></table>
 </section>;
}
