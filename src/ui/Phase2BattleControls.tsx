import {useState} from 'react';
import TerrainEnvironmentControls from './TerrainEnvironmentControls';
import type {BattleAction,BattleRuntime} from '../simulation/battleRuntimeTypes';
import type {ObjectiveDefinition} from '../simulation/phase2Completion';
import {objectiveInteractionError,objectiveOperations} from '../simulation/objectiveInteractions';
import ReserveControls from './ReserveControls';
import {Action} from './Controls';

const unitName=(runtime:BattleRuntime,id:string)=>runtime.setup.units.find(unit=>unit.id===id)?.profileSnapshot.name??id;
type ObjectiveProps = { runtime: BattleRuntime; actorId: string; busy: boolean; dispatch: (action: BattleAction) => void; objective: ObjectiveDefinition };

function ObjectiveControls({ runtime, actorId, busy, dispatch, objective }: ObjectiveProps) {
  const phase = runtime.phase2!;const [dice,setDice]=useState('');const pending=phase.pendingObjective?.objectiveId===objective.id?phase.pendingObjective:undefined;
  const live = phase.objectives[objective.id];
  const destination = runtime.setup.board.markers.find(marker => marker.id === objective.deliveryMarkerId);
  const teamId = runtime.setup.units.find(unit => unit.id === actorId)?.teamId ?? '';
  return <section aria-label={`Objective ${objective.name}`}>
    <div className="property-line"><span>{objective.name}</span><b>{phase.score[teamId] ?? 0} points</b></div>
    <p className="hint">{live.delivered ? 'Delivered.' : live.carrierId ? `Carried by ${unitName(runtime, live.carrierId)}.` : live.droppedPosition ? `Dropped at ${live.droppedPosition.x}, ${live.droppedPosition.y}, height ${live.droppedPosition.z}.` : 'At the source marker.'}
      {destination && ` Delivery destination: ${destination.name}.`} Interaction range: {objective.interactionRange}″.</p>
    <p className="hint">{objective.apCost??0} AP · payment {objective.payment??'attempt'} · scoring {objective.scoreBoundary}{objective.interactionCheckId&&` · check ${objective.interactionCheckId}`}. {live.contested?'Contested.':live.ownerId?`Controlled by ${live.ownerId}.`:''}</p>
    {pending&&<div role="group" aria-label="Pending objective check"><label>Objective manual dice<input aria-label="Objective manual dice" value={dice} onChange={event=>setDice(event.target.value)}/></label><Action disabled={busy||!!dice.trim()&&dice.split(',').some(value=>!value.trim()||!Number.isFinite(Number(value)))} onClick={()=>dispatch({type:'objectiveInteract',...pending,resolveCheck:true,manualRolls:dice.trim()?dice.split(',').map(Number):undefined})}>Resolve objective check</Action><p className="hint">Blank uses seeded dice. Save retains this pending decision.</p></div>}
    {!pending&&objectiveOperations(objective).map(operation => {
      const reason = objectiveInteractionError(runtime, phase, actorId, objective.id, operation);
      return <div key={operation}>
        <Action disabled={busy || !!reason} title={reason ?? undefined} onClick={() => dispatch({ type: 'objectiveInteract', actorId, objectiveId: objective.id, operation })}>{operation} objective</Action>
        {reason && <p className="hint">{operation}: {reason}</p>}
      </div>;
    })}
  </section>;
}
export default function Phase2BattleControls({runtime,actorId,busy,dispatch}:{runtime:BattleRuntime;actorId:string;busy:boolean;dispatch:(action:BattleAction)=>void}){
 const phase=runtime.phase2;if(!phase)return null;const scenario=phase.configuration.scenarios.find(item=>item.id===phase.scenarioId);return <section className="milestone-play" aria-label="Scenario, terrain and objectives"><div className="section-label">SCENARIO / TERRAIN / OBJECTIVES</div><p className="hint">{phase.configuration.name} · {scenario?.name??phase.scenarioId} · terrain links {phase.configuration.terrainLinks.length} · hazards {phase.configuration.hazards.length}</p><TerrainEnvironmentControls runtime={runtime}/>{phase.outcome&&<p role="status">{phase.outcome.reason}</p>}<div className="phase2-objectives">{phase.configuration.objectives.map(objective=><ObjectiveControls key={objective.id} objective={objective} runtime={runtime} actorId={actorId} busy={busy} dispatch={dispatch}/>)}</div><ReserveControls runtime={runtime} busy={busy} dispatch={dispatch}/><div className="button-pair"><Action disabled={busy||!scenario?.resettable||!phase.resetSnapshot} title={!phase.resetSnapshot?'This older battle has no complete reset snapshot.':undefined} onClick={()=>dispatch({type:'scenarioReset'})}>Reset scenario snapshot</Action><Action disabled={busy||runtime.status!=='playing'||!!phase.pendingObjective} onClick={()=>dispatch({type:'endBattle'})}>End battle with current scores</Action></div><details><summary>Phase 2 event log / {phase.events.length}</summary><div className="event-log">{phase.events.slice(-12).map(event=><p key={event.seq}><b>{event.seq}. {event.type}</b> · {event.summary}<br/>{event.details.join(' ')}</p>)}</div></details></section>;
}
