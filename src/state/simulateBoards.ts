import { listSavedItems, loadAccountItem, type SavedItem } from '../account/cloudSaves';
import { readPersistentBoardSave } from '../account/sessionPersistence';
import { type Board, sampleBoard, uid } from '../domain/model';
import { parseBoard, SAVE_KEY } from '../domain/persistence';

export const BOARDS_KEY = 'bgb.simulate.boards.v1';

export interface SavedBoardEntry {
  id: string;
  name: string;
  savedAt: string;
  source: 'local' | 'account' | 'legacy' | 'sample';
  accountItemId?: string;
  board: Board;
}

export function starterEntry(): SavedBoardEntry {
  const board = sampleBoard();
  // Stable references keep sample marker rules and terrain tags valid across reloads.
  board.markers.forEach((marker, i) => { marker.id = 'sample-marker-' + i; });
  const structureIds = new Map<string, string>();
  board.structures.forEach((structure, i) => {
    const id = 'sample-structure-' + i;
    structureIds.set(structure.id, id);
    structure.id = id;
  });
  for (const element of board.elements) element.parentId = structureIds.get(element.parentId) ?? element.parentId;
  return { id: 'outpost', name: board.name, savedAt: new Date(0).toISOString(), source: 'sample', board };
}

function writeBoards(entries: SavedBoardEntry[]): boolean {
  try {
    const previous = localStorage.getItem(BOARDS_KEY);
    if (previous !== null) localStorage.setItem(BOARDS_KEY + '.previous', previous);
    localStorage.setItem(BOARDS_KEY, JSON.stringify(entries));
    return true;
  } catch { return false; }
}

function validEntry(entry: SavedBoardEntry) {
  return entry && typeof entry.id === 'string' && entry.id && typeof entry.savedAt === 'string'
    && Number.isFinite(Date.parse(entry.savedAt)) && ['local', 'account', 'legacy'].includes(entry.source)
    && (entry.accountItemId === undefined || typeof entry.accountItemId === 'string')
    && entry.name === entry.board?.name;
}

export function readSavedBoards(): SavedBoardEntry[] {
  try {
    const raw = localStorage.getItem(BOARDS_KEY);
    if (raw) {
      const entries = JSON.parse(raw);
      if (!Array.isArray(entries) || !entries.every(validEntry)) return [];
      if (entries.length) return entries.map(entry => ({ ...entry, board: parseBoard(JSON.stringify(entry.board)) }));
    }
  } catch { return []; }

  for (const read of [() => sessionStorage.getItem(SAVE_KEY), readPersistentBoardSave]) {
    try {
      const raw = read();
      if (!raw) continue;
      const board = parseBoard(raw);
      // An undated legacy copy should never displace a newer, timestamped account save.
      const entry: SavedBoardEntry = { id: uid(), name: board.name, savedAt: new Date(0).toISOString(), source: 'legacy', board };
      writeBoards([entry]);
      return [entry];
    } catch { /* A corrupt tab save need not hide a valid persistent one. */ }
  }
  return [];
}

export function recordSavedBoard(board: Board, item?: Pick<SavedItem, 'id' | 'updatedAt'>): boolean {
  const entries = readSavedBoards();
  const existing = entries.find(entry => entry.name === board.name);
  const next: SavedBoardEntry = {
    id: existing?.id ?? uid(), name: board.name, board,
    savedAt: item?.updatedAt ?? new Date().toISOString(),
    source: item ? 'account' : 'local', accountItemId: item?.id,
  };
  return writeBoards([next, ...entries.filter(entry => entry !== existing)]);
}

export function mergeBoards(entries: SavedBoardEntry[]): SavedBoardEntry[] {
  const byName = new Map<string, SavedBoardEntry>();
  for (const entry of entries) {
    const current = byName.get(entry.name);
    if (!current || Date.parse(entry.savedAt) > Date.parse(current.savedAt)) byName.set(entry.name, entry);
  }
  return [...byName.values()].sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt));
}

export async function accountBoards(): Promise<SavedBoardEntry[]> {
  const items = (await listSavedItems()).filter(item => item.itemType === 'board');
  const boards: SavedBoardEntry[] = [];
  for (const item of items) {
    try {
      const { payload } = item.objectPath ? await loadAccountItem(item.id) : item;
      const board = parseBoard(JSON.stringify(payload));
      boards.push({ id: item.id, accountItemId: item.id, source: 'account', savedAt: item.updatedAt, name: board.name, board });
    } catch { /* Skip an unavailable or malformed item without losing the rest. */ }
  }
  return boards;
}

export function markerTokens(board: Board) {
  const counts = { objective: 0, terminal: 0 };
  return board.markers.flatMap(({ type, id }) => {
    if (type !== 'objective' && type !== 'terminal') return [];
    return [{ id, type, symbol: (type === 'objective' ? 'O' : 'T') + ++counts[type] }];
  });
}

export function boardDetails(board: Board): string {
  const tokens = markerTokens(board);
  function label(type: 'objective' | 'terminal', abbreviation: string) {
    const group = tokens.filter(token => token.type === type);
    const range = group.length > 1 ? '–' + group.at(-1)!.symbol : '';
    return group.length + ' ' + abbreviation + (group.length ? ' (' + group[0].symbol + range + ')' : '');
  }
  return `${board.width}" × ${board.depth}" · ${label('objective', 'obj')} · ${label('terminal', 'term')}`;
}

export const boardLabel = (board: Board) => `${board.name} · ${boardDetails(board)}`;
