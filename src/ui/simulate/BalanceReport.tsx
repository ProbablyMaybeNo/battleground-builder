import { useEffect, useMemo, useRef, useState } from 'react';
import { emptyBoard } from '../../domain/model';
import type { Heatmap, SimulationRunResult, VariantResult } from '../../simulation/simulateV2/types';
import type { SavedBoardEntry } from '../../state/simulateBoards';
import { comparisonLabel, downloadReport } from './reportExport';
import { useRulesets } from './RulesetsProvider';
import type { Progress } from './RunBar';
import SimulationBoard from './SimulationBoard';

const percent = (rate: number) => Number((rate * 100).toFixed(1)) + '%';
const label = (v: VariantResult) => `Variant ${v.id} (${v.value})`;
const layers = { kills: 'Kills', hits: 'Hits', movement: 'Movement', objectives: 'Objectives' };
type Layer = Heatmap['layer'];
const layerIds = Object.keys(layers) as Layer[];

interface Props {
  result: SimulationRunResult;
  entries: SavedBoardEntry[];
  progress?: Progress;
  failure: string;
  hint?: string;
  run: () => void;
  cancel: () => void;
  edit: (compare?: boolean) => void;
}

export function Spread({ result, inspected, inspect }: {
  result: SimulationRunResult; inspected: VariantResult; inspect: (v: VariantResult) => void;
}) {
  const { variants } = result;
  const comparison = comparisonLabel(result);
  const peak = Math.max(...variants.map(v => v.netOutcomeRate)) || 1;
  return <>
    <section className="report-card spread">
      <div className="report-line"><h2>{variants.length}-Variant Spread</h2>
        <span title={comparison}>{comparison ?? 'Baseline'}</span></div>
      <ul aria-label="Net outcome by variant">
        {variants.map(v => <li key={v.id} aria-current={v === inspected}>
          <button type="button" aria-pressed={v === inspected} onClick={() => inspect(v)}
            aria-label={`Inspect ${label(v)}, net outcome ${percent(v.netOutcomeRate)}`}>
            <span className="bar-track">
              <strong>{percent(v.netOutcomeRate)}</strong>
              <span className="spread-bar" style={{ height: v.netOutcomeRate / peak * 100 + '%' }}/>
            </span>
            <span title={label(v)}>{v.id} ({v.value})</span>
          </button>
        </li>)}
      </ul>
    </section>
    <section className="inspect-picker" aria-label="Inspect on Board">
      <h2>Inspect on Board</h2>
      <div>{variants.map(v => <button key={v.id} aria-pressed={inspected === v}
        onClick={() => inspect(v)} title={label(v)}>{v.id} {v.value}</button>)}</div>
    </section>
  </>;
}

function Funnel({ variant }: { variant: VariantResult }) {
  function row(name: string, rate: number, key: number) {
    return <tr key={key}><th scope="row" title={name}>{name}</th><td>{percent(rate)}</td>
      <td aria-hidden="true"><div><span style={{ width: rate * 100 + '%' }}/></div></td></tr>;
  }
  return <div className="report-card funnel">
    <table>
      <caption>Step-by-Step Funnel · {label(variant)}</caption>
      <tbody>{variant.funnel.map(f => row(f.label, f.passRate, f.stepIndex))}</tbody>
      <tfoot>{row('Net Outcome', variant.netOutcomeRate, -1)}</tfoot>
    </table>
  </div>;
}

function ReportActions({ result, edit, progress }: Pick<Props, 'result' | 'edit' | 'progress'>) {
  const { snapshotCount, saveSnapshot } = useRulesets();
  const [feedback, setFeedback] = useState('');
  return <footer className="report-actions">
    <p role={feedback.startsWith('⚠') ? 'alert' : 'status'}>{feedback}</p>
    <div>
      <button disabled={!!progress} className="primary" onClick={() => edit(true)}>Tweak Variants</button>
      <button disabled={!!progress} onClick={() => setFeedback(saveSnapshot(result)
        ? '✓ Snapshot saved' : '⚠ Snapshot could not be saved. Check browser storage.')}>
        Save Snapshot{snapshotCount > 0 && <span> ({snapshotCount})</span>}
      </button>
      <button disabled={!!progress} onClick={() => {
        try { downloadReport(result); setFeedback('✓ CSV download started'); }
        catch { setFeedback('⚠ CSV download failed. Try again.'); }
      }}>Export CSV</button>
    </div>
  </footer>;
}

function Summary({ result, progress, run, cancel, hint, failure, edit }: Props) {
  const { partial, variants, mechanics } = result;
  const title = 'Mechanic Test: ' + mechanics.map(m => m.name).join(' → ') + ' · ' +
    (result.setup.spread.enabled ? result.setup.spread.variants.length + ' Variants' : 'Baseline');
  return <header className="report-summary" data-busy={!!progress || !!partial || !!failure}>
    {progress ? <>
      <strong>Running… {progress.done}/{progress.total}</strong>
      <progress role="progressbar" aria-label="Simulation progress" max={progress.total} value={progress.done}/>
      <button autoFocus onClick={cancel}>Cancel</button>
    </> : <>
      <strong className="report-status">{partial ? `Stopped at ${partial.completed}/${partial.total}`
        : `Done · ${variants.length * result.setup.runsPerVariant} runs`}</strong>
      <span title={title}>{title}</span>
      <button onClick={() => edit()}>{result.setup.spread.enabled ? 'Edit Setup' : 'Back to Setup'}</button>
      <button className="rerun" disabled={!!hint} title={hint ?? 'Run current setup'} onClick={run}>
        {failure ? 'Try again' : '↻ Re-run'}
      </button>
    </>}
  </header>;
}

export default function BalanceReport(props: Props) {
  const { result, entries, progress, hint, failure } = props;
  const { resultSaved } = useRulesets();
  const { variants, setup, partial } = result;
  const source = entries.find(e => e.id === setup.boardRef?.id && e.source === setup.boardRef.source
    && e.board.width === result.board.width && e.board.depth === result.board.depth)?.board;
  const board = useMemo(() => source ?? { ...emptyBoard(result.board.width, result.board.depth), name: result.board.name },
    [source, result.board]);
  const [variant, setVariant] = useState(variants[0]);
  const [layer, setLayer] = useState<Layer>('kills');
  const [turn, setTurn] = useState(0);
  const [playing, setPlaying] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const { frames, turns } = variant.samples[0];
  const map = variant.heatmap.find(h => h.layer === layer)!;
  const quantity = map.cells.reduce((sum, c) => sum + c.count, 0);

  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    if (!playing) return;
    if (turn >= turns || progress) { setPlaying(false); return; }
    const timer = setTimeout(() => setTurn(turn + 1), 900);
    return () => clearTimeout(timer);
  }, [turn, turns, playing, progress]);

  function step(next: number) { setPlaying(false); setTurn(next); }
  function inspect(next: VariantResult) { setVariant(next); step(0); }

  return <div className="balance-workspace">
    <Summary {...props}/>
    <section className="report-board" aria-label={result.board.name + ' heatmap'}>
      <div className="heatmap-controls">
        <div role="group" aria-label="Heatmap layer">
          {layerIds.map(id => <button key={id} data-layer={id} aria-pressed={id === layer}
            onClick={() => setLayer(id)}>{id === 'kills' && 'Heatmap: '}{layers[id]}</button>)}
        </div>
        <strong>Inspecting: {label(variant)}</strong>
        <select aria-label="Heatmap layer" data-layer={layer} value={layer} onChange={e => setLayer(e.target.value as Layer)}>
          {layerIds.map(id => <option key={id} value={id}>{layers[id]}</option>)}
        </select>
        <select aria-label="Inspect on Board" value={variant.id} onChange={e => inspect(variants[e.target.selectedIndex])}>
          {variants.map(v => <option key={v.id} value={v.id}>{label(v)}</option>)}
        </select>
      </div>
      <div className="sim-viewport">
        <SimulationBoard board={board} map={map} units={frames[turn].units}/>
        <span className="heatmap-count" role="status">{layers[layer]} · {quantity}</span>
      </div>
    </section>
    <aside className="sim-report" aria-label="Balance Report">
      <div className="report-line">
        <h1 ref={heading} tabIndex={-1}>Balance Report</h1>
        <span>Net outcome %</span>
      </div>
      {failure && <p role="alert">{failure}</p>}
      {hint && <p>Re-run unavailable. {hint}</p>}
      {!resultSaved && <p role="alert">⚠ Browser storage unavailable. This report will only last until reload.</p>}
      {!source && <p>Saved board unavailable. Showing the original board dimensions without terrain.</p>}
      {partial && <p>Partial results · {variants.map(v => v.id + ' ' + v.runs).join(' · ')} runs</p>}
      <Spread result={result} inspected={variant} inspect={inspect}/>
      <Funnel variant={variant}/>
      <section className="report-card balance-callout">
        <h2>✓ Balance Callout</h2><p>{result.callout}</p>
      </section>
      <ReportActions {...props}/>
    </aside>
    <section aria-label="Replay" className="replay-bar">
      <button className="primary" aria-label={playing ? 'Pause' : 'Play'} disabled={!!progress || !turns}
        onClick={() => { if (turn === turns) setTurn(0); setPlaying(!playing); }}>{playing ? '⏸' : '▶'}</button>
      <span>Sample Run #1 / {variant.runs} · {label(variant)} · Turn {turn} of {turns} · Read-only replay</span>
      <button disabled={!turn} onClick={() => step(turn - 1)}>◀ Step</button>
      <button disabled={turn === turns} onClick={() => step(turn + 1)}>Step ▶</button>
    </section>
  </div>;
}
