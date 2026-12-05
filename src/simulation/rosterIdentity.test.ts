import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { instantiateTeam, parseLibrary, serializeLibrary, type ContentDocument, type Team } from './content';
import { testLibrary } from './testContent';
import { parseBoard } from '../domain/persistence';
import { sampleBoard } from '../domain/model';
import { duplicateRosterName, presetColor, rosterColor, rosterNumbers, splitRosterEntry, TEAM_PRESET_COLORS } from './rosterIdentity';

const withTeam = (patch: (team: Team) => void): ContentDocument => { const library = testLibrary(); patch(library.teams[0]); return library; };
const roundTrip = (library: ContentDocument) => parseLibrary(serializeLibrary(library));

describe('roster colour and unit numbers: old data', () => {
  it('loads a library without the new fields and adds none', () => {
    const loaded = roundTrip(testLibrary());
    for (const team of loaded.teams) {
      expect(team).not.toHaveProperty('color');
      for (const entry of team.units) expect(entry).not.toHaveProperty('number');
    }
  });

  it('loads the library stored in the 2f60b4d backup unchanged', () => {
    const backup = JSON.parse(readFileSync(new URL('../../e2e/fixtures/profile-2f60b4d.json', import.meta.url), 'utf8'));
    const stored = backup.databases['nexus.content.v1'].stores.content.values[0].document;
    expect(parseLibrary(JSON.stringify(stored))).toEqual(stored);
  });

  it('loads boards without symbols', () => {
    expect(parseBoard(JSON.stringify(sampleBoard())).structures.every(item => item.symbol === undefined)).toBe(true);
  });
});

describe('roster colour and unit numbers: new data', () => {
  it('round-trips through export and import', () => {
    const loaded = roundTrip(withTeam(team => { team.color = '#FFC24D'; team.units[0].number = 12; team.units[2].number = 1; }));
    expect(loaded.teams[0].color).toBe('#FFC24D');
    expect(loaded.teams[0].units.map(entry => entry.number)).toEqual([12, undefined, 1]);
    expect(instantiateTeam(loaded, loaded.teams[0].id)).toHaveLength(4);
  });

  it.each([0, 100, 1.5, '3'])('rejects the unit number %s', value => {
    expect(() => roundTrip(withTeam(team => { team.units[0].number = value as number; }))).toThrow(/units\[0\]\.number/);
  });

  it('rejects duplicate numbers in one roster but allows them across rosters', () => {
    expect(() => roundTrip(withTeam(team => { team.units[0].number = 4; team.units[1].number = 4; }))).toThrow(/already used/);
    const library = testLibrary();
    library.teams[0].units[0].number = 4; library.teams[1].units[0].number = 4;
    expect(() => roundTrip(library)).not.toThrow();
  });

  it('rejects a malformed colour', () => {
    expect(() => roundTrip(withTeam(team => { team.color = 'blue'; }))).toThrow(/color/);
  });

  it('round-trips board symbols and rejects long ones', () => {
    const board = sampleBoard();
    board.structures[0].symbol = 'HQ';
    board.markers[0].symbol = '★';
    const loaded = parseBoard(JSON.stringify(board));
    expect([loaded.structures[0].symbol, loaded.markers[0].symbol]).toEqual(['HQ', '★']);
    board.markers[0].symbol = 'ABC';
    expect(() => parseBoard(JSON.stringify(board))).toThrow(/symbol/);
  });
});

describe('automatic numbering', () => {
  it('numbers models 1..n in roster order', () => {
    expect(rosterNumbers(testLibrary().teams[0])).toEqual([[1], [2, 3], [4]]);
  });

  it('stays unique around overrides', () => {
    const numbers = rosterNumbers({ units: [{ profileId: 'a', quantity: 2 }, { profileId: 'b', quantity: 3, number: 2 }, { profileId: 'c', quantity: 1, number: 1 }] });
    expect(numbers).toEqual([[3, 4], [2, 5, 6], [1]]);
    const all = numbers.flat();
    expect(new Set(all).size).toBe(all.length);
  });

  it('runs out after 99 instead of repeating', () => {
    const all = rosterNumbers({ units: [{ profileId: 'a', quantity: 101 }] })[0];
    expect(all.slice(-3)).toEqual([99, null, null]);
  });

  it('splits a multi-model entry so each model can be numbered', () => {
    const team = testLibrary().teams[0];
    team.units[1].number = 8;
    expect(splitRosterEntry(team, 1).map(entry => [entry.quantity, entry.number])).toEqual([[1, undefined], [1, 8], [1, undefined], [1, undefined]]);
  });
});

describe('roster colour', () => {
  it('uses the preset for the roster position until one is chosen, never the faction colour', () => {
    expect([0, 1, 6].map(index => rosterColor({}, index))).toEqual([presetColor(0), presetColor(1), presetColor(0)]);
    expect(rosterColor({ color: '#123456' }, 3)).toBe('#123456');
  });

  it('matches the preset swatch tokens', () => {
    const css = readFileSync(new URL('../ui/tokens.css', import.meta.url), 'utf8');
    TEAM_PRESET_COLORS.forEach((colour, index) => expect(css).toContain(`--team-preset-${index + 1}:${colour}`));
  });

  it('spots a repeated roster name', () => {
    const teams = testLibrary().teams;
    expect(duplicateRosterName(teams, { id: 'new', name: ' team alpha ' })).toBe(true);
    expect(duplicateRosterName(teams, teams[0])).toBe(false);
  });
});
