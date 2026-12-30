import { useEffect, useRef } from 'react';
import { Grid2X2, Dices } from 'lucide-react';
import type { Workspace } from '../../state/uiPrefs';
import { useAccountEmail } from '../../account/useAccountEmail';
import { Button, InlineMessage } from '../components';

export default function Welcome({ onChoose, onDismiss }: { onChoose: (workspace: Workspace) => void; onDismiss: () => void }) {
  const root = useRef<HTMLElement>(null);
  const email = useAccountEmail();
  // Focus starts on the first choice. The app behind Welcome is inert (see App), and Tab wraps inside.
  // preventScroll keeps the heading in view on phones, where the first button sits below the fold.
  useEffect(() => { root.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }); root.current?.scrollTo?.(0, 0); }, []);

  return <section className="welcome" ref={root} aria-labelledby="welcome-title" onKeyDown={event => {
    if (event.key === 'Escape') { event.stopPropagation(); onDismiss(); }
    if (event.key !== 'Tab') return;
    const items = [...root.current!.querySelectorAll<HTMLElement>('button:not(:disabled)')];
    const [first, last] = [items[0], items[items.length - 1]];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }}>
    <h1 id="welcome-title">Welcome to Battleground Builder</h1>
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
        <p>Run a mechanic test on the sample board or one you’ve saved.</p>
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
