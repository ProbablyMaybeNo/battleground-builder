import { describe, expect, it } from 'vitest';
import { requiresWorkspaceAccount } from './accessPolicy';

describe('workspace account entry policy', () => {
  it('requires a session on deployed hosts', () => {
    expect(requiresWorkspaceAccount('app.battlegroundbuilder.com', true)).toBe(true);
    expect(requiresWorkspaceAccount('battleground-builder.onrender.com', true)).toBe(true);
  });

  it('keeps localhost development and preview workflows available', () => {
    expect(requiresWorkspaceAccount('localhost', true)).toBe(false);
    expect(requiresWorkspaceAccount('127.0.0.1', true)).toBe(false);
    expect(requiresWorkspaceAccount('app.battlegroundbuilder.com', false)).toBe(false);
  });
});
