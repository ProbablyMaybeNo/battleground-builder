import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Grid2X2 } from 'lucide-react';
import { useAccountEmail } from '../../account/useAccountEmail';
import { createPortal } from 'react-dom';
import { accountBoards, markerTokens, mergeBoards, readSavedBoards, type SavedBoardEntry } from '../../state/simulateBoards';
import SimulationBoard from './SimulationBoard';
import { goToWorkspace } from '../shell/navigate';
import { useRulesets, useRulesetsDrawer, useRulesetsStore } from './RulesetsProvider';
import { Line } from '@react-three/drei';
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
import BalanceReport from './BalanceReport';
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
      {board ? <SimulationBoard board={board} units={units}>
        <SightLines board={board} units={units}/>
      </SimulationBoard> :
        <div className="sim-empty"><Grid2X2 size={44} strokeWidth={1.3}/>
          <h2>Preview your board here</h2>
          <p>Save a board in Board Builder to see its terrain and markers.</p>
        </div>}
    </div>
  </section>;
});

function Workspace() {
  const { entries, loading, error } = useBoards();
  const { setup, updateSetup, rulesets, saveResult, last, partial } = useRulesets();
  const result = partial ?? last;
  const focusCompare = useRef(false);
  const workspace = useRef<HTMLDivElement>(null);
  const { setRunning, boardSlot } = useRulesetsDrawer();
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
      setFailure('');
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

  useEffect(() => {
    if (view === 'setup' && focusCompare.current) {
      focusCompare.current = false;
      const section = workspace.current?.querySelector<HTMLElement>('.sim-compare');
      section?.focus();
      section?.scrollIntoView({ block: 'center' });
    }
  }, [view]);

  function edit(compare = false) {
    focusCompare.current = compare;
    location.hash = 'simulate';
  }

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
        signal: abort.signal, keepPartial: true, onProgress(done) {
          setProgress({ done, total });
          const tenth = Math.floor(done * 10 / total);
          if (tenth > milestone && done < total) {
            milestone = tenth;
            setStatus(`Running ${done} of ${total} simulations.`);
          }
        },
      });
      if (abort.signal.reason === 'cancel' && result.partial) saveResult(result);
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

  const cancel = () => controller.current?.abort('cancel');
  const dropdown = selected && <BoardDropdown entries={entries} selected={selected}
    onSelect={({ id, source }) => {
      updateSetup({ boardRef: { id, source } });
      if (view === 'report') edit();
    }}/>;
  return <div className="sim-workspace" ref={workspace} data-theme="simulate-v2">
    {boardSlot && <>
      {createPortal(<fieldset disabled={!!progress}>{dropdown ?? <button onClick={() => goToWorkspace('board', true)}>
        {loading ? 'Loading…' : 'Open Board'}</button>}</fieldset>, boardSlot)}
      <nav className="sim-switcher" aria-label="Simulation views">
        <button disabled={!!progress} aria-pressed={view === 'setup'} onClick={() => edit()}>Setup</button>
        <button disabled={!!progress} aria-pressed={view === 'report'} onClick={() => { location.hash = 'simulate/report'; }}>Report</button>
      </nav>
    </>}
    <div className="sim-live" aria-live="polite" aria-atomic="true">{status}</div>
    {view === 'report' ? result
      ? <BalanceReport key={result.id} {...{ result, entries, progress, hint, failure, edit, run, cancel }}/>
      : <section className="report-empty">
        <h1>Balance Report</h1><p>Run a Mechanic Test to see the results here.</p>
        <button onClick={() => edit()}>Open Setup</button>
      </section>
      : <>
      <div className="sim-setup-content">
        <aside className="sim-rail" aria-labelledby="sim-title">
          <fieldset disabled={!!progress}>
            <header><h1 id="sim-title">Simulation setup</h1><span>Step 1–5</span></header>
            {(!boardSlot || !selected || error) && <section>
              <h2>1 · Board</h2>
              {selected ? !boardSlot && dropdown :
                loading ? <p role="status">Loading saved boards…</p> :
                <div className="sim-board-empty">
                  <p>No saved boards yet</p>
                  <button onClick={() => goToWorkspace('board', true)}>Open Board Builder</button>
                </div>}
              {error && <p role="status">Account boards couldn’t be loaded.</p>}
            </section>}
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
      </div>
      <RunBar {...{ hint, progress, run, cancel, failure }} partial={partial?.partial}/>
    </>}
  </div>;
}

export default function SimulateWorkspace() {
  const store = useRulesetsStore();
  return store && <Workspace key={store.getInitialState().active.id}/>;
}
