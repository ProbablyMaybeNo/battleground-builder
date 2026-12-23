import { recordSavedBoard } from '../state/simulateBoards';
import { useEditor } from '../state/editor';
import { saveAccountItem } from './cloudSaves';
import { accountConfigured } from './supabase';

/** The toolbar and Ctrl/⌘ S share one durable-save action on the hosted app. */
export async function saveBoardFromWorkspace(): Promise<void> {
  if (!accountConfigured) {
    useEditor.getState().save();
    return;
  }

  const board = useEditor.getState().board;
  try {
    const item = await saveAccountItem({ itemType: 'board', name: board.name, payload: board as unknown as Record<string, unknown> });
    recordSavedBoard(board, item);
    window.dispatchEvent(new Event('bgb:account-save-updated'));
    useEditor.setState({ notice: 'Board saved to your account.' });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'The board could not be saved online.';
    window.dispatchEvent(new CustomEvent('bgb:open-account', { detail }));
  }
}
