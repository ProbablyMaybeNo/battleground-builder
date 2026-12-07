/** Starting, keeping, restoring and closing battle setups. */
import type { BattleSetup } from '../../simulation/deployment';
import { parseBattleSetup, saveBattleSetup, serializeBattleSetup, setupFromTeams } from '../../simulation/deployment';
import type { ContentDocument } from '../../simulation/content';
import { suggestedStep } from '../../simulation/battleSetupFlow';
import { readGameSystem } from '../../simulation/gameSystem';
import { useBattle } from '../../state/battle';
import { useBattleDraft } from '../../state/battleDraft';
import { useBattleNav } from '../../state/battleNav';
import { useCombat } from '../../state/combat';
import { useEditor } from '../../state/editor';
import { useSpatial } from '../../state/spatial';

export type SavedSetup = BattleSetup & { name: string; savedAt: string };

const SAVED_SETUPS_KEY = 'nexus.battle.setups.v1';

export function readSavedSetups(): SavedSetup[] {
  try {
    const raw = localStorage.getItem(SAVED_SETUPS_KEY);
    if (!raw) return [];
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.flatMap(item => {
      try {
        if (!item || typeof item !== 'object') return [];
        const source = item as Record<string, unknown>;
        const setup = parseBattleSetup(JSON.stringify(source));
        return [{ ...setup, name: typeof source.name === 'string' ? source.name : 'Saved battle', savedAt: typeof source.savedAt === 'string' ? source.savedAt : '' }];
      } catch { return []; }
    });
  } catch { return []; }
}

const persist = (setups: SavedSetup[]) => localStorage.setItem(SAVED_SETUPS_KEY, JSON.stringify(setups.slice(0, 40)));

export function exportSetup(setup: BattleSetup, name: string): void {
  const url = URL.createObjectURL(new Blob([serializeBattleSetup({ ...setup, name: name.trim() || 'Untitled battle' })], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${name.trim().replace(/[^\w-]+/g, '-').toLowerCase() || 'battle-setup'}.json`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const setupName = (setup: BattleSetup): string => {
  const draft = useBattleDraft.getState();
  return draft.setupId === setup.id ? draft.name : readSavedSetups().find(saved => saved.id === setup.id)?.name ?? setup.name ?? 'Untitled battle';
};

const resetEditorForBattle = () => useEditor.setState({ mode: 'select', selected: [], elementParent: null });
const show = (setup: BattleSetup) => useBattleNav.getState().show({ view: 'setup', step: suggestedStep(setup, readGameSystem()) });

/** Keep the current setup in this browser, both as the resumable one and in the named list. */
export function keepSetup(setup: BattleSetup): void {
  const next = structuredClone(setup);
  saveBattleSetup(next);
  const record: SavedSetup = { ...next, name: useBattleDraft.getState().name.trim() || 'Untitled battle', savedAt: new Date().toISOString() };
  persist([record, ...readSavedSetups().filter(item => item.id !== record.id)]);
  useBattle.getState().save();
}

export function restoreSetup(record: SavedSetup): void {
  useCombat.getState().protectEditorBoard();
  useEditor.getState().load(structuredClone(record.board));
  resetEditorForBattle();
  // Bound before the setup opens, so the step it opens on sees its name.
  useBattleDraft.getState().bind(record.id, record.name);
  useBattleDraft.getState().patch({ teamIds: [...record.teamIds] });
  useBattle.getState().resume(structuredClone(record));
  if (!useBattle.getState().active) throw Error(useBattle.getState().message);
  show(record);
}

export function importSetup(raw: string): void {
  const imported = parseBattleSetup(raw);
  const record: SavedSetup = { ...imported, name: imported.name ?? 'Imported battle', savedAt: new Date().toISOString() };
  persist([record, ...readSavedSetups().filter(item => item.id !== record.id)]);
  restoreSetup(record);
}

export function resumeSetup(setup: BattleSetup): void {
  const name = setupName(setup);
  useCombat.getState().protectEditorBoard();
  useEditor.getState().load(structuredClone(setup.board));
  resetEditorForBattle();
  useBattleDraft.getState().bind(setup.id, name);
  useBattle.getState().resume(structuredClone(setup));
  if (useBattle.getState().active) show(setup);
}

/** Build a deployment for the chosen teams. Replacing an open setup keeps its board and battle name. */
export function beginSetup(library: ContentDocument, teamIds: string[]): void {
  const current = useBattle.getState();
  const board = current.active && current.setup ? current.setup.board : useEditor.getState().board;
  const name = useBattleDraft.getState().name;
  const next = setupFromTeams(structuredClone(board), structuredClone(library), teamIds);
  resetEditorForBattle();
  useBattleDraft.getState().bind(next.id, name);
  current.begin(next.board, next.content, next.teamIds);
  const result = useBattle.getState();
  if (!result.active || !result.setup) throw Error(result.message);
  useBattleDraft.getState().bind(result.setup.id, name);
  useBattleDraft.getState().patch({ teamIds: [...teamIds] });
}

/** Set the open setup aside (it stays resumable) and give the board editor its own board back. */
export function closeSetup(): void {
  const battle = useBattle.getState();
  if (!battle.active || battle.interactionLocked) return;
  battle.stop();
  useCombat.getState().restoreEditorBackup();
  useCombat.getState().clearEditorBackup();
  useSpatial.getState().clear();
}
