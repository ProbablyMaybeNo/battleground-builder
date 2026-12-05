/** Which mechanic the Mechanics workspace shows: `#mechanics` or `#mechanics/<id>`. */
import { create } from 'zustand';

export function parseMechanicsHash(hash: string): string | null {
  const [workspace, ...rest] = hash.replace(/^#/, '').split('/');
  if (workspace !== 'mechanics' || !rest.length) return null;
  try { return decodeURIComponent(rest.join('/')) || null; } catch { return null; }
}

export const mechanicsPath = ({ mechanicId }: { mechanicId: string | null }): string => mechanicId ? `mechanics/${encodeURIComponent(mechanicId)}` : 'mechanics';

export interface MechanicsNav {
  mechanicId: string | null;
  /** Set when a correction (unknown or deleted id) should replace the history entry, not add one. */
  replace: boolean;
  show: (mechanicId: string | null, replace?: boolean) => void;
}

export const useMechanicsNav = create<MechanicsNav>(set => ({
  mechanicId: typeof window === 'undefined' ? null : parseMechanicsHash(window.location.hash),
  replace: false,
  show: (mechanicId, replace = false) => set({ mechanicId, replace }),
}));
