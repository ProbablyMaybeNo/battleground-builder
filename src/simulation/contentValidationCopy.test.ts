import { describe, expect, it } from 'vitest';
import { ContentValidationError, createDefaultLibrary, validateContentDocument, type GameLibrary } from './content';
import { parseContentJSON } from './contentStorage';
import { highlightedFieldKeys, libraryValidationNotice } from './contentValidationCopy';

function fixture(): GameLibrary {
  const library = createDefaultLibrary();
  library.id = 'library.test';
  library.name = 'Custom test system';
  library.stats.push({ id: 'speed', name: 'Move', min: 0, max: 10 });
  library.profiles.push({ id: 'scout', name: 'Scout', stats: { speed: 0 }, baseDiameter: 1, silhouette: 1, color: '#69d5ff' });
  library.teams.push({ id: 'blue', name: 'Blue team', units: [{ profileId: 'scout', quantity: 2 }] });
  return library;
}

function refused(mutate: (library: GameLibrary) => void) {
  const library = fixture();
  mutate(library);
  try {
    validateContentDocument(library);
  } catch (error) {
    return error;
  }
  throw new Error('expected validation to fail');
}

describe('library validation copy', () => {
  it('uses plain language for an empty name and keeps the raw path for developers', () => {
    for (const mutate of [
      (library: GameLibrary) => { library.stats[0].name = '   '; },
      (library: GameLibrary) => { library.factions = [{ id: 'red', name: '', color: '#112233' }]; },
      (library: GameLibrary) => { library.profiles[0].name = ''; },
      (library: GameLibrary) => { library.teams[0].name = ' '; },
      (library: GameLibrary) => {
        library.equipment = [{ id: 'kit', name: '', kind: 'equipment', slot: '', slotCost: 0, cost: 0, requiredTags: [], statModifiers: {}, notes: '' }];
      },
    ]) {
      const error = refused(mutate);
      expect(error).toBeInstanceOf(ContentValidationError);
      expect((error as ContentValidationError).code).toBe('invalid_value');
      expect((error as ContentValidationError).message).toMatch(/\.name: expected a non-empty string$/);
      const notice = libraryValidationNotice(error);
      expect(notice.message).toBe('Name is required.');
      expect(notice.message).not.toContain('$.');
      expect(notice.detail).toBe((error as ContentValidationError).message);
      expect(notice.fields).toContain('name');
      expect(notice.validation).toBe(true);
    }
  });

  it('names the minimum and maximum when the range is inverted', () => {
    const error = refused(library => { library.stats[0].min = 10; library.stats[0].max = 5; });
    expect(error).toBeInstanceOf(ContentValidationError);
    expect((error as ContentValidationError).code).toBe('invalid_range');
    expect((error as ContentValidationError).path).toBe('$.stats[0]');
    const notice = libraryValidationNotice((error as ContentValidationError).message);
    expect(notice.message).toBe('Minimum must be less than or equal to maximum.');
    expect(notice.detail).toBe('$.stats[0]: min must be less than or equal to max');
    expect(notice.fields).toEqual(['min', 'max']);
    expect(highlightedFieldKeys('stats', notice)).toEqual(new Set(['min', 'max']));
    expect(highlightedFieldKeys('units', notice).size).toBe(0);
  });

  it('describes a foreign library file without leading with the schema path', () => {
    let thrown: unknown;
    try { parseContentJSON(JSON.stringify({ foo: [1, 2, 3] })); } catch (error) { thrown = error; }
    expect(thrown).toBeInstanceOf(ContentValidationError);
    expect((thrown as ContentValidationError).code).toBe('invalid_library');
    const notice = libraryValidationNotice(thrown);
    expect(notice.message).toBe('This is not a Battleground Builder library.');
    expect(notice.message).not.toContain('$.schema');
    expect(notice.detail).toContain('$.schema');
    expect(notice.detail).toContain('nexus.game_library');
    expect(notice.fields).toEqual(['schema']);
    let arrayRoot: unknown;
    try { parseContentJSON('[]'); } catch (error) { arrayRoot = error; }
    expect(libraryValidationNotice(arrayRoot).message).toBe('This is not a Battleground Builder library.');
    expect(libraryValidationNotice(arrayRoot).detail).toBe('$: expected an object');
  });

  it('keeps invalid JSON in the same tone and does not surface a parser token', () => {
    let thrown: unknown;
    try { parseContentJSON('xx'); } catch (error) { thrown = error; }
    const notice = libraryValidationNotice(thrown);
    expect(notice.message).toBe('That file is not valid JSON.');
    expect(notice.message).not.toMatch(/Unexpected token|SyntaxError/);
    expect(notice.detail).toBe('');
    expect(notice.fields).toEqual(['schema']);
  });

  it('names the slot when a loadout exceeds capacity or the slot is missing', () => {
    const library = fixture();
    library.equipment = [{ id: 'rifle', name: 'Rifle', kind: 'weapon', slot: 'weapon', slotCost: 1, cost: 0, requiredTags: [], statModifiers: {}, notes: '' }];
    library.profiles[0].slots = { weapon: 2 };
    library.profiles[0].loadout = [{ equipmentId: 'rifle', quantity: 2 }, { equipmentId: 'rifle', quantity: 1 }];
    let overflow: unknown;
    try { validateContentDocument(library); } catch (error) { overflow = error; }
    const overflowNotice = libraryValidationNotice(overflow);
    expect(overflowNotice.message).toBe('This loadout uses 3 weapon slots, but only 2 are available.');
    expect(overflowNotice.message).not.toContain('$.');
    expect(overflowNotice.detail).toMatch(/\$\.profiles\[0\]\.loadout\[1\]\.quantity/);
    expect(overflowNotice.fields).toEqual(['loadout:1:quantity', 'slots:weapon']);

    library.profiles[0].loadout = [{ equipmentId: 'rifle', quantity: 1 }];
    library.profiles[0].slots = {};
    let missing: unknown;
    try { validateContentDocument(library); } catch (error) { missing = error; }
    const missingNotice = libraryValidationNotice(missing);
    expect(missingNotice.message).toBe('Add a "weapon" slot before using this equipment.');
    expect(missingNotice.detail).toContain('$.profiles[0].slots.weapon');
    expect(missingNotice.fields).toEqual(['slots:weapon']);
    expect(highlightedFieldKeys('units', missingNotice)).toEqual(new Set(['slots:weapon']));
  });

  it('names the unit when a saved value falls outside a narrowed stat range', () => {
    const library = fixture();
    library.stats[0].max = 4;
    library.profiles[0].stats.speed = 6;
    let thrown: unknown;
    try { validateContentDocument(library); } catch (error) { thrown = error; }
    expect(thrown).toBeInstanceOf(ContentValidationError);
    expect((thrown as ContentValidationError).path).toBe('$.profiles[0].stats.speed');
    const notice = libraryValidationNotice(thrown, library);
    expect(notice.message).toBe("Scout's Move must be between 0 and 4.");
    expect(notice.message).not.toContain('$.');
    expect(notice.detail).toBe('$.profiles[0].stats.speed: must be between 0 and 4');
    expect(notice.dependentStatId).toBe('speed');
    expect(notice.fields).toEqual(['stats:speed']);
    expect(highlightedFieldKeys('units', notice)).toEqual(new Set(['stats:speed']));
    expect(highlightedFieldKeys('stats', notice, 'speed')).toEqual(new Set(['min', 'max']));
    expect(highlightedFieldKeys('stats', notice, 'toughness').size).toBe(0);
    expect(libraryValidationNotice(thrown).message).toBe("A saved unit's speed must be between 0 and 4.");
  });

  it('leaves an already friendly refusal unchanged and still accepts a legal library', () => {
    const refusal = libraryValidationNotice('This stat is used by a profile, equipment item, or weapon check. Remove those references first.');
    expect(refusal.message).toBe('This stat is used by a profile, equipment item, or weapon check. Remove those references first.');
    expect(refusal.validation).toBe(false);
    expect(refusal.detail).toBe('');
    expect(refusal.fields).toEqual([]);
    expect(() => validateContentDocument(fixture())).not.toThrow();
    const saved = fixture();
    const attempted = structuredClone(saved);
    attempted.stats[0].name = '';
    let stored = saved;
    try { stored = parseContentJSON(JSON.stringify(attempted)); } catch (error) {
      const notice = libraryValidationNotice(error);
      expect(notice.message).toBe('Name is required.');
      expect(notice.validation).toBe(true);
    }
    expect(stored).toBe(saved);
    expect(saved.stats[0].name).toBe('Move');
  });
});
