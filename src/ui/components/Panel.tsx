import { useId, type ReactNode } from 'react';

/** The only bordered container: `main` (lime) to work in, `nav` (cyan) to navigate with. Never nest panels. */
export function Panel({ title, variant = 'main', hotkey, count, children, className = '' }: { title: string; variant?: 'main' | 'nav'; hotkey?: number; count?: ReactNode; children: ReactNode; className?: string }) {
  const id = useId();
  return <section className={`ui-panel ui-panel-${variant} ${className}`} aria-labelledby={id}>
    <header>{hotkey && <span className="ui-hotkey" aria-hidden="true">{hotkey}</span>}<h3 id={id}>{title}</h3>{count !== undefined && <span className="ui-panel-count">{count}</span>}</header>
    {children}
  </section>;
}
