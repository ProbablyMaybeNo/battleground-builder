import { useEditor, type Workspace } from '../../state/editor';
import { focusWorkspaceTab } from '../../state/workspaceRouting';

/** Fields commit their draft on blur, before the page is swapped out. */
export function goToWorkspace(workspace: Workspace, focusTab = false) {
  const focused = document.activeElement;
  if (focused instanceof HTMLElement && focused.matches('input,textarea,select')) focused.blur();
  useEditor.getState().setWorkspace(workspace);
  if (focusTab) focusWorkspaceTab(workspace);
}

export const openDataAndBackups = () => window.dispatchEvent(new CustomEvent('bgb:open-data'));

export const workspaceNames: Record<Workspace, string> = { board: 'Board', simulate: 'Simulate' };
export const workspaceHotkey: Record<Workspace, number> = { board: 1, simulate: 2 };
