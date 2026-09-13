import type {BattleAction,BattleRuntime} from '../simulation/battleRuntimeTypes';
import type {ObjectiveDefinition} from '../simulation/phase2Completion';
import {objectiveInteractionError,objectiveOperations} from '../simulation/objectiveInteractions';
import {Action} from './Controls';

const unitName=(runtime:BattleRuntime,id:string)=>runtime.setup.units.find(unit=>unit.id===id)?.profileSnapshot.name??id;
type ObjectiveProps = { runtime: BattleRuntime; actorId: string; busy: boolean; dispatch: (action: BattleAction) => void; objective: ObjectiveDefinition };

function ObjectiveControls({ runtime, actorId, busy, dispatch, objective }: ObjectiveProps) {
  const phase = runtime.phase2!;
  const live = phase.objectives[objective.id];
  const destination = runtime.setup.board.markers.find(marker => marker.id === objective.deliveryMarkerId);
  const teamId = runtime.setup.units.find(unit => unit.id === actorId)?.teamId ?? '';
  return <section aria-label={`Objective ${objective.name}`}>
    <div className="property-line"><span>{objective.name}</span><b>{phase.score[teamId] ?? 0} points</b></div>
    <p className="hint">{live.delivered ? 'Delivered.' : live.carrierId ? `Carried by ${unitName(runtime, live.carrierId)}.` : live.droppedPosition ? `Dropped at ${live.droppedPosition.x}, ${live.droppedPosition.y}, height ${live.droppedPosition.z}.` : 'At the source marker.'}
      {destination && ` Delivery destination: ${destination.name}.`} Interaction range: {objective.interactionRange}″.</p>
    {objectiveOperations(objective).map(operation => {
      const reason = objectiveInteractionError(runtime, phase, actorId, objective.id, operation);
      return <div key={operation}>
        <Action disabled={busy || !!reason} title={reason ?? undefined} onClick={() => dispatch({ type: 'objectiveInteract', actorId, objectiveId: objective.id, operation })}>{operation} objective</Action>
        {reason && <p className="hint">{operation}: {reason}</p>}
      </div>;
    })}
  </section>;
}
export default function Phase2BattleControls({runtime,actorId,busy,dispatch}:{runtime:BattleRuntime;actorId:string;busy:boolean;dispatch:(action:BattleAction)=>void}){
 const phase=runtime.phase2;if(!phase)return null;const scenario=phase.configuration.scenarios.find(item=>item.id===phase.scenarioId);return <section className="milestone-play" aria-label="Scenario, terrain and objectives"><div className="section-label">SCENARIO / TERRAIN / OBJECTIVES</div><p className="hint">{phase.configuration.name} · {scenario?.name??phase.scenarioId} · terrain links {phase.configuration.terrainLinks.length} · hazards {phase.configuration.hazards.length}</p><div className="phase2-objectives">{phase.configuration.objectives.map(objective=><ObjectiveControls key={objective.id} objective={objective} runtime={runtime} actorId={actorId} busy={busy} dispatch={dispatch}/>)}</div><div className="phase2-reserves">{Object.entries(phase.reserves).filter(([,state])=>state.reserve&&state.undeployed).map(([unitId])=>{const zone=scenario?.reserves.find(rule=>rule.unitIds.includes(unitId))?.entryZoneIds[0];return <Action key={unitId} disabled={busy||!zone} onClick={()=>zone&&dispatch({type:'reserveDeploy',actorId,unitId,zoneId:zone})}>Deploy reserve {unitName(runtime,unitId)}</Action>;})}</div><div className="button-pair"><Action disabled={busy} onClick={()=>dispatch({type:'scenarioReset',actorId})}>Reset scenario snapshot</Action></div><details><summary>Phase 2 event log / {phase.events.length}</summary><div className="event-log">{phase.events.slice(-12).map(event=><p key={event.seq}><b>{event.seq}. {event.type}</b> · {event.summary}<br/>{event.details.join(' ')}</p>)}</div></details></section>;
}
