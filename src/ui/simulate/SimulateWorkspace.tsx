import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Grid2X2 } from 'lucide-react';
import { useAccountEmail } from '../../account/useAccountEmail';
import { createPortal } from 'react-dom';
import { accountBoards, markerTokens, mergeBoards, readSavedBoards, starterEntry, type SavedBoardEntry } from '../../state/simulateBoards';
import SimulationBoard, { type MarkerControls } from './SimulationBoard';
import { runSkirmish, UnsupportedRuleError } from '../../simulation/simulateV2/skirmishEngine';
import { deployUnits, terrainFor } from '../../simulation/simulateV2/skirmishSpatial';
import SkirmishRoleBindings, { MechanicPicker } from './SkirmishRoleBindings';
import SkirmishMatchup, { TeamRoster } from './SkirmishMatchup';
import SkirmishMatchRules, { ObjectiveRules, TurnActions, WinFairness } from './SkirmishMatchRules';
import SubDrawer, { type DrawerRequest } from './SubDrawer';
import SkirmishReport, { SkirmishSnapshots } from './SkirmishReport';
import { snapshotKey } from '../../state/simulateRulesets';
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
    const saved = mergeBoards([...local.filter(e => e.source !== 'account' || owned.has(e.accountItemId)), ...(remote?.entries ?? [])]);
    return saved.length ? saved : [starterEntry()];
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

const Preview = memo(function Preview({ selected, units, ...markers }: { selected?: SavedBoardEntry; units: ReplayUnit[] } & MarkerControls) {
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
      {board ? <SimulationBoard board={board} units={units} {...markers}>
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
  const { setup, hasSetup, updateSetup, rulesets, active, saveResult, last, partial, mode, setMode,
    skirmishSetup, syncSkirmishBoard, snapshots } = useRulesets();
  const [snapshotId, setSnapshotId] = useState<string>();
  const snapshot = snapshots.find(s => s.skirmish && snapshotKey(s) === snapshotId);
  const result = snapshot ?? partial ?? last;
  const setupFocus = useRef<'compare' | 'title' | undefined>(undefined);
  const workspace = useRef<HTMLDivElement>(null);
  const { setRunning, boardSlot } = useRulesetsDrawer();
  const [view, setView] = useState(() => parseSimulateView(location.hash));
  const [progress, setProgress] = useState<Progress>();
  const [status, setStatus] = useState('');
  const [failure, setFailure] = useState('');
  const controller = useRef<AbortController | null>(null);
  const [request, setRequest] = useState<DrawerRequest>();
  const [marker, setMarker] = useState<string>();
  const skirmish = (view === 'report' && result ? result.setup.mode : mode) === 'full_skirmish';
  const drawer = {
    current: request?.id,
    open(next: DrawerRequest) {
      setMarker(undefined);
      setRequest(request?.id === next.id ? undefined : next);
    },
  };
  const openMarker = useCallback((markerId: string, opener: HTMLButtonElement) => {
    setMarker(markerId);
    setRequest({ id: 'objectives', markerId, opener });
  }, []);
  const closeDrawer = useCallback(() => {
    setRequest(undefined);
    request?.opener.focus();
  }, [request]);
  useEffect(() => { setRequest(undefined); setFailure(''); }, [mode, view]);
  const ref = setup.boardRef;
  // A saved snapshot needs a selected board before substituting the starter for a lost save.
  const current = entries.find(e => e.id === ref?.id && e.source === ref.source);
  const fallback = entries[0];
  const selected = current ?? (snapshot && fallback?.source === 'sample' ? undefined : fallback);
  useEffect(() => {
    // A saved empty sequence is intentional, even after switching modes or reloading.
    if (hasSetup) return;
    const core = active.mechanics.find(m => m.isCore);
    if (!setup.sequence.length && core) {
      updateSetup({ sequence: [{ mechanicId: core.id, activeModifierIds: core.modifiers.map(m => m.id), onPass: 'stop' }] });
    }
  }, [hasSetup, active, setup.sequence, updateSetup]);

  const deployment = useMemo(() => {
    try {
      if (!selected) return { units: [] };
      const board = selected.board;
      return { units: skirmish
        ? deployUnits(board, skirmishSetup.teams, active.units, false, terrainFor(board, skirmishSetup.terrainTags))
        : spawnUnits(board, setup.testUnits) };
    } catch (error) { return { units: [], hint: (error as Error).message }; }
  }, [selected, setup.testUnits, skirmish, skirmishSetup.teams, skirmishSetup.terrainTags, active.units]);

  useEffect(() => {
    function follow() {
      controller.current?.abort();
      setFailure('');
      setSnapshotId(undefined);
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
    if (view === 'report' && ref && selected.source === 'sample') return;
    if (ref) setStatus('Saved board unavailable. Selected ' + selected.name + '.');
    updateSetup({ boardRef: { id: selected.id, source: selected.source } });
  }, [selected, ref, progress, loading, error, view, updateSetup]);

  useEffect(() => {
    if (selected && !loading) syncSkirmishBoard(selected.board);
  }, [selected, loading, syncSkirmishBoard]);

  useEffect(() => {
    if (view === 'setup' && setupFocus.current) {
      const compare = setupFocus.current === 'compare';
      setupFocus.current = undefined;
      const section = workspace.current?.querySelector<HTMLElement>(compare ? '.sim-compare' : '#sim-title');
      section?.focus();
      if (compare) section?.scrollIntoView({ block: 'center' });
    }
  }, [view]);

  function edit(compare = false) {
    if (view === 'report' && result) setMode(result.setup.mode);
    setupFocus.current = compare ? 'compare' : skirmish && view === 'report' ? 'title' : undefined;
    location.hash = 'simulate';
  }

  const { rangedAttack, meleeAttack } = skirmishSetup.roleBindings;
  const skirmishHint = !rangedAttack && !meleeAttack ? 'Select an attack in Step 3.'
    : skirmishSetup.teams.some(t => !t.roster.length) ? 'Add units to both teams in Step 4.' : deployment.hint;
  const hint = loading ? 'Loading saved boards…' : !selected ? 'Select a saved board to run.' : skirmish ? skirmishHint
    : !setup.sequence.length ? 'Add a step to run.'
    : deployment.hint ?? (!['A', 'B'].every(team => setup.testUnits.some(u => u.team === team))
      ? 'Add units to both teams in My Rulesets.' : undefined);

  async function run() {
    if (!selected || hint || controller.current) return;
    const abort = new AbortController();
    controller.current = abort;
    setRequest(undefined);
    const total = skirmish ? skirmishSetup.matches : setup.runsPerVariant * (setup.spread.enabled ? setup.spread.variants.length : 1);
    const batchLabel = skirmish ? 'matches' : 'simulations';
    setRunning(true);
    setFailure('');
    setProgress({ done: 0, total });
    setStatus(`Running 0 of ${total} ${batchLabel}.`);
    try {
      // Give the browser a paint even when all ten runs fit in one batch.
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const boardRef = { id: selected.id, source: selected.source };
      const options = {
        signal: abort.signal, keepPartial: true, onProgress(done: number) {
          setProgress({ done, total });
          if (done > 0 && done < total) {
            setStatus(`Running ${done} of ${total} ${batchLabel}.`);
          }
        },
      };
      const result = skirmish
        ? await runSkirmish({ board: selected.board, setup: { ...skirmishSetup, boardRef }, ruleset: active, ...options })
        : await runSimulation({ board: selected.board, setup: { ...setup, boardRef },
          mechanics: rulesets.find(r => r.id === setup.rulesetId)!.mechanics, seed: 42 }, options);
      if (abort.signal.reason === 'cancel' && result.partial) {
        setSnapshotId(undefined);
        saveResult(result);
      }
      abort.signal.throwIfAborted();
      setSnapshotId(undefined);
      saveResult(result);
      setStatus(`Simulation complete. ${total} ${skirmish ? 'matches' : 'runs'}.`);
      location.hash = 'simulate/report';
    } catch (error) {
      if (abort.signal.aborted) setStatus('Simulation cancelled.');
      else {
        setFailure(error instanceof UnsupportedRuleError ? 'Unsupported rule. ' + error.message
          : '⚠ Simulation failed. ' + (error as Error).message);
        setStatus('Simulation failed.');
      }
    } finally {
      controller.current = null;
      setProgress(undefined);
      setRunning(false);
    }
  }

  const teamIndex = request?.id === 'team-a' ? 0 : 1;
  const cancel = () => controller.current?.abort('cancel');
  function loadSnapshot(key?: string) {
    setFailure('');
    setSnapshotId(key);
  }
  const savedReports = <SkirmishSnapshots showEmpty={!!result?.skirmish} current={snapshotId} load={loadSnapshot} busy={!!progress}/>;
  // On mobile the board is above the rail. Tab through its markers before the setup fields.
  const previewFirst = skirmish && !!boardSlot;
  const preview = <Preview key="preview" cameraControls selected={selected} units={deployment.units} onMarker={skirmish && !progress ? openMarker : undefined}
    selectedMarker={request?.id === 'objectives' ? marker : undefined}/>;
  const dropdown = selected && <BoardDropdown entries={entries} selected={selected}
    onSelect={({ id, source }) => {
      setRequest(undefined);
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
      ? result.skirmish
        ? <SkirmishReport key={snapshot ? snapshotId : result.id} closeSnapshot={snapshot ? () => loadSnapshot() : undefined}
          {...{ result, entries, progress, hint, failure, edit, run, cancel }}>{savedReports}</SkirmishReport>
        : <BalanceReport key={result.id} {...{ result, entries, progress, hint, failure, edit, run, cancel }}>
          {savedReports}
        </BalanceReport>
      : <section className="report-empty">
        <h1>Balance Report</h1><p>Run a {skirmish ? 'Full Skirmish' : 'Mechanic Test'} to see the results here.</p>
        <button onClick={() => edit()}>Open Setup</button>
        {savedReports}
      </section>
      : <>
      <div className="sim-setup-content">
        {previewFirst && preview}
        <aside className="sim-rail" aria-labelledby="sim-title">
          <fieldset disabled={!!progress}>
            <header><h1 id="sim-title" tabIndex={skirmish ? -1 : undefined}>Simulation setup</h1><span>Step 1–5</span></header>
            {(!boardSlot || !selected || error || (selected.source === 'sample' && !loading)) && <section>
              <h2>1 · Board</h2>
              {!boardSlot && dropdown}
              {loading && <p role="status">Loading saved boards…</p>}
              {selected?.source === 'sample' && !loading && <div className="sim-board-empty">
                <p>Sample board ·</p>
                <button onClick={() => goToWorkspace('board', true)}>Open Board Builder <span aria-hidden="true">→</span></button>
              </div>}
              {error && <p role="status">Account boards couldn’t be loaded.</p>}
            </section>}
            <section>
              <h2>2 · Mode</h2>
              <div className="sim-mode" role="group" aria-label="Mode">
                <button aria-pressed={!skirmish} onClick={() => setMode('mechanic_test')}>Mechanic Test</button>
                <button aria-pressed={skirmish} onClick={() => setMode('full_skirmish')}>Full Skirmish</button>
              </div>
            </section>
            {skirmish ? <>
              <SkirmishRoleBindings drawer={drawer}/>
              <SkirmishMatchup drawer={drawer}/>
              <SkirmishMatchRules drawer={drawer}/>
            </> : <><TestSequence/><CompareVariants/><TestUnits/></>}
          </fieldset>
        </aside>
        {skirmish && request && <SubDrawer key={active.id + request.id} request={request} mobile={!!boardSlot} close={closeDrawer}>
          {request.id === 'mechanics' && <MechanicPicker close={closeDrawer}/>}
          {(request.id === 'team-a' || request.id === 'team-b') && <TeamRoster index={teamIndex}
            hasZone={!!selected?.board.markers.filter(m => m.type === 'deployment')[teamIndex]}/>}
          {request.id === 'turn' && <TurnActions/>}
          {request.id === 'objectives' && <ObjectiveRules selected={marker} select={setMarker}/>}
          {request.id === 'win' && <WinFairness board={selected?.board}/>}
        </SubDrawer>}
        {!previewFirst && preview}
      </div>
      <RunBar {...{ hint, progress, run, cancel, failure }} partial={partial?.setup.mode === mode ? partial.partial : undefined}/>
    </>}
  </div>;
}

export default function SimulateWorkspace() {
  const store = useRulesetsStore();
  return store && <Workspace key={store.getInitialState().active.id}/>;
}
