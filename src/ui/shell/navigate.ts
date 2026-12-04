import { useEditor, type Workspace } from '../../state/editor';

/** Switch workspace from the shell. Fields commit their draft on blur, so blur before the page is swapped out. */
export function goToWorkspace(workspace: Workspace) {
  const focused = document.activeElement;
  if (focused instanceof HTMLElement && focused.matches('input,textarea,select')) focused.blur();
  useEditor.getState().setWorkspace(workspace);
}

export const openDataAndBackups = () => window.dispatchEvent(new CustomEvent('bgb:open-data'));

export const workspaceNames: Record<Workspace, string> = { board: 'Board', library: 'Library', mechanics: 'Mechanics', battle: 'Battle' };
export const workspaceHotkey: Record<Workspace, number> = { board: 1, library: 2, mechanics: 3, battle: 4 };
