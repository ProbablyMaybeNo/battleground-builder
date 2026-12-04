import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function ListRow({ title, meta, trailing, selected = false, className = '', ...props }: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'title'> & { title: ReactNode; meta?: ReactNode; trailing?: ReactNode; selected?: boolean }) {
  return <button {...props} type="button" aria-pressed={selected} className={`ui-list-row ${className}`}>
    <span className="ui-list-row-text"><span>{title}</span>{meta && <small>{meta}</small>}</span>
    {trailing && <span className="ui-list-row-trailing">{trailing}</span>}
  </button>;
}
