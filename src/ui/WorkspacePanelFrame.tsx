import {useLayoutEffect, useRef, type ReactNode} from 'react';
import {useEditor, type Panel} from '../state/editor';
import {PanelHeader} from './Controls';

// Navigation position belongs to this page session, never to a saved board.
const scrollPositions = new Map<string, number>();

export default function WorkspacePanelFrame({panel, title, header, children}: {
  panel: Exclude<Panel, null>; title: string; header?: ReactNode; children: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const selection = useEditor(s => s.selected.length);
  const returnFocus = () => document.querySelector<HTMLButtonElement>(`[aria-controls="workspace-panel-${panel}"]`)?.focus({preventScroll:true});
  const close = () => { useEditor.setState({panel:null}); returnFocus(); };

  useLayoutEffect(() => {
    const region = content.current!;
    const position = scrollPositions.get(panel) ?? 0;
    root.current?.querySelector<HTMLButtonElement>('.panel-header button')?.focus({preventScroll:true});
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
  }, [panel]);

  return <aside ref={root} id={`workspace-panel-${panel}`} aria-label={title}
    className={`side-panel panel workspace-${panel}`}
    onKeyDown={event => {
      if ((event.target as HTMLElement).closest('dialog')) return;
      if (event.key === 'Escape') { event.stopPropagation(); close(); }
      if (event.key !== 'Tab') return;
      const items = Array.from(root.current!.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,a[href],[tabindex="0"]')).filter(node => node.checkVisibility() && node.getClientRects().length > 0);
      if ((event.shiftKey && document.activeElement === items[0]) || (!event.shiftKey && document.activeElement === items.at(-1))) {
        event.preventDefault(); returnFocus();
      }
    }}>
    <PanelHeader eyebrow="WORKSPACE" title={title} onClose={close}/>
    {header}
    {selection > 0 && <button className="selection-handoff action" onClick={() => {
      useEditor.setState({panel:null});
      requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.inspector .panel-header button')?.focus());
    }}>Edit selection · {selection} selected</button>}
    <div ref={content} className="panel-content" tabIndex={panel==='help'?0:undefined} aria-label={panel==='help'?'Field Guide content':undefined}>{children}</div>
    <div className="panel-footer"><span className="status-dot"/>BATTLEGROUND BUILDER / WORKSPACE</div>
  </aside>;
}
