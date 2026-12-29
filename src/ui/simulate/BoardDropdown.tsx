import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { boardDetails, boardLabel, type SavedBoardEntry } from '../../state/simulateBoards';

interface Props {
  entries: SavedBoardEntry[];
  selected: SavedBoardEntry;
  onSelect: (entry: SavedBoardEntry) => void;
}

export default function BoardDropdown({ entries, selected, onSelect }: Props) {
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const open = active !== null;
  const begin = () => setActive(entries.indexOf(selected));
  const close = () => { setActive(null); trigger.current?.focus(); };
  const choose = (entry: SavedBoardEntry) => { onSelect(entry); close(); };

  useEffect(() => {
    if (active !== null) {
      list.current?.focus({ preventScroll: true });
      list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
    }
  }, [active]);

  return <div className="sim-dropdown" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setActive(null);
  }}>
    <button ref={trigger} aria-label={(selected.source === 'sample' ? 'Sample board: ' : 'Saved board: ') + boardLabel(selected.board)}
      aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? 'sim-boards' : undefined}
      onClick={() => open ? close() : begin()}
      onKeyDown={event => {
        if (['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); begin(); }
      }}>
      <strong title={selected.name}>{selected.name}</strong><ChevronDown size={18}/>
      <small>{boardDetails(selected.board)}</small>
    </button>
    {open && <div ref={list} role="listbox" tabIndex={-1} aria-label="Saved boards" id="sim-boards"
      aria-activedescendant={'sim-option-' + active} onKeyDown={event => {
        switch (event.key) {
          case 'Escape': close(); break;
          case 'ArrowDown': setActive((active + 1) % entries.length); break;
          case 'ArrowUp': setActive((active + entries.length - 1) % entries.length); break;
          case 'Home': setActive(0); break;
          case 'End': setActive(entries.length - 1); break;
          case 'Enter': case ' ': choose(entries[active]); break;
          default: return;
        }
        event.preventDefault();
      }}>
      {entries.map((entry, index) => <div key={entry.id} role="option" id={'sim-option-' + index}
        aria-selected={entry === selected} data-active={index === active} title={entry.name}
        onMouseDown={event => event.preventDefault()} onClick={() => choose(entry)}>
        <span>{entry.source === 'sample' && 'Sample · '}{boardLabel(entry.board)}</span>{entry === selected && <Check size={16}/>}
      </div>)}
    </div>}
  </div>;
}
