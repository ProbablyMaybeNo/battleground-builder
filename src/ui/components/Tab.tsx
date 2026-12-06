import { forwardRef, type ButtonHTMLAttributes } from 'react';

/** A navigation tab. The hotkey digit is decorative; the shortcut is announced through `aria-keyshortcuts`. */
export const Tab = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { selected: boolean; hotkey?: number }>(
  function Tab({ selected, hotkey, children, className = '', ...props }, ref) {
    return <button {...props} ref={ref} type="button" role="tab" aria-selected={selected} tabIndex={selected ? 0 : -1}
      aria-keyshortcuts={hotkey ? `Control+${hotkey}` : undefined} className={`ui-tab ${className}`}>
      {hotkey && <span className="ui-hotkey" aria-hidden="true">{hotkey}</span>}{children}
    </button>;
  });

/** Arrow, Home and End movement inside a `role="tablist"`; selection follows focus. */
export function tabListKeys(event: React.KeyboardEvent<HTMLElement>) {
  const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const index = tabs.indexOf(event.target as HTMLButtonElement);
  if (index < 0) return;
  const vertical = event.currentTarget.getAttribute('aria-orientation') === 'vertical';
  const next = { [vertical ? 'ArrowDown' : 'ArrowRight']: index + 1, [vertical ? 'ArrowUp' : 'ArrowLeft']: index - 1, Home: 0, End: tabs.length - 1 }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  // Handled here: window-level board shortcuts must not also act on the same key.
  event.stopPropagation();
  const tab = tabs[(next + tabs.length) % tabs.length];
  tab.focus();
  tab.click();
}
