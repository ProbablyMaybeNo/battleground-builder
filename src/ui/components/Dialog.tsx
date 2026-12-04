import { useEffect, useId, useRef, type ReactNode } from 'react';

/** Modal dialog for confirms and small single-purpose inputs. The native element traps focus and returns it. */
export function Dialog({ open, title, onClose, footer, children }: { open: boolean; title: string; onClose: () => void; footer?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);
  return <dialog ref={ref} className="ui-dialog" aria-labelledby={id} onCancel={event => { if (event.target !== event.currentTarget) return; event.preventDefault(); onClose(); }}>
    <h2 id={id}>{title}</h2>
    {children}
    {footer && <footer>{footer}</footer>}
  </dialog>;
}
