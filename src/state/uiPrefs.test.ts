import { afterEach, describe, expect, it, vi } from 'vitest';
import { prefKey, readPref, writePref, type PrefName } from './uiPrefs';

function memoryStorage() {
  const map = new Map<string, string>();
  return { map, getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => { map.set(key, value); } };
}
const names: PrefName[] = ['last-workspace', 'side-panel', 'advanced', 'help-open', 'welcome-dismissed', 'library-save-notice'];
const defaults = ['board', false, false, false, false, false];

afterEach(() => vi.unstubAllGlobals());

describe('uiPrefs', () => {
  it('uses bgb.ui.<name>.v1 keys, never nexus.*', () => {
    expect(names.map(prefKey)).toEqual(names.map(name => `bgb.ui.${name}.v1`));
  });

  it('returns defaults when nothing is stored', () => {
    vi.stubGlobal('localStorage', memoryStorage());
    expect(names.map(name => readPref(name))).toEqual(defaults);
  });

  it('round-trips valid values', () => {
    const storage = memoryStorage();
    vi.stubGlobal('localStorage', storage);
    writePref('last-workspace', 'simulate');
    writePref('help-open', true);
    expect(readPref('last-workspace')).toBe('simulate');
    expect(readPref('help-open')).toBe(true);
    expect(storage.map.get('bgb.ui.last-workspace.v1')).toBe('"simulate"');
  });

  it.each(['"library"', '"battle"', '"mechanics"', '', 'not json', 'null', '42', '"attic"', '{}', '[]', '"true"'])('falls back on bad value %j', raw => {
    const storage = memoryStorage();
    vi.stubGlobal('localStorage', storage);
    for (const name of names) storage.setItem(prefKey(name), raw);
    expect(names.map(name => readPref(name))).toEqual(defaults);
  });

  it('never throws when storage is blocked or absent', () => {
    const blocked = () => { throw Error('blocked'); };
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });
    expect(readPref('last-workspace')).toBe('board');
    expect(() => writePref('advanced', true)).not.toThrow();
    vi.stubGlobal('localStorage', undefined);
    expect(readPref('side-panel')).toBe(false);
    expect(() => writePref('side-panel', true)).not.toThrow();
  });
});
