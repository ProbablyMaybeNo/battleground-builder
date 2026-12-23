import { afterEach, describe, expect, it, vi } from 'vitest';
import { isForeignHash, parseHash, parseSimulateView, resolveWorkspace } from './workspaceRouting';

afterEach(() => vi.unstubAllGlobals());

describe('workspace hashes', () => {
  it('maps removed and unknown paths to Simulate and parses its report', () => {
    expect(parseHash('#board')).toBe('board');
    for (const hash of ['#library', '#mechanics/a', '#battle/setup', '#data', '#board/1', '#simulate', '#simulate/report']) {
      expect(parseHash(hash)).toBe('simulate');
      expect(parseSimulateView(hash)).toBe(hash === '#simulate/report' ? 'report' : 'setup');
    }
  });

  it('uses the last valid workspace only for an empty hash', () => {
    vi.stubGlobal('localStorage', { getItem: () => '"battle"' });
    expect(resolveWorkspace('')).toBe('board');
    expect(resolveWorkspace('#unknown')).toBe('simulate');
    vi.stubGlobal('localStorage', { getItem: () => '"simulate"' });
    expect(resolveWorkspace('')).toBe('simulate');
  });

  it('leaves auth redirect hashes alone', () => {
    expect(isForeignHash('#access_token=x&type=recovery')).toBe(true);
    expect(isForeignHash('#library')).toBe(false);
  });
});
