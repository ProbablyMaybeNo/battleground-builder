import { useEditor, type Workspace } from '../../state/editor';
import { holdForLeave } from '../../state/leaveGuard';

/** Switch workspace from the shell. Fields commit their draft on blur, so blur before the page is swapped out. */
export function goToWorkspace(workspace: Workspace, focusTab = false) {
  const current = useEditor.getState().workspace;
  const proceed = () => {
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && focused.matches('input,textarea,select')) focused.blur();
    useEditor.getState().setWorkspace(workspace);
    if (focusTab && useEditor.getState().workspace === workspace) {
      document.querySelector<HTMLElement>(`[data-workspace-tab="${workspace}"]`)?.focus({preventScroll:true});
    }
  };
  // Leave the originating field focused until the modal can record where to return.
  if (current !== workspace && (current === 'library' || current === 'mechanics') && holdForLeave(proceed)) return;
  proceed();
}

export const openDataAndBackups = () => window.dispatchEvent(new CustomEvent('bgb:open-data'));

export const workspaceNames: Record<Workspace, string> = { board: 'Board', library: 'Library', mechanics: 'Mechanics', battle: 'Battle' };
export const workspaceHotkey: Record<Workspace, number> = { board: 1, library: 2, mechanics: 3, battle: 4 };
