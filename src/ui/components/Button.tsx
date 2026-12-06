import { forwardRef, type ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'danger';
export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; pending?: boolean };

/** At most one `primary` per view. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ variant = 'secondary', className = '', type = 'button', pending, disabled, children, ...props }, ref) {
  return <button {...props} ref={ref} type={type} disabled={disabled || pending} aria-busy={pending || undefined} className={`ui-button ui-button-${variant} ${className}`}>
    {pending ? <span className="ui-button-pending"><span aria-hidden="true">{children}</span><span role="status">○ Saving…</span></span> : children}
  </button>;
});
