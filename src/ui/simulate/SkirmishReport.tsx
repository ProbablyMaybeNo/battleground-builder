import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Board } from '../../domain/model';
import { Pause, Play, RotateCcw, StepBack, StepForward } from 'lucide-react';
import { biasWarnings, wilson } from '../../simulation/simulateV2/skirmishEngine';
import type { SkirmishSetup, SkirmishSummary } from '../../simulation/simulateV2/skirmishTypes';
import type { ReplayFrame, SkirmishRun } from '../../simulation/simulateV2/types';
import type { SavedBoardEntry } from '../../state/simulateBoards';
import { snapshotKey } from '../../state/simulateRulesets';
import ReportBoard, { useReportBoard } from './ReportBoard';
import { downloadSkirmishReport } from './reportExport';
import { useRulesets } from './RulesetsProvider';
import type { Progress } from './RunBar';

const percent = (rate: number) => Number((rate * 100).toFixed(1)) + '%';
const average = (value: number) => Number(value.toFixed(2));

function Overview({ summary: s }: { summary: SkirmishSummary }) {
  const outcomes = [
    { team: 'A', label: 'Team A win', count: s.teamAWins, rate: s.teamAWinRate, ci: s.teamAWinRateCi95 },
    { team: 'B', label: 'Team B win', count: s.teamBWins, rate: s.teamBWinRate, ci: s.teamBWinRateCi95 },
    { label: 'Draw', count: s.draws, rate: s.drawRate, ci: wilson(s.draws, s.matches) },
  ];
  return <section className="report-card sk-scores">
    <div className="report-line"><h2>Win rate</h2><span>95% CI · Wilson</span></div>
    {outcomes.map(({ team, label, count, rate, ci }) => <div key={label} data-team={team} className="sk-outcome">
      <div className="report-line"><strong>{label} · {count}/{s.matches}</strong><b>{percent(rate)}</b></div>
      <div className="sk-track" aria-hidden="true"><div style={{ width: rate * 100 + '%' }}/></div>
      <small>95% CI {percent(ci[0])}–{percent(ci[1])}</small>
    </div>)}
    <div className="report-line sk-pace">
      <span>Avg rounds <b>{average(s.avgRounds)}</b></span>
      <span>Wipeout rate <b>{percent(s.wipeoutRate)}</b></span>
    </div>
  </section>;
}

function takeaway(summary: SkirmishSummary, firstTurn: SkirmishSetup['firstTurn']) {
  const warning = biasWarnings(summary.sideBias, firstTurn);
  if (warning) return warning;
  const gap = summary.teamAWinRate - summary.teamBWinRate;
  const lead = gap ? 'Team ' + (gap > 0 ? 'A' : 'B') + ' led by ' + average(Math.abs(gap) * 100) + ' percentage points.'
    : 'The teams won equally often.';
  return lead + (summary.sideBias.enabled ? ' Neither side had a clear advantage.' : ' Sides were not compared.');
}

function BiasCheck({ summary }: { summary: SkirmishSummary }) {
  const bias = summary.sideBias;
  const paired = bias.enabled && summary.matches > 1;
  return <details className="report-card sk-bias">
    <summary>Side-swap bias check</summary>
    <dl>
      <dt>Auto-swap sides</dt><dd>{bias.enabled ? 'On · Paired' : 'Off'}</dd>
      <dt>Team A in its own area <small>(normal)</small></dt><dd>{percent(bias.normalTeamAWinRate)}</dd>
      <dt>Team A in Team B’s area <small>(swapped)</small></dt><dd>{paired ? percent(bias.swappedTeamAWinRate) : '—'}</dd>
      <dt>Difference <small>(own area − Team B’s area)</small></dt><dd>{paired ? (bias.delta > 0 ? '+' : '') + average(bias.delta * 100) + ' pp' : '—'}</dd>
      <dt>First-turn win rate</dt><dd>{percent(bias.firstTurnWinRate)}</dd>
    </dl>
  </details>;
}

function Scoring({ summary: s }: { summary: SkirmishSummary }) {
  return <>
    <details className="report-card sk-scoring">
      <summary>Victory points</summary>
      <table aria-label="Average victory points">
        <thead><tr><th scope="col">Scoring</th><th scope="col" data-team="A">Team A</th><th scope="col" data-team="B">Team B</th></tr></thead>
        <tbody>
          <tr><th scope="row">Avg Total VP</th><td>{average(s.avgTeamAVp)}</td><td>{average(s.avgTeamBVp)}</td></tr>
          <tr><th scope="row">Avg Objective VP</th><td>{average(s.avgTeamAObjectiveVp)}</td><td>{average(s.avgTeamBObjectiveVp)}</td></tr>
          <tr><th scope="row">Avg Kill VP</th><td>{average(s.avgTeamAKillVp)}</td><td>{average(s.avgTeamBKillVp)}</td></tr>
        </tbody>
      </table>
    </details>
    <details className="report-card sk-scoring">
      <summary>Per-marker breakdown</summary>
      {s.perMarker.length ? <table className="sk-markers" aria-label="Per-marker breakdown">
        <thead><tr><th scope="col">Marker</th><th scope="col">Type</th>
          <th scope="col" data-team="A">Team A<br/>Avg VP</th><th scope="col" data-team="B">Team B<br/>Avg VP</th>
          <th scope="col">Contested rounds</th></tr></thead>
        <tbody>{s.perMarker.map(m => <tr key={m.markerId}>
          <th scope="row">{m.label}</th><td>{m.kind === 'objective' ? 'Objective' : 'Terminal'}</td>
          <td>{average(m.avgTeamAVp)}</td><td>{average(m.avgTeamBVp)}</td><td>{m.contestedRounds}</td>
        </tr>)}</tbody>
      </table> : <p>No objectives or terminals in this run.</p>}
    </details>
  </>;
}

function eventsText({ turn, events }: ReplayFrame) {
  if (!turn) return 'Deployment';
  const counts = { move: 0, hit: 0, kill: 0, objective: 0 };
  for (const event of events) counts[event.type]++;
  return Object.entries(counts).filter(([, count]) => count)
    .map(([type, count]) => count + ' ' + type + (count === 1 ? '' : 's')).join(' · ') || 'No events';
}

function Replay({ result, board, progress }: Pick<Props, 'result' | 'progress'> & { board: Board }) {
  const { samples, heatmap } = result.skirmish;
  const [index, setIndex] = useState(0);
  const [turn, setTurn] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timeline = useRef<HTMLInputElement>(null);
  const sample = samples[index];
  const frame = sample?.frames[turn];
  const end = sample?.turns ?? 0;

  useEffect(() => {
    if (!playing) return;
    if (turn >= end || progress) { setPlaying(false); return; }
    const timer = setTimeout(() => setTurn(turn + 1), 900);
    return () => clearTimeout(timer);
  }, [turn, end, playing, progress]);

  function seek(next: number, keyboardStep = false) {
    setPlaying(false);
    setTurn(next);
    if (keyboardStep && (next === 0 || next === end)) timeline.current?.focus();
  }
  return <>
    <ReportBoard cameraControls board={board} name={result.board.name} maps={heatmap} playing={playing} units={frame?.units ?? []}
      inspecting={sample ? 'Match ' + (sample.index + 1) + (sample.swappedSides ? ' · Swapped' : ' · Normal') : 'All matches'}/>
    {frame && <section className="replay-bar sk-replay" aria-label="Replay">
      <div className="report-line">
        <select aria-label="Replay sample" value={index} onChange={e => { setIndex(Number(e.target.value)); seek(0); }}>
          {samples.map((s, i) => <option key={s.index} value={i}>Sample {i + 1}</option>)}
        </select>
        <button aria-label="Reset" title="Reset" onClick={() => seek(0)}><RotateCcw size={16}/></button>
        <button aria-label="Step Back" title="Step Back" disabled={!turn} onClick={e => seek(turn - 1, e.detail === 0)}><StepBack size={16}/></button>
        <button className="primary" aria-label={playing ? 'Pause' : 'Play'} disabled={!!progress || !end}
          onClick={() => { if (turn === end) setTurn(0); setPlaying(!playing); }}>
          {playing ? <Pause size={16}/> : <Play size={16}/>}
        </button>
        <button aria-label="Step Forward" title="Step Forward" disabled={turn === end}
          onClick={e => seek(turn + 1, e.detail === 0)}><StepForward size={16}/></button>
        <input ref={timeline} type="range" aria-label="Replay timeline" min={0} max={end} value={turn}
          aria-valuetext={`Round ${frame.turn} of ${end}`} onChange={e => seek(e.target.valueAsNumber)}/>
      </div>
      <div className="report-line">
        <p>Round {frame.turn} of {end} · {eventsText(frame)}</p>
        <small>Read-only replay</small>
      </div>
    </section>}
  </>;
}

export function SkirmishSnapshots({ current, load, busy, showEmpty }: {
  current?: string; load: (key?: string) => void; busy: boolean; showEmpty?: boolean;
}) {
  const { snapshots, deleteSnapshot } = useRulesets();
  const [error, setError] = useState(false);
  const saved = snapshots.filter((s): s is typeof s & SkirmishRun => !!s.skirmish).reverse();
  if (!saved.length && !showEmpty) return null;
  return <details className="report-card sk-snapshots" aria-label="Skirmish snapshots">
    <summary>Skirmish snapshots ({saved.length})</summary>
    {!saved.length && <p>No snapshots saved yet.</p>}
    {error && <p role="alert">Could not delete snapshot. Check browser storage.</p>}
    {saved.map(s => {
      const key = snapshotKey(s);
      const name = s.snapshotName ?? s.board.name + ' · ' + s.skirmish.matches + ' matches';
      return <div className="report-line" key={key}>
        <div>{name}<small>{new Date(s.savedAt ?? s.completedAt).toLocaleString()}</small></div>
        <button disabled={busy || current === key} onClick={() => load(key)}
          aria-label={'Load snapshot ' + name}>{current === key ? 'Loaded' : 'Load'}</button>
        <button disabled={busy} onClick={() => setError(!deleteSnapshot(key))}
          aria-label={'Delete snapshot ' + name}>Delete</button>
      </div>;
    })}
  </details>;
}

interface Props {
  result: SkirmishRun;
  entries: SavedBoardEntry[];
  progress?: Progress;
  edit: () => void;
  run: () => void;
  cancel: () => void;
  hint?: string;
  failure: string;
  children: ReactNode;
  closeSnapshot?: () => void;
}

export default function SkirmishReport({ result, entries, edit, run, hint, progress, cancel, failure, children, closeSnapshot }: Props) {
  const { resultSaved, saveSnapshot } = useRulesets();
  const { skirmish: summary, partial } = result;
  const { board, source } = useReportBoard(result, entries);
  const heading = useRef<HTMLHeadingElement>(null);
  const [feedback, setFeedback] = useState('');
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);

  return <div className="balance-workspace sk-report">
    <header className="report-summary" data-busy={!!progress}>
      {progress ? <>
        <strong>Running… {progress.done}/{progress.total}</strong>
        <progress aria-label="Simulation progress" max={progress.total} value={progress.done}/>
        <button autoFocus onClick={cancel}>Cancel</button>
      </> : <>
        <h1 ref={heading} tabIndex={-1}>Full Skirmish · {summary.matches} matches</h1>
        <span title={result.board.name}>{result.board.name}</span>
        <button onClick={() => edit()}>Edit Setup</button>
        <button className="rerun" disabled={!!hint} title={hint ?? 'Run current setup'} onClick={run}>Re-run</button>
      </>}
    </header>
    <aside className="sim-report" tabIndex={0} aria-label="Balance report">
      <div className="report-line"><h2>Balance Report</h2><span>Seed {result.seed}</span></div>
      {feedback && <p role={feedback.startsWith('⚠') ? 'alert' : 'status'}>{feedback}</p>}
      {closeSnapshot && <div className="report-line"><b>Viewing snapshot</b>
        <button disabled={!!progress} onClick={closeSnapshot}>Close snapshot</button>
        <p>Re-run uses the current setup.</p></div>}
      {partial && <p>Partial report ({partial.completed}/{partial.total})</p>}
      {failure && <p role="alert">{failure}</p>}
      {hint && <p>Re-run unavailable. {hint}</p>}
      {!resultSaved && !closeSnapshot && <p role="alert">Browser storage unavailable. This report will only last until reload.</p>}
      {!source && <p>Saved board unavailable. Showing the original board dimensions without terrain.</p>}
      <Overview summary={summary}/>
      <section className="report-card balance-callout">
        <h2>Balance Callout</h2><p>{takeaway(summary, result.setup.firstTurn)}</p>
      </section>
      <BiasCheck summary={summary}/>
      <Scoring summary={summary}/>
      {children}
      <footer className="report-actions"><div>
        <button disabled={!!progress} onClick={() => setFeedback(saveSnapshot(result)
          ? '✓ Snapshot saved' : '⚠ Snapshot could not be saved. Check browser storage.')}>Save Snapshot</button>
        <button disabled={!!progress} onClick={() => {
          try { downloadSkirmishReport(result); setFeedback('✓ CSV download started'); }
          catch { setFeedback('⚠ CSV download failed. Try again.'); }
        }}>Export CSV</button>
      </div></footer>
    </aside>
    <Replay {...{ result, board, progress }}/>
  </div>;
}
