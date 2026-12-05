import { describe, expect, it } from 'vitest';
import { BATTLE_HOME, battlePath, parseBattleHash } from './battleNav';
import { installWorkspaceRouting, parseHash } from './workspaceRouting';

describe('battle hashes', () => {
  it('round-trips home, every step and every Load tab', () => {
    for (const hash of ['battle', 'battle/setup/teams', 'battle/setup/deploy', 'battle/setup/rules', 'battle/setup/review',
      'battle/load/demos', 'battle/load/saved', 'battle/load/files', 'battle/load/batches', 'battle/load/experiments']) {
      expect(battlePath(parseBattleHash(`#${hash}`))).toBe(hash);
      expect(parseHash(`#${hash}`)).toBe('battle');
    }
  });

  it('falls back on unknown parts', () => {
    expect(parseBattleHash('#battle/setup/attic')).toEqual({ view: 'setup', step: 'teams' });
    expect(parseBattleHash('#battle/load/attic')).toEqual({ view: 'load', tab: 'demos' });
    expect(parseBattleHash('#battle/attic')).toEqual(BATTLE_HOME);
    expect(parseBattleHash('#library/units')).toEqual(BATTLE_HOME);
  });
});

function fakes() {
  const entries: Array<{ hash: string; state: unknown }> = [{ hash: '#board', state: null }];
  let index = 0;
  const target = {
    location: { pathname: '/', search: '', get hash() { return entries[index].hash; } },
    history: {
      get state() { return entries[index].state; },
      replaceState(state: unknown, _: string, url: string) { entries[index] = { state, hash: url.slice(1) }; },
      pushState(state: unknown, _: string, url: string) { entries.splice(++index, entries.length, { state, hash: url.slice(1) }); },
      go() {},
    },
    document: { querySelector: () => null, activeElement: null },
    addEventListener() {}, removeEventListener() {},
  };
  const make = <T extends object>(state: T) => {
    const listeners = new Set<() => void>();
    return { getState: () => state, set(patch: Partial<T>) { Object.assign(state, patch); listeners.forEach(run => run()); }, subscribe(run: () => void) { listeners.add(run); return () => { listeners.delete(run); }; } };
  };
  return { target, entries, make };
}

describe('battle routing', () => {
  it('pushes a step change, replaces a correction, and pushes again when returning to Battle', () => {
    const { target, entries, make } = fakes();
    const store = make({ workspace: 'board' as string, setWorkspace: () => {} });
    const library = make({ category: 'stats', entryId: null, replace: false, show: () => {} });
    const mechanics = make({ mechanicId: null, replace: false, show: () => {} });
    const battle = make({ location: BATTLE_HOME as ReturnType<typeof parseBattleHash>, replace: false, show: () => {} });
    installWorkspaceRouting(store as never, target as never, library as never, mechanics as never, battle as never);
    store.set({ workspace: 'battle' });
    battle.set({ location: { view: 'setup', step: 'teams' } });
    expect(entries.map(entry => entry.hash)).toEqual(['#board', '#battle', '#battle/setup/teams']);
    battle.set({ location: { view: 'setup', step: 'deploy' }, replace: true });
    expect(entries.map(entry => entry.hash)).toEqual(['#board', '#battle', '#battle/setup/deploy']);
    store.set({ workspace: 'board' });
    store.set({ workspace: 'battle' });
    expect(entries.map(entry => entry.hash)).toEqual(['#board', '#battle', '#battle/setup/deploy', '#board', '#battle/setup/deploy']);
  });
});
