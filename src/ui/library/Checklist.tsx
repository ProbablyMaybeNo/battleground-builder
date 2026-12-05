/** Getting started, in build order. The first empty category is "Next". */
import { Button } from '../components';
import type { ContentDocument } from '../../simulation/content';
import type { LibraryCategory } from '../../state/libraryNav';
import { entriesOf, type EntryKind } from './validation';

export const BUILD_ORDER: EntryKind[] = ['stats', 'factions', 'equipment', 'units', 'teams'];
export const CATEGORY_NAMES: Record<LibraryCategory, string> = { stats: 'Stats', factions: 'Factions', equipment: 'Equipment', units: 'Units', teams: 'Teams', 'game-system': 'Game system' };

export function Checklist({ content, onOpen, onHide }: { content: ContentDocument; onOpen: (kind: EntryKind) => void; onHide: () => void }) {
  const counts = BUILD_ORDER.map(kind => entriesOf(content, kind).length);
  const done = counts.filter(Boolean).length;
  const next = counts.findIndex(count => !count);
  return <section className="lib-checklist" aria-label="Getting started">
    <b>Getting started <span>{done} of {BUILD_ORDER.length}</span></b>
    {next < 0
      ? <p><span className="lib-done" aria-hidden="true">✓ </span>Setup complete · {done} of {BUILD_ORDER.length} steps done</p>
      : <ol>{BUILD_ORDER.map((kind, index) => {
        const state = counts[index] ? 'done' : index === next ? 'next' : 'later';
        return <li key={kind}><button type="button" data-state={state} aria-current={index === next ? 'step' : undefined} onClick={() => onOpen(kind)}>
          <span aria-hidden="true">{state === 'done' ? '✓' : state === 'next' ? '○' : '–'}</span>
          <span>{CATEGORY_NAMES[kind]}<small>{state === 'done' ? `Done · ${counts[index]}` : state === 'next' ? 'Next' : 'Not started'}</small></span>
        </button></li>;
      })}</ol>}
    <Button variant="tertiary" onClick={onHide}>Hide</Button>
  </section>;
}
