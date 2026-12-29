import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSessionStorageProxy } from '../account/sessionPersistence';
import { emptyBoard, sampleBoard } from '../domain/model';
import { parseBoard, SAVE_KEY } from '../domain/persistence';
import { BOARDS_KEY, boardLabel, mergeBoards, readSavedBoards, recordSavedBoard, starterEntry } from './simulateBoards';

function storage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  } as unknown as Storage;
}

describe('Simulate saved boards', () => {
  let persistent: Storage;
  beforeEach(() => {
    persistent = storage();
    vi.stubGlobal('sessionStorage', storage());
    vi.stubGlobal('localStorage', createSessionStorageProxy(persistent, sessionStorage));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('provides a stable sample without writing a saved board', () => {
    const sample = starterEntry();
    expect(sample).toMatchObject({ name: 'Outpost / Sector 07', source: 'sample' });
    expect(sample.board.markers).toEqual(starterEntry().board.markers);
    expect(sample.board.structures.map(s => s.id)).toEqual(starterEntry().board.structures.map(s => s.id));
    expect(readSavedBoards()).toEqual([]);
    expect(localStorage.getItem(BOARDS_KEY)).toBeNull();
  });

  it('keeps all six sample openings attached to stable structure ids', () => {
    const { board } = starterEntry();
    const ids = board.structures.map(s => s.id);
    expect(ids).toEqual(ids.map((_, i) => 'sample-structure-' + i));
    expect(board.elements).toHaveLength(6);
    for (const element of board.elements) expect(ids).toContain(element.parentId);
    expect(board.elements.map(e => e.parentId)).toEqual(starterEntry().board.elements.map(e => e.parentId));
    expect(parseBoard(JSON.stringify(board))).toEqual(board);
  });

  it.each(['session', 'persistent'])('seeds once from %s storage without changing either original', source => {
    const raw = JSON.stringify(sampleBoard());
    persistent.setItem(SAVE_KEY, source === 'persistent' ? raw : 'older');
    sessionStorage.setItem(SAVE_KEY, source === 'session' ? raw : 'broken');
    localStorage.setItem(BOARDS_KEY, '[]');
    const entries = readSavedBoards();
    expect(entries).toMatchObject([{ source: 'legacy', board: JSON.parse(raw) }]);
    expect(readSavedBoards()).toEqual(entries);
    expect(localStorage.getItem(BOARDS_KEY + '.previous')).toBe('[]');
    expect(persistent.getItem(SAVE_KEY)).toBe(source === 'persistent' ? raw : 'older');
    expect(sessionStorage.getItem(SAVE_KEY)).toBe(source === 'session' ? raw : 'broken');
  });

  it('upserts by name with stable IDs, a previous copy and newest-wins merging', () => {
    const board = emptyBoard();
    recordSavedBoard(board);
    const first = readSavedBoards()[0];
    const before = localStorage.getItem(BOARDS_KEY);
    recordSavedBoard({ ...board, width: 20 }, { id: 'account-id', updatedAt: '2099-01-01T00:00:00Z' });
    expect(localStorage.getItem(BOARDS_KEY + '.previous')).toBe(before);
    recordSavedBoard({ ...board, name: 'Another board' });
    const entries = readSavedBoards();
    expect(entries).toHaveLength(2);
    expect(entries[1]).toMatchObject({ id: first.id, source: 'account', accountItemId: 'account-id', board: { width: 20 } });
    expect(mergeBoards([first, ...entries, first])).toEqual([entries[1], entries[0]]);
  });

  it.each(['{bad', 'null', '{}', '[null]', '[{"board":{}}]'])('rejects malformed storage %s', raw => {
    localStorage.setItem(BOARDS_KEY, raw);
    expect(readSavedBoards()).toEqual([]);
  });

  it('does not throw on blocked storage', () => {
    vi.stubGlobal('localStorage', { getItem() { throw Error('denied'); } });
    expect(readSavedBoards()).toEqual([]);
    expect(recordSavedBoard(emptyBoard())).toBe(false);
  });

  it('formats dimensions and marker ranges, ignoring deployment zones', () => {
    const board = emptyBoard(24, 18);
    board.name = 'Outpost 9';
    expect(boardLabel(board)).toBe('Outpost 9 · 24" × 18" · 0 obj · 0 term');
    const marker = sampleBoard().markers[0];
    board.markers = [marker, { ...marker, id: '2' }, { ...marker, id: '3', type: 'deployment' }, { ...marker, id: '4', type: 'terminal' }];
    expect(boardLabel(board)).toBe('Outpost 9 · 24" × 18" · 2 obj (O1–O2) · 1 term (T1)');
  });
});
