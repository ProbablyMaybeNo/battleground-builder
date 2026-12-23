import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';

const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]';

/** Where Tab must jump to stay inside the dialog, or null when the browser's own move already does. `at` is -1 when none of the items has focus. */
export function loopIndex(count: number, at: number, backwards: boolean): number | null {
  if (!count) return null;
  if (backwards) return at <= 0 ? count - 1 : null;
  return at === -1 || at === count - 1 ? 0 : null;
}

export function loopFocus(event: KeyboardEvent<HTMLDialogElement>) {
  const dialog = event.currentTarget;
  if (event.key !== 'Tab' || event.ctrlKey || event.altKey || event.metaKey || (event.target as Element).closest('dialog') !== dialog) return;
  const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(item => item.tabIndex >= 0 && !item.matches(':disabled') && item.getClientRects().length > 0);
  const next = loopIndex(items.length, items.indexOf(document.activeElement as HTMLElement), event.shiftKey);
  if (next === null) return;
  event.preventDefault();
  items[next].focus();
}

/** Modal dialog for confirms and small single-purpose inputs. The native element makes the page inert and returns focus; Tab loops here. */
export function Dialog({ open, title, onClose, footer, children }: { open: boolean; title: string; onClose: () => void; footer?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);
  return <dialog ref={ref} className="ui-dialog" aria-labelledby={id} onKeyDown={event => {
    if (event.key === 'Escape' && event.repeat) event.preventDefault();
    loopFocus(event);
  }} onCancel={event => { if (event.target !== event.currentTarget) return; event.preventDefault(); onClose(); }}>
    <h2 id={id}>{title}</h2>
    {children}
    {footer && <footer>{footer}</footer>}
  </dialog>;
}
