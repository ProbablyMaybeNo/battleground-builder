import {useEffect, useState} from 'react';
import type {BattleAction, BattleRuntime} from '../simulation/battleRuntimeTypes';
import {reserveDeploymentError, reserveIsAvailable} from '../simulation/scenarioRuntime';
import {useCombat} from '../state/combat';
import {useSpatial} from '../state/spatial';
import {Action, NumberField} from './Controls';

export default function ReserveControls({runtime, busy, dispatch}: {runtime:BattleRuntime; busy:boolean; dispatch:(action:BattleAction)=>void}) {
  const phase = runtime.phase2!;
  const scenario = phase.configuration.scenarios.find(item => item.id === phase.scenarioId)!;
  const reserves = runtime.setup.units.filter(unit => phase.reserves[unit.id]?.undeployed && phase.reserves[unit.id].reserve && !runtime.eliminated.includes(unit.id));
  const [selected, setSelected] = useState('');
  const unit = reserves.find(unit => unit.id === selected) ?? reserves.find(unit => unit.teamId === runtime.teamOrder[runtime.turnIndex]) ?? reserves[0];
  const rule = scenario.reserves.find(rule => rule.unitIds.includes(unit?.id ?? ''));
  const [selectedZone, setZone] = useState('');
  const zoneId = rule?.entryZoneIds.includes(selectedZone) ? selectedZone : rule?.entryZoneIds[0] ?? '';
  const placement = useCombat(state => state.reservePlacement);
  useEffect(() => {
    if (unit && zoneId) useCombat.getState().prepareReserve(unit.id, zoneId);
    else useCombat.getState().clearReserve();
    return () => useCombat.getState().clearReserve();
  }, [unit?.id, zoneId, runtime]);
  if (!unit || !rule) return <p className="hint">No units waiting in reserve.</p>;
  const unavailable = reserveDeploymentError(runtime, unit.id);
  const ready = !unavailable;
  const preview = placement?.unitId === unit.id && placement.zoneId === zoneId ? placement : null;
  return <section aria-label="Reserve reinforcements">
    <label className="field"><span>Reserve unit</span><select aria-label="Reserve unit" value={unit.id} onChange={event => setSelected(event.target.value)}>
      {reserves.map(unit => <option key={unit.id} value={unit.id}>{unit.profileSnapshot.name} / {unit.teamId} / {unit.id}</option>)}
    </select></label>
    <p className="hint">Arrival: {rule.arrivalBoundary}. Blocked policy: {rule.blockedArrival}. {reserveIsAvailable(runtime, unit.id) ? 'Available.' : 'Waiting for its arrival boundary.'} Deploy during this team’s turn, between activations.</p>
    {unavailable && <p className="hint">{unavailable}</p>}
    <label className="field"><span>Reserve entry zone</span><select aria-label="Reserve entry zone" value={zoneId} onChange={event => setZone(event.target.value)}>
      {rule.entryZoneIds.map(id => <option key={id} value={id}>{runtime.setup.board.markers.find(marker => marker.id === id)?.name ?? id}</option>)}
    </select></label>
    {preview && <>
      {(['x','y','z'] as const).map(axis => <NumberField key={axis} label={`Reserve ${axis.toUpperCase()}`} value={preview.position[axis]} max={axis === 'x' ? runtime.setup.board.width : axis === 'y' ? runtime.setup.board.depth : 120} step={0.25} onChange={value => useCombat.getState().previewReserveAt({...preview.position, [axis]:value})}/>)}
      <Action disabled={busy || !ready} onClick={() => {useSpatial.getState().clear();useCombat.getState().armReserve(!preview.armed);}}>{preview.armed ? 'Cancel reserve board pick' : 'Pick reserve position on board'}</Action>
      <p className="hint" role="status">{preview.armed ? 'Click the board to preview entry; then confirm deployment.' : preview.error ?? 'Legal reserve entry position.'}</p>
      <Action disabled={busy || !ready || !!preview.error || preview.armed} onClick={() => dispatch({type:'reserveDeploy', unitId:unit.id, zoneId, position:preview.position})}>Confirm reserve deployment</Action>
      <Action disabled={busy || !ready} onClick={() => dispatch({type:'reserveDeploy', unitId:unit.id, zoneId})}>Attempt automatic reserve entry</Action>
    </>}
    <p className="hint">Automatic entry tries the center and nearby grid positions. If no automatic entry is found in any allowed zone, the blocked policy applies. You can choose a precise position first.</p>
  </section>;
}
