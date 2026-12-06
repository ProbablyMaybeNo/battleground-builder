import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { toneGlyph, toneWord, type Tone } from './InlineMessage';
import { Button } from './Button';

/** Dismisses itself after 4 seconds; errors stay until dismissed. */
export function Toast({ tone = 'success', word = toneWord[tone], children, onDismiss, onDismissClick }: { tone?: Tone; word?: string; children: ReactNode; onDismiss: () => void; onDismissClick?: () => void }) {
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (focused || tone === 'error' || tone === 'progress') return;
    const timer = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timer);
  }, [tone, children, focused, onDismiss]);
  const toast = <div className={`ui-toast ui-tone-${tone}`} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
    <span role={tone === 'error' ? 'alert' : 'status'}><span className="ui-message-glyph" aria-hidden="true">{toneGlyph[tone]} </span><b>{word}.</b> {children}</span>
    <Button variant="tertiary" onClick={() => { onDismiss(); onDismissClick?.(); }}>Dismiss</Button>
  </div>;
  const region = globalThis.document?.getElementById('workspace-notices');
  return region ? createPortal(toast, region) : toast;
}
