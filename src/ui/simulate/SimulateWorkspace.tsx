import { useEffect, useMemo, useState } from 'react';
import { ChartColumn, Grid2X2, ListOrdered, Play, Users } from 'lucide-react';
import { useAccountEmail } from '../../account/useAccountEmail';
import BoardScene from '../../scene/BoardScene';
import { accountBoards, markerTokens, mergeBoards, readSavedBoards, type SavedBoardEntry } from '../../state/simulateBoards';
import CanvasBoundary from '../CanvasBoundary';
import { goToWorkspace } from '../shell/navigate';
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

function Preview({ selected }: { selected?: SavedBoardEntry }) {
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
      {tokens.length > 0 && <div className="sim-legend" aria-label="Marker legend" role="group">
        {tokens.map(t => <span key={t.id} title={t.type}>{t.symbol}</span>)}
      </div>}
    </header>
    <div className="sim-viewport">
      {preview ? <CanvasBoundary><BoardScene previewBoard={preview} readOnly/></CanvasBoundary> :
        <div className="sim-empty"><Grid2X2 size={44} strokeWidth={1.3}/>
          <h2>Preview your board here</h2>
          <p>Save a board in Board Builder to see its terrain and markers.</p>
        </div>}
    </div>
  </section>;
}

const placeholders = [
  { label: 'Test Sequence', hint: 'Chain mechanics in the order they resolve.', Icon: ListOrdered },
  { label: 'Compare Variants', hint: 'Compare up to five values for one variable.', Icon: ChartColumn },
  { label: 'Test Units', hint: 'Choose units for each team.', Icon: Users },
];

export default function SimulateWorkspace() {
  const { entries, loading, error } = useBoards();
  const [name, setName] = useState<string>();
  const selected = entries.find(entry => entry.name === name) ?? entries[0];
  return <div className="sim-workspace" data-theme="simulate-v2">
    <aside className="sim-rail" aria-labelledby="sim-title">
      <header><h1 id="sim-title">Simulation setup</h1><span>Step 1–5</span></header>
      <section>
        <h2>1 · Board</h2>
        {selected ? <BoardDropdown entries={entries} selected={selected} onSelect={setName}/> :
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
      {placeholders.map(({ label, hint, Icon }, i) => <section key={label}>
        <h2>{i + 3} · {label}</h2>
        <div className="sim-placeholder"><Icon size={20}/><p>{hint}</p></div>
      </section>)}
    </aside>
    <Preview selected={selected}/>
    <footer className="sim-run">
      <p role="status">Runs will be available with test sequences.</p>
      <button disabled aria-disabled="true"><Play size={16}/> Run simulations</button>
    </footer>
  </div>;
}
