import { useEffect, useRef } from 'react';
import { Grid2X2, Dices } from 'lucide-react';
import type { Workspace } from '../../state/uiPrefs';
import { useAccountEmail } from '../../account/useAccountEmail';
import { Button, InlineMessage } from '../components';

export default function Welcome({ onChoose, onDismiss }: { onChoose: (workspace: Workspace) => void; onDismiss: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  const email = useAccountEmail();
  useEffect(() => { title.current?.focus(); }, []);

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
        <Dices size={28} aria-hidden="true" />
        <h2>Test your rules</h2>
        <p>Choose a saved board and preview the table for a mechanic test.</p>
        <Button variant="primary" onClick={() => onChoose('simulate')}>Test your rules</Button>
      </section>
    </div>
    {!email && <InlineMessage tone="info">Drafts stay in this tab. Boards you save for Simulate stay in this browser.</InlineMessage>}
    <div className="welcome-footer">
      <Button variant="tertiary" onClick={onDismiss}>Skip for now</Button>
      <p>Reopen Welcome from Help.</p>
    </div>
  </section>;
}
