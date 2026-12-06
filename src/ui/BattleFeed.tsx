import {useState} from 'react';
import {useCombat} from '../state/combat';
import {useBattle} from '../state/battle';
import {objectiveOwner,teamColor,useBattleVisuals} from '../state/battleVisuals';
import {rosterLook, unitNumbers} from '../simulation/battleSetupFlow';
import {presentBattleText} from './hud/presentBattleText';
import BattleEventLog from './BattleEventLog';
import UnitMark from './battle/UnitMark';
import './battleFeed.css';

/** The one battle log: recent actions, objectives, and the searchable full log. */
export default function BattleFeed(){
  const active=useBattle(state=>state.active),runtime=useCombat(state=>state.runtime),busy=useCombat(state=>state.busy);
  const animate=useBattleVisuals(state=>state.animate),setAnimate=useBattleVisuals(state=>state.setAnimate);
  const [collapsed,setCollapsed]=useState(false);
  if(!active||!runtime)return null;
  const numbers=unitNumbers(runtime.setup);
  const pairs:[string,string][]=[];
  for(const unit of runtime.setup.units){
    const number=numbers[unit.id];
    pairs.push([unit.id, number==null?unit.profileSnapshot.name:`${unit.profileSnapshot.name} ${number}`]);
  }
  for(const team of runtime.setup.content.teams) pairs.push([team.id, team.name]);
  const text=(value:string)=>presentBattleText(value, pairs);
  const teamName=(id:string)=>runtime.setup.content.teams.find(team=>team.id===id)?.name??id;
  return <aside className="battle-feed" aria-label="Live battle feed">
    <button className="battle-feed-heading" aria-expanded={!collapsed} aria-controls="battle-feed-body" onClick={()=>setCollapsed(!collapsed)}>Battle feed · Round {runtime.round} <span>{collapsed?'+':'−'}</span></button>
    {!collapsed&&<div id="battle-feed-body">
      <p className="battle-feed-state">{runtime.status==='finished'?(runtime.winner?`Winner: ${teamName(runtime.winner)}`:'Battle ended · Draw'):busy?'Resolving action…':`${teamName(runtime.teamOrder[runtime.turnIndex])} · ${runtime.status==='paused'?'Paused':runtime.automation?.status==='running'?'Automated play':'Ready'}`}</p>
      <div className="battle-feed-objectives">{runtime.setup.board.markers.filter(marker=>marker.type==='objective').map(marker=>{const owner=objectiveOwner(runtime,marker.id);const look=owner?rosterLook(runtime.setup.content.teams, owner):null;return <p key={marker.id}>{look&&<UnitMark look={look} label={teamName(owner!).slice(0,1)} />} <span style={{color:owner?teamColor(runtime,owner):marker.color}}>{marker.name}: {owner?teamName(owner):'Neutral'}</span></p>;})}</div>
      <ol aria-label="Recent battle actions" tabIndex={0}>{runtime.events.slice(-5).reverse().map(event=>{
        const action=event.action,actor=typeof action!=='string'&&'actorId' in action?runtime.setup.units.find(unit=>unit.id===action.actorId):undefined;
        const target=typeof action!=='string'&&'targetId' in action?runtime.setup.units.find(unit=>unit.id===action.targetId):undefined;
        const important=event.details.filter(detail=>!/spends .* AP/.test(detail));
        const actorLook=actor?rosterLook(runtime.setup.content.teams, actor.teamId):null;
        const actorNumber=actor?numbers[actor.id]:null;
        return <li key={event.seq}><strong>R{event.round} · {actorLook&&<UnitMark look={actorLook} label={actorNumber??actorLook.ring.slice(0,1)} />} {actor?`${actor.profileSnapshot.name}${actorNumber==null?'':` ${actorNumber}`} · `:''}{text(event.summary)}{target?` → ${target.profileSnapshot.name}`:''}</strong>{event.check&&<span>{event.check.result.success?'✓ Success':'✗ Failure'} · Roll {event.check.result.score}</span>}{important.map((detail,i)=><span key={i}>{text(detail)}</span>)}</li>;
      })}</ol>
      <BattleEventLog key={runtime.id} battleId={runtime.id} events={runtime.events} format={text}/>
      <label className="battle-feed-motion"><input type="checkbox" checked={animate} onChange={event=>setAnimate(event.target.checked)}/> Animate movement</label>
    </div>}
  </aside>;
}
