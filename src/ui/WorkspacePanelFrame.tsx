import {useLayoutEffect, useRef, type ReactNode} from 'react';
import {useEditor} from '../state/editor';
import {goToWorkspace, workspaceHotkey} from './shell/navigate';
import {PanelHeader} from './Controls';

// Navigation position belongs to this page session, never to a saved board.
const scrollPositions = new Map<string, number>();

/** Panel ids that are a whole workspace rather than a board drawer. */
const workspaces = {content: 'library', battle: 'battle'} as const;

export default function WorkspacePanelFrame({panel, title, header, children}: {
  panel: 'board' | 'structures' | 'objects' | 'camera' | keyof typeof workspaces; title: string; header?: ReactNode; children: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const selection = useEditor(s => s.selected.length);
  const workspace = panel === 'content' || panel === 'battle' ? workspaces[panel] : null;
  const returnFocus = () => document.querySelector<HTMLButtonElement>(workspace ? '[data-workspace-tab="board"]' : `[aria-controls="workspace-panel-${panel}"]`)?.focus({preventScroll:true});
  // Closing a drawer hides it; closing a workspace returns to the board.
  const dismiss = () => { if (workspace) goToWorkspace('board'); else useEditor.setState({panel:null}); };
  const close = () => { dismiss(); returnFocus(); };

  useLayoutEffect(() => {
    const region = content.current!;
    const position = scrollPositions.get(panel) ?? 0;
    // A drawer takes focus. A workspace leaves it on the tab that opened it.
    if (!workspace || !document.activeElement || document.activeElement === document.body) root.current?.querySelector<HTMLButtonElement>('.panel-header button')?.focus({preventScroll:true});
    // Library content arrives asynchronously; restore after its rows mount too.
    const restore = () => { region.scrollTop = position; };
    const observer = new MutationObserver(restore);
    observer.observe(region, {childList:true, subtree:true});
    const stopRestore = () => observer.disconnect();
    region.addEventListener('pointerdown', stopRestore);
    region.addEventListener('wheel', stopRestore);
    region.addEventListener('keydown', stopRestore);
    restore();
    return () => {
      scrollPositions.set(panel, region.scrollTop);
      observer.disconnect();
      region.removeEventListener('pointerdown', stopRestore);
      region.removeEventListener('wheel', stopRestore);
      region.removeEventListener('keydown', stopRestore);
    };
  }, [panel, workspace]);

  return <aside ref={root} id={`workspace-panel-${panel}`} aria-label={title}
    className={`side-panel panel workspace-${panel}`}
    onKeyDown={event => {
      if ((event.target as HTMLElement).closest('dialog')) return;
      if (event.key === 'Escape') {
        event.stopPropagation();
        if (event.repeat) return;
        const editor = useEditor.getState();
        if (!workspace && editor.mode !== 'select') { editor.setMode('select'); returnFocus(); }
        else close();
      }
      if (event.key !== 'Tab' || workspace) return;
      const items = Array.from(root.current!.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,a[href],[tabindex="0"]')).filter(node => node.checkVisibility() && node.getClientRects().length > 0);
      if ((event.shiftKey && document.activeElement === items[0]) || (!event.shiftKey && document.activeElement === items.at(-1))) {
        event.preventDefault(); returnFocus();
      }
    }}>
    <PanelHeader eyebrow="WORKSPACE" title={title} hotkey={workspaceHotkey[workspace ? 'simulate' : 'board']} onClose={close}/>
    {header}
    {selection > 0 && workspace !== 'library' && <button className="selection-handoff action" onClick={() => {
      dismiss();
      requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.inspector .panel-header button')?.focus());
    }}>Edit selection · {selection} selected</button>}
    <div ref={content} className="panel-content">{children}</div>
    <div className="panel-footer"><span className="status-dot"/>BATTLEGROUND BUILDER / WORKSPACE</div>
  </aside>;
}
