import { useEffect, useRef, useState } from 'react';
import { BookOpen, Grid2X2, Swords } from 'lucide-react';
import { useBattle } from '../../state/battle';
import { useCombat } from '../../state/combat';
import { useSettlementsBattle } from '../../state/settlementsBattle';
import { writePref } from '../../state/uiPrefs';
import type { Workspace } from '../../state/uiPrefs';
import { useAccountEmail } from '../../account/useAccountEmail';
import { Button, InlineMessage } from '../components';

function hasBattleToKeep() {
  if (useBattle.getState().active || useBattle.getState().setup || useCombat.getState().runtime ||
      useSettlementsBattle.getState().runtime || useCombat.getState().busy) return true;
  try {
    return ['nexus.battle.setup.v1', 'nexus.battle.runtime.v1', 'nexus.settlements.battle.v1'].some(key => localStorage.getItem(key) !== null);
  } catch { return true; }
}

export default function Welcome({ onChoose, onDismiss }: { onChoose: (workspace: Workspace) => void; onDismiss: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  const email = useAccountEmail();
  const [error, setError] = useState('');
  const [protectedBattle] = useState(hasBattleToKeep);
  useEffect(() => { title.current?.focus(); }, []);

  const startDemo = () => {
    if (hasBattleToKeep()) {
      setError('A battle or setup is already open or saved in this tab. Open Battle to resume it.');
      return;
    }
    const combat = useCombat.getState();
    combat.demo();
    if (useCombat.getState().runtime) onChoose('battle');
    else setError(useCombat.getState().message || 'The demo could not start. Try opening it from Battle.');
  };

  return <section className="welcome" aria-labelledby="welcome-title" onKeyDown={event => {
    if (event.key === 'Escape') { event.stopPropagation(); onDismiss(); }
  }}>
    <h1 id="welcome-title" ref={title} tabIndex={-1}>Welcome to Battleground Builder</h1>
    <p>Pick a starting point.</p>
    <div className="welcome-paths">
      <section>
        <Grid2X2 size={28} aria-hidden="true" />
        <h2>Build a board</h2>
        <p>Add terrain and objectives to your board, then save your work.</p>
        <Button onClick={() => onChoose('board')}>Build a board</Button>
      </section>
      <section>
        <BookOpen size={28} aria-hidden="true" />
        <h2>Set up a game</h2>
        <p>Use the Library checklist to create stats, equipment, units and teams.</p>
        <Button onClick={() => { writePref('library-checklist', false); onChoose('library'); }}>Set up a game</Button>
      </section>
      <section>
        <Swords size={28} aria-hidden="true" />
        <h2>Try a demo battle</h2>
        <p>Play a turn with two ready-to-play teams and the demo rules.</p>
        {protectedBattle ? <>
          <p>A battle or setup is already available in this tab.</p>
          <Button variant="primary" onClick={() => onChoose('battle')}>Open Battle</Button>
        </> : <Button variant="primary" onClick={startDemo}>Try a demo battle</Button>}
      </section>
    </div>
    {error && <InlineMessage tone="error">{error}</InlineMessage>}
    {!email && <InlineMessage tone="info">Work saved in this browser is kept in this tab. Download a backup before closing the tab.</InlineMessage>}
    <div className="welcome-footer">
      <Button variant="tertiary" onClick={onDismiss}>Skip for now</Button>
      <p>Reopen Welcome from Help.</p>
    </div>
  </section>;
}
