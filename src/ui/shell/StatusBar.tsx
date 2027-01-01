import { useEffect, useState } from 'react';
import { useBattle } from '../../state/battle';
import { IDLE_NOTICE, useEditor } from '../../state/editor';
import { useSpatial } from '../../state/spatial';
import { useAccountEmail } from '../../account/useAccountEmail';
import { BUILD_ID } from '../../simulation/buildCheck';
import { workspaceNames } from './navigate';

const NOT_TEXT = ['button', 'checkbox', 'radio', 'range', 'color', 'file', 'submit', 'reset', 'image'];
export function isTextEntry(element: Element | null): boolean {
  if (element instanceof HTMLInputElement) return !element.readOnly && !element.disabled && !NOT_TEXT.includes(element.type);
  if (element instanceof HTMLTextAreaElement) return !element.readOnly && !element.disabled;
  if (element instanceof HTMLSelectElement) return !element.disabled;
  return element instanceof HTMLElement && element.isContentEditable;
}

function useTyping() {
  const [typing, setTyping] = useState(false);
  const workspace = useEditor(s => s.workspace), panel = useEditor(s => s.panel);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const read = () => setTyping(isTextEntry(document.activeElement));
    // Focus moves in two events; read once it has settled.
    const later = () => { clearTimeout(timer); timer = setTimeout(read, 0); };
    later();
    document.addEventListener('focusin', later);
    document.addEventListener('focusout', later);
    return () => { clearTimeout(timer); document.removeEventListener('focusin', later); document.removeEventListener('focusout', later); };
  }, [workspace, panel]);
  return typing;
}

export default function StatusBar() {
  const battle = useBattle();
  const armed = useSpatial(s => s.armed);
  const workspace = useEditor(s => s.workspace), mode = useEditor(s => s.mode), preset = useEditor(s => s.buildPresetId);
  const width = useEditor(s => s.board.width), depth = useEditor(s => s.board.depth), count = useEditor(s => s.board.structures.length + s.board.markers.length);
  const cursor = useEditor(s => s.cursor), notice = useEditor(s => s.notice), storageOk = useEditor(s => s.storageOk);
  const email = useAccountEmail(), typing = useTyping();
  const onBoard = workspace === 'board';
  const insert = typing || (onBoard && (mode !== 'select' || Boolean(preset) || Boolean(armed) || (battle.active && Boolean(battle.placingId))));
  const text = battle.active ? battle.message : notice;
  // The idle "Workspace ready" line is hidden on phones (see components.css); errors, saves and prompts still show.
  const idle = !battle.active && notice === IDLE_NOTICE;
  return <footer className="statusbar" data-idle={idle || undefined}>
    <b className="status-mode" data-mode={insert ? 'insert' : 'normal'}>{insert ? 'INSERT' : 'NORMAL'}</b>
    <div className="status-board">{onBoard
      ? <>{width} × {depth}″<span className="status-divider" /><span className="status-grid">GRID 1″<span className="status-divider" /></span>{count} OBJECTS</>
      : workspaceNames[workspace].toUpperCase()}</div>
    <div key={text} className="status-notice" role="status" title={text}>{text}</div>
    {onBoard && <div className="coordinates">X <b>{cursor?.x.toString().padStart(2, '0') ?? '—'}</b> Y <b>{cursor?.y.toString().padStart(2, '0') ?? '—'}</b></div>}
    <div className={`local-status ${storageOk ? '' : 'warning'}`}>{storageOk ? 'LOCAL WORKSPACE' : '! EXPORT TO BACK UP'}</div>
    <div className="status-meta"><span className="status-version" title={`Version ${BUILD_ID}`}>v {BUILD_ID}</span><span className="status-account" title={email ?? 'Not signed in'}>{email ? email.split('@')[0] : 'Guest'}</span></div>
  </footer>;
}
