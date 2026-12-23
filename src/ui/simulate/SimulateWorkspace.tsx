import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Grid2X2 } from 'lucide-react';
import { useAccountEmail } from '../../account/useAccountEmail';
import BoardScene from '../../scene/BoardScene';
import { accountBoards, markerTokens, mergeBoards, readSavedBoards, type SavedBoardEntry } from '../../state/simulateBoards';
import CanvasBoundary from '../CanvasBoundary';
import { goToWorkspace } from '../shell/navigate';
import { useRulesets, useRulesetsDrawer, useRulesetsStore } from './RulesetsProvider';
import { Html, Line } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import type { Board } from '../../domain/model';
import { parseSimulateView } from '../../state/workspaceRouting';
import { runSimulation } from '../../simulation/simulateV2/engine';
import { clearPath, obstacles, spawnUnits } from '../../simulation/simulateV2/spatial';
import type { ReplayUnit } from '../../simulation/simulateV2/types';
import TestSequence from './TestSequence';
import CompareVariants from './CompareVariants';
import TestUnits from './TestUnits';
import RunBar, { type Progress } from './RunBar';
import ReportSummary from './ReportSummary';
import BoardDropdown from './BoardDropdown';

function useBoards() {
  const email = useAccountEmail();
  const [local, setLocal] = useState(readSavedBoards);
  const [cloud, setCloud] = useState<{ email: string; entries: SavedBoardEntry[]; error?: boolean }>();
  useEffect(() => {
    let live = true;
    const refresh = () => {
      setLocal(readSavedBoards());
      if (email) void accountBoards().then(entries => {
        if (live) setCloud({ email, entries });
      }).catch(() => { if (live) setCloud({ email, entries: [], error: true }); });
    };
    refresh();
    window.addEventListener('bgb:account-save-updated', refresh);
    return () => { live = false; window.removeEventListener('bgb:account-save-updated', refresh); };
  }, [email]);
  // A cached account save is private. Only include it when the current account owns that item.
  const remote = email && cloud?.email === email ? cloud : undefined;
  const entries = useMemo(() => {
    const owned = new Set(remote?.entries.map(entry => entry.accountItemId));
    return mergeBoards([...local.filter(e => e.source !== 'account' || owned.has(e.accountItemId)), ...(remote?.entries ?? [])]);
  }, [local, remote]);
  return { entries, loading: email && !remote, error: remote?.error };
}

function SightLines({ board, units }: { board: Board; units: ReplayUnit[] }) {
  const canvas = useThree(state => state.gl.domElement);
  const color = getComputedStyle(canvas).getPropertyValue('--sim-color-accent').trim();
  const solids = obstacles(board);
  const teamB = units.filter(u => u.team === 'B');
  return units.filter(u => u.team === 'A').slice(0, 3).map((a, i) => {
    const b = teamB[i];
    if (!b || !clearPath(a, b, solids)) return null;
    return <Line key={a.id} points={[[a.x, .3, a.y], [b.x, .3, b.y]]}
      color={color} transparent opacity={.55} dashed dashSize={.55} gapSize={.25}/>;
  });
}

const Preview = memo(function Preview({ selected, units }: { selected?: SavedBoardEntry; units: ReplayUnit[] }) {
  const board = selected?.board;
  const tokens = useMemo(() => board ? markerTokens(board) : [], [board]);
  const preview = useMemo(() => {
    if (!board) return;
    const symbols = new Map(tokens.map(token => [token.id, token.symbol]));
    return { ...board, markers: board.markers.map(m => symbols.has(m.id) ? { ...m, symbol: symbols.get(m.id) } : m) };
  }, [board, tokens]);
  return <section className="sim-preview" aria-label="Board preview">
    <header>
      <h2 title={board?.name}>{board ? board.name + ' — Preview' : 'Board preview'}</h2>
      <span className="sim-badge">Automated · No manual moves</span>
      {board && <div className="sim-legend" aria-label="Board legend" role="group">
        {(['A', 'B'] as const).map(team => {
          const count = units.filter(u => u.team === team).length;
          return count > 0 && <span data-team={team} key={team}>Team {team} ({count === 1 ? '1' : '1–' + count})</span>;
        })}
        {tokens.map(t => <span key={t.id} title={t.type}>{t.symbol}</span>)}
      </div>}
    </header>
    <div className="sim-viewport">
      {preview ? <CanvasBoundary><BoardScene previewBoard={preview} readOnly>
        <SightLines board={preview} units={units}/>
        {units.map(u => <Html key={u.id} position={[u.x, .3, u.y]} center zIndexRange={[4, 3]} style={{ pointerEvents: 'none' }}>
          <div className="sim-position" data-team={u.team}>
            {u.number === 1 && <span>SPAWN {u.team}</span>}
            <b aria-label={'Team ' + u.team + ' unit ' + u.number}>{u.number}</b>
          </div>
        </Html>)}
      </BoardScene></CanvasBoundary> :
        <div className="sim-empty"><Grid2X2 size={44} strokeWidth={1.3}/>
          <h2>Preview your board here</h2>
          <p>Save a board in Board Builder to see its terrain and markers.</p>
        </div>}
    </div>
  </section>;
});

function Workspace() {
  const { entries, loading, error } = useBoards();
  const { setup, updateSetup, rulesets, saveResult } = useRulesets();
  const { setRunning } = useRulesetsDrawer();
  const [view, setView] = useState(() => parseSimulateView(location.hash));
  const [progress, setProgress] = useState<Progress>();
  const [status, setStatus] = useState('');
  const [failure, setFailure] = useState('');
  const controller = useRef<AbortController | null>(null);
  const ref = setup.boardRef;
  const selected = entries.find(e => e.id === ref?.id && e.source === ref.source) ?? entries[0];
  const deployment = useMemo(() => {
    try { return { units: selected ? spawnUnits(selected.board, setup.testUnits) : [] }; }
    catch (error) { return { units: [], hint: (error as Error).message }; }
  }, [selected, setup.testUnits]);

  useEffect(() => {
    function follow() {
      controller.current?.abort();
      setView(parseSimulateView(location.hash));
    }
    window.addEventListener('hashchange', follow);
    return () => {
      window.removeEventListener('hashchange', follow);
      controller.current?.abort();
      setRunning(false);
    };
  }, [setRunning]);

  useEffect(() => {
    if (loading || error || progress || !selected || (ref?.id === selected.id && ref.source === selected.source)) return;
    if (ref) setStatus('Saved board unavailable. Selected ' + selected.name + '.');
    updateSetup({ boardRef: { id: selected.id, source: selected.source } });
  }, [selected, ref, progress, loading, error, updateSetup]);

  const hint = !selected ? 'Select a saved board to run.' : !setup.sequence.length ? 'Add a step to run.'
    : deployment.hint ?? (!['A', 'B'].every(team => setup.testUnits.some(u => u.team === team))
      ? 'Add units to both teams in My Rulesets.' : undefined);

  async function run() {
    if (!selected || hint || controller.current) return;
    const abort = new AbortController();
    controller.current = abort;
    const total = setup.runsPerVariant * (setup.spread.enabled ? setup.spread.variants.length : 1);
    const mechanics = rulesets.find(r => r.id === setup.rulesetId)!.mechanics;
    setRunning(true);
    setFailure('');
    setProgress({ done: 0, total });
    setStatus(`Running 0 of ${total} simulations.`);
    let milestone = 0;
    try {
      // Give the browser a paint even when all ten runs fit in one batch.
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const boardRef = { id: selected.id, source: selected.source };
      const result = await runSimulation({ board: selected.board, setup: { ...setup, boardRef }, mechanics, seed: 42 }, {
        signal: abort.signal, onProgress(done) {
          setProgress({ done, total });
          const tenth = Math.floor(done * 10 / total);
          if (tenth > milestone && done < total) {
            milestone = tenth;
            setStatus(`Running ${done} of ${total} simulations.`);
          }
        },
      });
      abort.signal.throwIfAborted();
      saveResult(result);
      setStatus(`Simulation complete. ${total} runs.`);
      location.hash = 'simulate/report';
    } catch (error) {
      if (abort.signal.aborted) setStatus('Simulation cancelled.');
      else {
        setFailure('⚠ Simulation failed. ' + (error as Error).message);
        setStatus('Simulation failed.');
      }
    } finally {
      controller.current = null;
      setProgress(undefined);
      setRunning(false);
    }
  }

  return <div className="sim-workspace" data-theme="simulate-v2">
    <div className="sim-live" aria-live="polite" aria-atomic="true">{status}</div>
    {view === 'report' ? <ReportSummary/> : <>
      <aside className="sim-rail" aria-labelledby="sim-title">
        <fieldset disabled={!!progress}>
          <header><h1 id="sim-title">Simulation setup</h1><span>Step 1–5</span></header>
          <section>
            <h2>1 · Board</h2>
            {selected ? <BoardDropdown entries={entries} selected={selected}
              onSelect={({ id, source }) => updateSetup({ boardRef: { id, source } })}/> :
              loading ? <p role="status">Loading saved boards…</p> :
              <div className="sim-board-empty">
                <p>No saved boards yet</p>
                <button onClick={() => goToWorkspace('board', true)}>Open Board Builder</button>
              </div>}
            {error && <p role="status">Account boards couldn’t be loaded.</p>}
          </section>
          <section>
            <h2>2 · Mode</h2>
            <div className="sim-mode" role="group" aria-label="Mode">
              <button aria-pressed="true">Mechanic Test</button>
              <button disabled aria-disabled="true">Full Skirmish <span className="sim-tag">Phase 2</span></button>
            </div>
          </section>
          <TestSequence/>
          <CompareVariants/>
          <TestUnits/>
        </fieldset>
      </aside>
      <Preview selected={selected} units={deployment.units}/>
      <RunBar hint={hint} progress={progress} run={run} cancel={() => controller.current?.abort()}/>
      {failure && <p className="sim-failure" role="alert">{failure}</p>}
    </>}
  </div>;
}

export default function SimulateWorkspace() {
  const store = useRulesetsStore();
  return store && <Workspace key={store.getInitialState().active.id}/>;
}
