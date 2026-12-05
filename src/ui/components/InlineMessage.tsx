import type { ReactNode } from 'react';

export type Tone = 'error' | 'warning' | 'progress' | 'success' | 'info';
/** Status is always glyph + colour + word. */
export const toneGlyph: Record<Tone, string> = { error: '✗', warning: '!', progress: '○', success: '✓', info: 'i' };
export const toneWord: Record<Tone, string> = { error: 'Error', warning: 'Warning', progress: 'Working', success: 'Done', info: 'Note' };

export function InlineMessage({ tone = 'info', word = toneWord[tone], children }: { tone?: Tone; word?: string; children: ReactNode }) {
  return <p className={`ui-message ui-tone-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
    <span className="ui-message-glyph" aria-hidden="true">{toneGlyph[tone]}</span><span><b>{word}.</b> {children}</span>
  </p>;
}
