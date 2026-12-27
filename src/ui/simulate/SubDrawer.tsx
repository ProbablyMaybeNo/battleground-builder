import { ChevronRight, X } from 'lucide-react';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

const titles = {
  'team-a': 'Team A · Roster', 'team-b': 'Team B · Roster',
  turn: 'Turn & Actions', objectives: 'Objective Rules', win: 'Win & Fairness',
};
export type DrawerId = keyof typeof titles;
export interface DrawerRequest { id: DrawerId; opener: HTMLButtonElement; markerId?: string }
export interface DrawerControls { current?: DrawerId; open: (request: DrawerRequest) => void }

export function SummaryRow({ id, drawer, children, team }: {
  id: DrawerId; drawer: DrawerControls; children: ReactNode; team?: string;
}) {
  return <button className="sk-summary" data-team={team} aria-expanded={drawer.current === id}
    onClick={e => drawer.open({ id, opener: e.currentTarget })}>
    <span>{children}</span><ChevronRight size={16} aria-hidden="true"/>
  </button>;
}

export default function SubDrawer({ request, close, children }: {
  request: DrawerRequest; close: () => void; children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const body = panel.current!;
    body.scrollTop = 0;
    const card = Array.from(body.querySelectorAll<HTMLElement>('[data-marker-id]'))
      .find(node => node.dataset.markerId === request.markerId);
    (card ?? body.querySelector('button'))?.focus({ preventScroll: true });
    card?.scrollIntoView({ block: 'nearest' });
  }, [request]);
  useLayoutEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open]')) return;
      event.preventDefault();
      close();
    }
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [close]);
  const title = titles[request.id];
  return <div className="sk-drawer" role="dialog" aria-label={title} aria-modal="false" ref={panel}>
    <header><h2>{title}</h2><button aria-label={'Close ' + title} onClick={close}><X size={18}/></button></header>
    <div className="sk-fields">{children}</div>
  </div>;
}
