import { afterEach, describe, expect, it, vi } from 'vitest';
import { isForeignHash, parseHash, resolveWorkspace } from './workspaceRouting';

afterEach(() => vi.unstubAllGlobals());

describe('workspace hashes', () => {
  it('accepts only workspace-level hashes', () => {
    expect(['#board', '#library', '#mechanics', '#battle'].map(parseHash)).toEqual(['board', 'library', 'mechanics', 'battle']);
    expect(['#library/units', '#library/units/1'].map(parseHash)).toEqual(['library', 'library']);
    for (const hash of ['', '#', '#data', '#board/1', '#Board']) expect(parseHash(hash)).toBeNull();
  });

  it('falls back to the last workspace, then board', () => {
    vi.stubGlobal('localStorage', { getItem: () => '"battle"' });
    expect(resolveWorkspace('#nope')).toBe('battle');
    expect(resolveWorkspace('#library')).toBe('library');
    vi.stubGlobal('localStorage', { getItem: () => null });
    expect(resolveWorkspace('')).toBe('board');
  });

  it('leaves auth redirect hashes alone', () => {
    expect(isForeignHash('#access_token=x&type=recovery')).toBe(true);
    expect(isForeignHash('#library')).toBe(false);
  });
});
