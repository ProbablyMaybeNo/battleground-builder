import { useEffect, useState } from 'react';
import { MapPin, RotateCw, Undo2 } from 'lucide-react';
import { rosterLook, unitNumbers } from '../../simulation/battleSetupFlow';
import { profileCost, profileStatBonuses } from '../../simulation/content';
import type { BattleSetup, DeployedUnit } from '../../simulation/deployment';
import { guidedDeploymentTurn } from '../../simulation/settlementsDeployment';
import { useBattle } from '../../state/battle';
import { useBattleDraft } from '../../state/battleDraft';
import { Button, Dialog, Field, InlineMessage, Switch } from '../components';
import { NumberField } from '../Controls';
import { SettlementsDeploymentControls } from '../SettlementsBattlePanel';
import UnitMark from './UnitMark';

function DeployCoordinates({ setup, placingId }: { setup: BattleSetup; placingId: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const unit = setup.units.find(candidate => candidate.id === placingId);
  const close = () => { setOpen(false); setError(''); };
  return <>
    <Button onClick={() => setOpen(true)}>Enter coordinates</Button>
    <Dialog open={open} title="Place at coordinates" onClose={close}>
      <p>Enter a clear point on the board for {unit?.profileSnapshot.name ?? 'the selected model'}.</p>
      <form onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        useBattle.getState().place(Number(data.get('x')), Number(data.get('y')));
        const result = useBattle.getState();
        if (result.setup === setup) setError(result.message);
        else { setError(''); if (!result.placingId) close(); }
      }}>
        <Field label="Board X" name="x" type="number" min={0} max={setup.board.width} step="any" required autoFocus />
        <Field label="Board Y" name="y" type="number" min={0} max={setup.board.depth} step="any" required />
        {error && <InlineMessage tone="error">{error}</InlineMessage>}
        <footer><Button type="submit" variant="primary">Place unit</Button><Button onClick={close}>Cancel</Button></footer>
      </form>
    </Dialog>
  </>;
}

/** The docked roster strip. The board stays above it. */
export default function DeployStep({ setup }: { setup: BattleSetup }) {
  const selectedId = useBattle(s => s.selectedId), placingId = useBattle(s => s.placingId);
  const autoAdvance = useBattleDraft(s => s.autoAdvance);
  // The unit card floats over the board, so it closes as soon as a model is armed.
  const [details, setDetails] = useState(false);
  useEffect(() => { if (placingId) setDetails(false); }, [placingId]);
  const numbers = unitNumbers(setup);
  const current = setup.units.find(unit => unit.id === selectedId) ?? null;
  const guided = setup.rulesPack?.deployment;
  const turn = guided ? guidedDeploymentTurn(setup) : undefined;
  const mayPlace = (unit: DeployedUnit) => !guided || !!unit.position || unit.teamId === turn;
  const squadName = (unit: DeployedUnit) => setup.content.teams.find(team => team.id === unit.teamId)?.squads?.find(squad => squad.id === unit.squadId)?.name;

  const choose = (unit: DeployedUnit) => {
    const battle = useBattle.getState();
    if (placingId === unit.id) { battle.arm(null); return; }
    // A reserve model arms placement at once; a placed one is only selected, so a stray click never moves it.
    if (!unit.position && mayPlace(unit)) battle.arm(unit.id);
    else { battle.arm(null); battle.select(unit.id); }
  };

  return <>
    {guided && <div className="deploy-order"><SettlementsDeploymentControls setup={setup} /></div>}
    <div className="deploy-dock">
      <section className="ui-panel ui-panel-main deploy-roster-strip" aria-label="Roster">
        {!setup.units.length && <p className="setup-help">No units in this setup.</p>}
        {setup.teamIds.map(teamId => {
          const team = setup.content.teams.find(candidate => candidate.id === teamId);
          const units = setup.units.filter(unit => unit.teamId === teamId);
          const look = rosterLook(setup.content.teams, teamId);
          return <div key={teamId} className="deploy-team" role="group" aria-label={`${team?.name ?? 'Team'} roster`}>
            <h4><UnitMark look={look} label="" />{team?.name} <small>{units.filter(unit => unit.position).length}/{units.length} placed</small></h4>
            <div className="deploy-chips">{units.map(unit => <button key={unit.id} type="button" className="unit-chip" aria-pressed={placingId === unit.id} data-selected={selectedId === unit.id || undefined} data-placed={!!unit.position || undefined} onClick={() => choose(unit)}>
              <UnitMark look={look} label={numbers[unit.id] ?? '–'} />
              <span><b>{unit.profileSnapshot.name}</b><small>{numbers[unit.id] !== null ? `No. ${numbers[unit.id]} · ` : ''}{squadName(unit) ? `${squadName(unit)} · ` : ''}{unit.position ? '✓ Placed' : placingId === unit.id ? 'Placing' : 'Reserve'}</small></span>
            </button>)}</div>
          </div>;
        })}
      </section>
      <section className="deploy-selected" aria-label="Selected unit">
        {current ? <>
          <p><b>{current.profileSnapshot.name}</b><small>{current.position ? `Placed at ${current.position.x}, ${current.position.y}″` : 'In reserve'} · Facing {current.facing ?? 0}°</small></p>
          <Button aria-label="Rotate unit 90°" onClick={() => useBattle.getState().updateFacing(current.id, ((current.facing ?? 0) + 90) % 360)}><RotateCw size={16} aria-hidden="true" />90°</Button>
          {placingId === current.id ? <Button onClick={() => useBattle.getState().arm(null)}>Stop placing</Button>
            : <Button disabled={!!guided && (!!current.position || !mayPlace(current))} onClick={() => useBattle.getState().arm(current.id)}><MapPin size={16} aria-hidden="true" />{current.position ? 'Move on board' : 'Place on board'}</Button>}
          {placingId && <DeployCoordinates setup={setup} placingId={placingId} />}
          {current.position && <Button disabled={!!guided && guided.order.at(-1) !== current.id} onClick={() => { useBattle.getState().removePosition(current.id); useBattle.getState().select(current.id); }}><Undo2 size={16} aria-hidden="true" />Return to reserve</Button>}
          <details className="unit-details" open={details} onToggle={event => setDetails(event.currentTarget.open)}>
            <summary>Facing, stats &amp; equipment</summary>
            <div className="unit-card">
              <div className="property-line"><span>Base</span><b>{current.baseShape === 'rectangle' ? `${current.baseDiameter} × ${current.baseDepth ?? current.baseDiameter}″` : `Ø ${current.baseDiameter}″`}</b></div>
              {squadName(current) && <div className="property-line"><span>Squad</span><b>{squadName(current)}</b></div>}
              <NumberField label="Live facing" value={current.facing ?? 0} min={0} max={359} suffix="°" onChange={degrees => useBattle.getState().updateFacing(current.id, degrees)} />
              {Object.entries(current.stats).map(([statId, value]) => {
                const definition = setup.content.stats.find(stat => stat.id === statId);
                return <NumberField key={statId} label={definition?.name ?? statId} value={value} min={definition?.min ?? 0} max={definition?.max ?? 120} onChange={next => useBattle.getState().updateStats(current.id, { [statId]: next })} />;
              })}
              <h4>Equipped · {profileCost(setup.content, current.profileSnapshot)} points</h4>
              {(current.profileSnapshot.loadout ?? []).map((entry, i) => <p className="setup-help" key={i}>{entry.quantity} × {setup.content.equipment?.find(item => item.id === entry.equipmentId)?.name ?? 'Missing item'}</p>)}
              {Object.entries(profileStatBonuses(setup.content, current.profileSnapshot)).filter(([, bonus]) => bonus !== 0).map(([id, bonus]) => <p className="setup-help" key={id}>{setup.content.stats.find(stat => stat.id === id)?.name ?? 'Stat'}: {bonus >= 0 ? '+' : ''}{bonus} equipped bonus</p>)}
            </div>
          </details>
        </> : <p className="setup-help">Choose a model above, then click the board.</p>}
        <Switch label="Place next automatically" checked={autoAdvance} onChange={value => useBattleDraft.getState().patch({ autoAdvance: value })} />
      </section>
    </div>
  </>;
}
