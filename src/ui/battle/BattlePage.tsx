/** The full-width Battle workspace outside a live battle. On Deploy the board shows through the middle. */
import { useLayoutEffect, useRef } from 'react';
import './battle.css';
import { useBattle } from '../../state/battle';
import { useBattleLayout } from '../../state/battleLayout';
import { useBattleNav } from '../../state/battleNav';
import { useSpatial } from '../../state/spatial';
import { X } from 'lucide-react';
import { Button } from '../components';
import { goToWorkspace } from '../shell/navigate';
import BattleHome from './BattleHome';
import LoadPage from './LoadPage';
import SetupPage from './SetupPage';

export default function BattlePage() {
  const location = useBattleNav(s => s.location);
  const layout = useBattleLayout();
  const root = useRef<HTMLElement>(null);
  const close = () => { goToWorkspace('board'); document.querySelector<HTMLButtonElement>('[data-workspace-tab="board"]')?.focus({ preventScroll: true }); };
  useLayoutEffect(() => { if (!document.activeElement || document.activeElement === document.body) root.current?.focus({ preventScroll: true }); }, []);
  return <aside ref={root} tabIndex={-1} id="workspace-panel-battle" aria-label="Battle" className="side-panel battle-page" data-view={location.view} data-layout={layout}
    onKeyDown={event => {
      if (event.key !== 'Escape' || (event.target as HTMLElement).closest('dialog')) return;
      event.stopPropagation();
      // In setup, Escape only stops placing or board picking, so a spare press never throws the user out.
      if (location.view !== 'setup') close();
      else if (useSpatial.getState().armed) useSpatial.getState().clear();
      else useBattle.getState().arm(null);
    }}>
    {location.view === 'home' ? <>
      <header className="setup-header"><h2>Battle</h2><div className="setup-actions"><Button variant="tertiary" aria-label="Close Battle" onClick={close}><X size={18} aria-hidden="true" /></Button></div></header>
      <BattleHome />
    </> : location.view === 'load' ? <LoadPage tab={location.tab} /> : <SetupPage step={location.step} />}
  </aside>;
}
