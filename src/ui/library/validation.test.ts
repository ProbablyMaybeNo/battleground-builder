import { describe, expect, it } from 'vitest';
import { ContentValidationError, validateContentDocument, type ContentDocument, type Team, type UnitProfile } from '../../simulation/content';
import { testLibrary } from '../../simulation/testContent';
import { describeContentError, fieldLabel, plainError, stripPaths, validateDraft } from './validation';

const failure = (change: (library: ContentDocument) => void) => {
  const library = testLibrary();
  change(library);
  try { validateContentDocument(library); } catch (error) { return { library, error: error as ContentValidationError }; }
  throw Error('expected the library to be invalid');
};

describe('roster quantity', () => {
  it.each([1.5, -1, 10001, Number.NaN])('M2-04: %s is explained with the range the field enforces', quantity => {
    const library = testLibrary();
    const team = structuredClone(library.teams[0]);
    team.units[0].quantity = quantity;
    const issue = validateDraft(library, 'teams', team).find(found => found.key === 'units[0].quantity');
    expect(issue?.message).toBe(Number.isNaN(quantity) ? 'Enter a number.' : 'Enter a whole number from 1 to 10000.');
  });
});

describe('content paths become field labels', () => {
  it.each([
    ['name', 'Name'], ['min', 'Minimum'], ['stats.example.stat.health', 'Health'], ['statModifiers.example.stat.armor', 'Armor modifier'],
    ['units[1].quantity', 'Roster row 2 · Quantity'], ['units[0].number', 'Roster row 1 · Unit number'], ['squads[0].coherency', 'Squad 1 · Coherency'],
    ['loadout[0].quantity', 'Loadout item 1 · Quantity'], ['slots.hand', '“hand” slot'], ['weapon.rangeBands[1].max', 'Range band 2 · Maximum'],
    ['weapon.coneAngle', 'Weapon · Cone angle'], ['weapon.check.sides', 'Saved attack check'], ['tags[2]', 'Tags'],
  ])('%s → %s', (key, label) => expect(fieldLabel(testLibrary(), key)).toBe(label));

  it('names the entry and field, with no path', () => {
    const { library, error } = failure(content => { content.teams[0].units[1].quantity = -1; });
    expect(describeContentError(library, error)).toMatchObject({ kind: 'teams', index: 0, key: 'units[1].quantity', label: 'Roster row 2 · Quantity' });
    expect(plainError(error, library)).toBe('Team “Team Alpha”, Roster row 2 · Quantity: Enter a whole number of at least 0.');
  });

  it('replaces internal IDs with names', () => {
    const { library, error } = failure(content => { content.profiles[0].slots = {}; });
    const message = plainError(error, library);
    expect(message).toContain('Training rifle');
    expect(message).not.toContain('$');
    expect(message).not.toContain('example.rifle');
  });

  it('strips paths from any other message', () => {
    expect(stripPaths('$.teams[0].units: cannot be used')).toBe('cannot be used');
    expect(stripPaths('Invalid battle setup: $.units[2].id: expected a non-empty string')).not.toContain('$');
  });
});

describe('draft checks', () => {
  it('reports every problem under its own field', () => {
    const library = testLibrary();
    const unit: UnitProfile = { ...structuredClone(library.profiles[0]), name: ' ', baseDiameter: 0, stats: { ...library.profiles[0].stats, 'example.stat.health': 50 } };
    expect(validateDraft(library, 'units', unit).map(issue => issue.key)).toEqual(['name', 'baseDiameter', 'stats.example.stat.health']);
  });

  it('flags duplicate and out-of-range unit numbers', () => {
    const library = testLibrary();
    const team: Team = structuredClone(library.teams[0]);
    team.units[0].number = 5; team.units[1].number = 5; team.units[2].number = 120;
    expect(validateDraft(library, 'teams', team).map(issue => issue.key)).toEqual(['units[0].number', 'units[1].number', 'units[2].number']);
  });

  it('accepts every example entry', () => {
    const library = testLibrary();
    for (const unit of library.profiles) expect(validateDraft(library, 'units', unit)).toEqual([]);
    for (const team of library.teams) expect(validateDraft(library, 'teams', team)).toEqual([]);
    for (const item of library.equipment!) expect(validateDraft(library, 'equipment', item)).toEqual([]);
  });
});
