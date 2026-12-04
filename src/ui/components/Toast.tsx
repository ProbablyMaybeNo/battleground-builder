import { useEffect, type ReactNode } from 'react';
import { toneGlyph, toneWord, type Tone } from './InlineMessage';
import { Button } from './Button';

/** Dismisses itself after 4 seconds; errors stay until dismissed. */
export function Toast({ tone = 'success', word = toneWord[tone], children, onDismiss }: { tone?: Tone; word?: string; children: ReactNode; onDismiss: () => void }) {
  useEffect(() => {
    if (tone === 'error' || tone === 'progress') return;
    const timer = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timer);
  }, [tone, children, onDismiss]);
  return <div className={`ui-toast ui-tone-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
    <span className="ui-message-glyph" aria-hidden="true">{toneGlyph[tone]}</span><span><b>{word}.</b> {children}</span>
    <Button variant="tertiary" onClick={onDismiss}>Dismiss</Button>
  </div>;
}
