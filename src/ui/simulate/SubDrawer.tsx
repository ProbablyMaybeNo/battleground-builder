import { ChevronRight, X } from 'lucide-react';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { loopFocus } from '../components/Dialog';

const titles = {
  mechanics: 'Add Mechanic', 'team-a': 'Team A · Set Up Roster', 'team-b': 'Team B · Set Up Roster',
  turn: 'Turn & Actions', objectives: 'Objective Rules', win: 'Win & Fairness',
};
export type DrawerId = keyof typeof titles;
export interface DrawerRequest { id: DrawerId; opener: HTMLButtonElement; markerId?: string }
export interface DrawerControls { current?: DrawerId; open: (request: DrawerRequest) => void }

export function SummaryRow({ id, drawer, children, team }: {
  id: DrawerId; drawer: DrawerControls; children: ReactNode; team?: string;
}) {
  return <button className="sk-summary" data-team={team} aria-haspopup="dialog" aria-expanded={drawer.current === id}
    onClick={e => drawer.open({ id, opener: e.currentTarget })}>
    <span>{children}</span><ChevronRight size={16} aria-hidden="true"/>
  </button>;
}

export default function SubDrawer({ request, mobile, close, children }: {
  request: DrawerRequest; mobile: boolean; close: () => void; children: ReactNode;
}) {
  const panel = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = panel.current!;
    if (mobile) dialog.showModal();
    else dialog.show();
    return () => dialog.close();
  }, [mobile]);
  useLayoutEffect(() => {
    const body = panel.current!;
    const card = Array.from(body.querySelectorAll<HTMLElement>('[data-marker-id]'))
      .find(node => node.dataset.markerId === request.markerId);
    (card ?? body.querySelector('button'))?.focus({ preventScroll: true });
    if (card) card.scrollIntoView({ block: 'start' });
    else body.scrollTop = 0;
  }, [request, mobile]);
  useLayoutEffect(() => {
    // The desktop dock also accepts Escape while focus is on the board or rail.
    if (mobile) return;
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog:modal')) return;
      event.preventDefault();
      close();
    }
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [close, mobile]);
  function dismiss() {
    panel.current?.close();
    close();
  }
  const title = titles[request.id];
  return <dialog className="sk-drawer" role="dialog" aria-label={title} aria-modal={mobile} ref={panel}
    onCancel={event => { event.preventDefault(); dismiss(); }}
    onKeyDown={event => {
      // A programmatically focused marker card should tab into its own fields.
      if (mobile && !(event.target as HTMLElement).matches('[data-marker-id]')) loopFocus(event);
    }}
    onClick={event => {
      if (!mobile || event.target !== event.currentTarget) return;
      const { top, bottom } = event.currentTarget.getBoundingClientRect();
      if (event.clientY < top || event.clientY >= bottom) dismiss();
    }}>
    <header><h2>{title}</h2><button aria-label={'Close ' + title} onClick={dismiss}><X size={18}/></button></header>
    <div className="sk-fields">{children}</div>
  </dialog>;
}
