import { rosterLook } from '../../simulation/battleSetupFlow';
import type { BattleSetup } from '../../simulation/deployment';
import { useBattleNav, type SetupStep } from '../../state/battleNav';
import BoardCheck from '../BoardCheck';
import { Button, InlineMessage } from '../components';
import { openGameSystem, TURN_NAMES } from './RulesStep';
import UnitMark from './UnitMark';
import type { SetupRules } from './useSetupRules';

export const STEP_NAMES: Record<SetupStep, string> = { teams: 'Teams', deploy: 'Deploy', rules: 'Rules', review: 'Review & start' };

export default function ReviewStep({ setup, state, name }: { setup: BattleSetup; state: SetupRules; name: string }) {
  const { rules } = state;
  const objective = setup.board.markers.find(marker => marker.id === rules.objectiveId);
  const summary: Array<[string, string]> = setup.rulesPack
    ? [['Rules pack', state.pack?.name ?? setup.rulesPack.id]]
    : [
      ['Turn order', TURN_NAMES[rules.turnMode ?? 'team']],
      ['Objective', objective ? `${objective.name} · ${rules.objectivePoints} points to win` : 'None'],
      ['Round limit', rules.roundLimit ? `${rules.roundLimit} rounds` : 'No limit'],
      ['Seed', String(state.choices.seed)],
      ['Attack check', rules.attack.name],
      ['Hacking check', rules.hacking.name],
      ['Overrides', `${Object.keys(state.choices.overrides).length} for this battle`],
    ];
  return <div className="setup-columns">
    <section className="ui-panel ui-panel-main setup-panel" aria-label="Deployment readiness">
      <h3>Readiness</h3>
      <ul className="readiness">{state.items.map(item => <li key={item.id} data-ready={item.ready || undefined}>
        <span className="readiness-state"><span aria-hidden="true">{item.ready ? '✓' : '✗'}</span> {item.ready ? 'Ready' : 'Missing'}</span>
        <span>{item.text}</span>
        {!item.ready && (item.fix
          ? <Button variant="tertiary" onClick={() => useBattleNav.getState().show({ view: 'setup', step: item.fix! })}>Fix in {STEP_NAMES[item.fix]}</Button>
          : <Button variant="tertiary" onClick={openGameSystem}>Open Library</Button>)}
      </li>)}</ul>
      {state.packageProblem && <InlineMessage tone="warning">{state.packageProblem}</InlineMessage>}
      <p className="setup-help">Coherency uses connected squad members within the configured distance.</p>
      <BoardCheck board={setup.board} />
    </section>
    <section className="ui-panel ui-panel-main setup-panel" aria-label="Summary">
      <h3>{name || 'Untitled battle'}</h3>
      <ul className="summary-teams">{setup.teamIds.map(id => {
        const team = setup.content.teams.find(candidate => candidate.id === id);
        return <li key={id}><UnitMark look={rosterLook(setup.content.teams, id)} label={team?.name.trim().charAt(0).toUpperCase() ?? '?'} />{team?.name} · {setup.units.filter(unit => unit.teamId === id).length} models</li>;
      })}</ul>
      <dl className="rule-summary">{summary.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
    </section>
  </div>;
}
