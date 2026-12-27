import { useEffect, useState } from 'react';
import { useRulesetsDrawer } from '../simulate/RulesetsProvider';
import RulesetsDrawer from '../simulate/RulesetsDrawer';
import { BookOpen, Grid2X2, ChartColumn, Box, CircleHelp, MapPin, MousePointer2, Redo2, Save, Undo2 } from 'lucide-react';
import { useBattle } from '../../state/battle';
import { useEditor, type Mode } from '../../state/editor';
import { WORKSPACES } from '../../state/uiPrefs';
import { saveBoardFromWorkspace } from '../../account/boardSave';
import { accountConfigured } from '../../account/supabase';
import { Button, Tab, tabListKeys } from '../components';
import GuestChip from './GuestChip';
import { goToWorkspace, workspaceHotkey, workspaceNames } from './navigate';

const tools: { mode: Mode; name: string; key: string; title: string; icon: typeof Box }[] = [
  { mode: 'select', name: 'Select', key: 'V', title: 'Select (V)', icon: MousePointer2 },
  { mode: 'build', name: 'Build', key: 'B', title: 'Build (B)', icon: Box },
  { mode: 'place', name: 'Place', key: 'P', title: 'Place object (P)', icon: MapPin },
];

/** Board name, editing tools, history and save. Only the Board workspace has them. */
function BoardTools() {
  const battle = useBattle(s => s.active);
  const mode = useEditor(s => s.mode), past = useEditor(s => s.past.length), future = useEditor(s => s.future.length);
  const name = useEditor(s => s.board.name), storageOk = useEditor(s => s.storageOk);
  return <>
    <div className="project-title"><b title={name}>{name}</b></div>
    <nav className="tool-group" aria-label="Editor tools">
      {tools.map(tool => <button key={tool.mode} disabled={battle} aria-pressed={mode === tool.mode} className={mode === tool.mode ? 'active' : ''} onClick={() => useEditor.getState().setMode(tool.mode)} title={tool.title}>
        <tool.icon size={16} aria-hidden="true" /><span>{tool.name}</span><kbd>{tool.key}</kbd>
      </button>)}
    </nav>
    <div className="history-tools">
      <button className="icon-button" aria-label="Undo" title="Undo (Ctrl/⌘ Z)" disabled={battle || !past} onClick={() => useEditor.getState().undo()}><Undo2 size={17} /></button>
      <button className="icon-button" aria-label="Redo" title="Redo (Ctrl/⌘ Shift Z)" disabled={battle || !future} onClick={() => useEditor.getState().redo()}><Redo2 size={17} /></button>
    </div>
    <button className="save-button" onClick={() => void saveBoardFromWorkspace()} title={accountConfigured ? 'Save board to account (Ctrl/⌘ S)' : 'Save board in this tab (Ctrl/⌘ S)'}>
      <Save size={15} aria-hidden="true" /><span>Save board</span>{!accountConfigured && <i className={storageOk ? 'saved-dot' : 'warning-dot'} />}
    </button>
  </>;
}

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const update = () => setMatches(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);
  return matches;
}

export default function TopBar({ welcome, onNavigate }: { welcome: boolean; onNavigate: () => void }) {
  const workspace = useEditor(s => s.workspace), helpOpen = useEditor(s => s.helpOpen);
  const navigate = (id: typeof workspace) => { onNavigate(); goToWorkspace(id); };
  const { dialog, running, setBoardSlot } = useRulesetsDrawer();
  const [rulesOpen, setRulesOpen] = useState(false);
  const mobile = useMediaQuery('(max-width: 699px)');
  const compact = useMediaQuery('(max-width: 1023px)');
  const navigation = <nav className={mobile ? 'primary-nav sim-bottom' : 'primary-nav'} aria-label={mobile ? 'Mobile navigation' : 'Primary navigation'} data-theme="simulate-v2">
    <div className="workspace-tabs" role="tablist" aria-label="Workspaces" onKeyDown={tabListKeys}>
      {WORKSPACES.map(id => {
        const Icon = id === 'board' ? Grid2X2 : ChartColumn;
        const label = id === 'board' ? 'Board' : 'Simulations';
        return <Tab key={id} data-workspace-tab={id} selected={workspace === id}
          aria-current={!rulesOpen && workspace === id ? 'page' : undefined}
          hotkey={workspaceHotkey[id]} title={label + ' (Ctrl+' + workspaceHotkey[id] + ')'} onClick={() => navigate(id)}>
          <Icon size={20} aria-hidden="true"/>{label}
        </Tab>;
      })}
    </div>
    <button className="sim-rulesets" disabled={running} aria-haspopup="dialog" aria-current={rulesOpen ? 'page' : undefined}
      onClick={event => {
        event.currentTarget.focus();
        dialog.current?.showModal();
      }}><BookOpen size={20} aria-hidden="true"/>Rulesets</button>
  </nav>;
  return <>
  <header className="topbar" data-theme="simulate-v2">
    <a className="brand" href="#board" aria-label="Battleground Builder home" onClick={event => { event.preventDefault(); navigate('board'); }}><span className="sim-logo">BB</span><div>battleground</div></a>
    {mobile && <strong className="sim-current">{workspaceNames[workspace]}</strong>}
    {compact && workspace === 'simulate' && !welcome && <div className="sim-board-slot" ref={setBoardSlot}/>}
    <div className="topbar-space">{workspace === 'board' && !welcome && <BoardTools />}</div>
    <div className="shell-utilities">
      <GuestChip />
      <Button variant="tertiary" className="help-button" aria-label="Help" title="Help and field guide" aria-expanded={helpOpen} aria-controls="workspace-panel-help" onClick={() => useEditor.getState().setHelpOpen(!helpOpen)}><CircleHelp size={20} aria-hidden="true" /><span>Help</span></Button>
    </div>
  </header>
  {navigation}
  <RulesetsDrawer dialog={dialog} onOpenChange={setRulesOpen} onTest={() => {
    navigate('simulate');
    if (window.location.hash === '#simulate/report') window.location.hash = 'simulate';
  }}/>
  </>;
}
