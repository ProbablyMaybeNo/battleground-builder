import { describe, expect, it } from 'vitest';
import { libraryPath, parseLibraryHash } from './libraryNav';

describe('library addresses', () => {
  it('round-trips a category and an id', () => {
    const location = { category: 'units' as const, entryId: 'settlements:a/b=c' };
    expect(libraryPath(location)).not.toContain('=');
    expect(parseLibraryHash(`#${libraryPath(location)}`)).toEqual(location);
  });

  it('falls back when a part is unknown', () => {
    expect(parseLibraryHash('#library/attic/1')).toEqual({ category: null, entryId: null });
    expect(parseLibraryHash('#library/units/%')).toEqual({ category: 'units', entryId: null });
    expect(parseLibraryHash('#library/game-system/1')).toEqual({ category: 'game-system', entryId: null });
    expect(libraryPath({ category: null, entryId: null })).toBe('library');
  });
});
