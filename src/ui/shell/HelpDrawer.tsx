import { useEffect, useRef, useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import { useEditor } from '../../state/editor';
import { Button, Tab, tabListKeys } from '../components';
import FieldGuideContent, { type GuideView } from '../FieldGuideContent';

const views: { id: GuideView; name: string }[] = [{ id: 'start', name: 'Start here' }, { id: 'guide', name: 'Guide reference' }];

function close() {
  useEditor.getState().setHelpOpen(false);
  document.querySelector<HTMLButtonElement>('.help-button')?.focus({ preventScroll: true });
}

/** Non-modal: the workspace behind it stays usable. Mounted only while open, so it always opens on "Start here". */
function Drawer({ onWelcome }: { onWelcome: () => void }) {
  const [view, setView] = useState<GuideView>('start');
  const drawer = useRef<HTMLElement>(null);
  // Take focus when someone opened it, not when it is restored on page load.
  useEffect(() => { if (document.activeElement && document.activeElement !== document.body) drawer.current?.focus({ preventScroll: true }); }, []);
  return <section ref={drawer} id="workspace-panel-help" tabIndex={-1} className="help-drawer" role="dialog" aria-modal="false" aria-labelledby="field-guide-title"
    onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } }}>
    <header className="help-drawer-header">
      <BookOpen size={22} aria-hidden="true" />
      <div><span className="eyebrow">FIELD GUIDE</span><h2 id="field-guide-title">Build your first board</h2><p>Reference help for the editor, library, and battle workspace.</p></div>
      <Button variant="tertiary" className="help-close" aria-label="Close Field guide" onClick={close}><X size={18} aria-hidden="true" /></Button>
    </header>
    <div className="help-drawer-tabs" role="tablist" aria-label="Field Guide views" onKeyDown={tabListKeys}>
      {views.map(item => <Tab key={item.id} selected={view === item.id} onClick={() => setView(item.id)}>{item.name}</Tab>)}
    </div>
    <div className="help-drawer-body" role="tabpanel" tabIndex={0} aria-label="Field Guide content"><FieldGuideContent view={view} /></div>
    <footer className="help-drawer-footer">
      <span>{view === 'guide' ? 'Use the sections as a reference while you work.' : 'A short exercise to learn the editor loop.'}</span>
      <Button variant="tertiary" onClick={onWelcome}>Welcome</Button>
      <Button onClick={close}>Back to workspace</Button>
    </footer>
  </section>;
}

export default function HelpDrawer({ onWelcome }: { onWelcome: () => void }) {
  const open = useEditor(s => s.helpOpen);
  return open ? <Drawer onWelcome={onWelcome} /> : null;
}
