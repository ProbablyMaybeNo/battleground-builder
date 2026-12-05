/** Where the Library workspace is: `#library/<category>` or `#library/<category>/<id>`. */
import { create } from 'zustand';

export const LIBRARY_CATEGORIES = ['stats', 'factions', 'equipment', 'units', 'teams', 'game-system'] as const;
export type LibraryCategory = typeof LIBRARY_CATEGORIES[number];
export interface LibraryLocation { category: LibraryCategory | null; entryId: string | null }

export const isLibraryCategory = (value: unknown): value is LibraryCategory => (LIBRARY_CATEGORIES as readonly unknown[]).includes(value);

/** `#library…` → location. An unknown category or an undecodable id falls back to what is above it. */
export function parseLibraryHash(hash: string): LibraryLocation {
  const [workspace, category, ...rest] = hash.replace(/^#/, '').split('/');
  if (workspace !== 'library' || !isLibraryCategory(category)) return { category: null, entryId: null };
  let entryId: string | null = null;
  if (category !== 'game-system' && rest.length) {
    try { entryId = decodeURIComponent(rest.join('/')) || null; } catch { entryId = null; }
  }
  return { category, entryId };
}

export function libraryPath({ category, entryId }: LibraryLocation): string {
  if (!category) return 'library';
  return entryId ? `library/${category}/${encodeURIComponent(entryId)}` : `library/${category}`;
}

interface LibraryNav extends LibraryLocation {
  /** Set when a correction (unknown id, deleted entry) should replace the history entry, not add one. */
  replace: boolean;
  /** Name of the mechanic draft waiting for the user to come back, if any. */
  returnMechanic: string;
  show: (category: LibraryCategory | null, entryId?: string | null, replace?: boolean) => void;
}

const initial: LibraryLocation = typeof window === 'undefined' ? { category: null, entryId: null } : parseLibraryHash(window.location.hash);

export const useLibraryNav = create<LibraryNav>(set => ({
  ...initial,
  replace: false,
  returnMechanic: '',
  show: (category, entryId = null, replace = false) => set({ category, entryId, replace }),
}));
