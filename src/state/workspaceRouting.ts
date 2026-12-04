/** Workspace-level hashes (`#board #library #mechanics #battle`) with browser Back and Forward. */
import { isWorkspace, readPref, writePref, type Workspace } from './uiPrefs';

export function parseHash(hash: string): Workspace | null {
  const value = hash.replace(/^#/, '');
  return isWorkspace(value) ? value : null;
}

/** Sign-in redirects carry their tokens or errors in the hash; the auth client reads and clears those itself. */
export const isForeignHash = (hash: string) => hash.includes('=');

/** Unknown or empty hash → last workspace from uiPrefs → board. */
export const resolveWorkspace = (hash: string): Workspace => parseHash(hash) ?? readPref('last-workspace');

interface Store {
  getState: () => { workspace: Workspace; setWorkspace: (workspace: Workspace) => void };
  subscribe: (listener: () => void) => () => void;
}

export function installWorkspaceRouting(store: Store, target: Window = window): () => void {
  const url = (workspace: Workspace) => `${target.location.pathname}${target.location.search}#${workspace}`;
  const replace = (workspace: Workspace) => target.history.replaceState(target.history.state, '', url(workspace));
  let current = store.getState().workspace;
  if (!isForeignHash(target.location.hash) && parseHash(target.location.hash) !== current) replace(current);
  writePref('last-workspace', current);

  const unsubscribe = store.subscribe(() => {
    const next = store.getState().workspace;
    if (next === current) return;
    current = next;
    writePref('last-workspace', next);
    if (parseHash(target.location.hash) !== next) target.history.pushState(null, '', url(next));
  });
  const follow = () => {
    const { hash } = target.location;
    if (isForeignHash(hash)) return;
    const next = resolveWorkspace(hash);
    if (!parseHash(hash)) replace(next);
    if (next === store.getState().workspace) return;
    // Leaving would unmount an open authoring dialog and its draft, so stay: put this workspace back on top.
    if (target.document.querySelector('dialog.authoring-dialog:modal')) { target.history.pushState(null, '', url(current)); return; }
    // Fields commit their draft on blur, so blur before history navigation swaps the page out.
    const focused = target.document.activeElement;
    if (focused instanceof HTMLElement && focused.matches('input,textarea,select')) focused.blur();
    store.getState().setWorkspace(next);
  };
  target.addEventListener('hashchange', follow);
  target.addEventListener('popstate', follow);
  return () => { unsubscribe(); target.removeEventListener('hashchange', follow); target.removeEventListener('popstate', follow); };
}
