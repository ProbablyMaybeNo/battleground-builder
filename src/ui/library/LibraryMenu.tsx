/** The header "Library ⋯" menu. A disclosure of ordinary buttons; Escape or an outside press closes it. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../components';

export function LibraryMenu({ children }: { children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  return <div ref={root} className="lib-menu" onKeyDown={event => { if (open && event.key === 'Escape') { event.stopPropagation(); close(); trigger.current?.focus(); } }}>
    <Button ref={trigger} aria-expanded={open} onClick={() => setOpen(value => !value)}>Library ⋯</Button>
    {/* Kept mounted so an account save can finish and report after the menu closes. */}
    <div className="lib-menu-list" role="group" aria-label="Library menu" hidden={!open}>{children(close)}</div>
  </div>;
}
