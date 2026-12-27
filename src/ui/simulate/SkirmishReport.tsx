import type { SkirmishSummary } from '../../simulation/simulateV2/skirmishTypes';
import { useRulesets } from './RulesetsProvider';
import type { Progress } from './RunBar';

export default function SkirmishReport({ summary, board, partial, edit, run, hint, progress, cancel, failure }: {
  summary: SkirmishSummary; board: string; partial?: { completed: number; total: number }; progress?: Progress;
  edit: () => void; run: () => void; cancel: () => void; hint?: string; failure: string;
}) {
  const { resultSaved } = useRulesets();
  return <section className="report-empty sk-report">
    <h1>Full Skirmish · {summary.matches} matches</h1>
    <p>{board}{partial && ' · Partial report (' + summary.matches + '/' + partial.total + ')'}</p>
    <div className="sk-scores">
      <div data-team="A"><strong>Team A · {summary.teamAWins} wins</strong>Avg VP {summary.avgTeamAVp.toFixed(1)}</div>
      <div data-team="B"><strong>Team B · {summary.teamBWins} wins</strong>Avg VP {summary.avgTeamBVp.toFixed(1)}</div>
      <div><strong>Draws · {summary.draws}</strong></div>
    </div>
    {!resultSaved && <p role="alert">Browser storage unavailable. This report will only last until reload.</p>}
    {failure && <p role="alert">{failure}</p>}
    {hint && <p>Re-run unavailable. {hint}</p>}
    {progress ? <>
      <progress aria-label="Simulation progress" max={progress.total} value={progress.done}/>
      <button onClick={cancel}>Cancel</button>
    </> : <>
      <button onClick={() => edit()}>Edit Setup</button>
      <button className="primary" disabled={!!hint} onClick={run}>Re-run</button>
    </>}
  </section>;
}
