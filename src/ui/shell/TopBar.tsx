import { useEffect, useState } from 'react';
import { useRulesetsDrawer } from '../simulate/RulesetsProvider';
import RulesetsDrawer from '../simulate/RulesetsDrawer';
import { Box, CircleHelp, MapPin, MousePointer2, Redo2, Save, Undo2 } from 'lucide-react';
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

export default function TopBar({ welcome, onNavigate }: { welcome: boolean; onNavigate: () => void }) {
  const workspace = useEditor(s => s.workspace), helpOpen = useEditor(s => s.helpOpen);
  const navigate = (id: typeof workspace) => { onNavigate(); goToWorkspace(id); };
  const { dialog, running, setBoardSlot } = useRulesetsDrawer();
  const breakpoint = workspace === 'simulate' ? '(max-width: 1023px)' : '(max-width: 768px)';
  const [mobile, setMobile] = useState(() => matchMedia(breakpoint).matches);
  useEffect(() => {
    const query = matchMedia(breakpoint);
    const update = () => setMobile(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [breakpoint]);
  const navigation = <>
    <div className="workspace-tabs" role="tablist" aria-label="Workspaces" onKeyDown={tabListKeys}>
      {WORKSPACES.map(id => <Tab key={id} data-workspace-tab={id} selected={workspace === id} hotkey={workspaceHotkey[id]} title={`${workspaceNames[id]} (Ctrl+${workspaceHotkey[id]})`} onClick={() => navigate(id)}>{workspaceNames[id]}</Tab>)}
    </div>
    <button className="sim-rulesets" disabled={running} aria-haspopup="dialog" onClick={event => {
      event.currentTarget.focus();
      dialog.current?.showModal();
    }}>Rulesets{!mobile && <span> · Private</span>}</button>
  </>;
  return <>
  <header className="topbar" data-theme="simulate-v2">
    <a className="brand" href="#board" aria-label="Battleground Builder home" onClick={event => { event.preventDefault(); navigate('board'); }}><span className="sim-logo">BB</span><div>battleground</div></a>
    {mobile ? <strong className="sim-current">{workspaceNames[workspace]}</strong> : navigation}
    {mobile && workspace === 'simulate' && !welcome && <div className="sim-board-slot" ref={setBoardSlot}/>}
    <div className="topbar-space">{workspace === 'board' && !welcome && <BoardTools />}</div>
    <GuestChip />
    <Button variant="tertiary" className="help-button" aria-label="Help" title="Help and field guide" aria-expanded={helpOpen} aria-controls="workspace-panel-help" onClick={() => useEditor.getState().setHelpOpen(!helpOpen)}><CircleHelp size={20} aria-hidden="true" /></Button>
  </header>
  {mobile && <nav className="sim-bottom" aria-label="Mobile navigation" data-theme="simulate-v2">{navigation}</nav>}
  <RulesetsDrawer dialog={dialog} onTest={() => {
    navigate('simulate');
    if (window.location.hash === '#simulate/report') window.location.hash = 'simulate';
  }}/>
  </>;
}
