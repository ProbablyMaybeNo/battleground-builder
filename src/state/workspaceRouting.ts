/**
 * Hashes (`#board #library #mechanics #battle`, plus `#library/<category>/<id>` and `#mechanics/<id>`) with browser Back and Forward.
 */
import { isWorkspace, readPref, writePref, type Workspace } from './uiPrefs';
import { libraryPath, parseLibraryHash, useLibraryNav, type LibraryLocation } from './libraryNav';
import { mechanicsPath, parseMechanicsHash, useMechanicsNav, type MechanicsNav } from './mechanicsNav';
import { holdForLeave } from './leaveGuard';

export function parseHash(hash: string): Workspace | null {
  const value = hash.replace(/^#/, '');
  if (value.startsWith('library/')) return 'library';
  if (value.startsWith('mechanics/')) return 'mechanics';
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
interface Library {
  getState: () => LibraryLocation & { replace: boolean; show: (category: LibraryLocation['category'], entryId?: string | null, replace?: boolean) => void };
  subscribe: (listener: () => void) => () => void;
}

interface Mechanics { getState: () => MechanicsNav; subscribe: (listener: () => void) => () => void }

export function installWorkspaceRouting(store: Store, target: Window = window, library: Library = useLibraryNav, mechanics: Mechanics = useMechanicsNav): () => void {
  const hashFor = (workspace: Workspace) => `#${workspace === 'library' ? libraryPath(library.getState()) : workspace === 'mechanics' ? mechanicsPath(mechanics.getState()) : workspace}`;
  const url = (hash: string) => `${target.location.pathname}${target.location.search}${hash}`;
  // Each entry carries its position, so a held Back or Forward can be undone and later replayed.
  const positionOf = (): number | undefined => (target.history.state as { bgbIndex?: number } | null)?.bgbIndex;
  let position = positionOf() ?? 0;
  let current = hashFor(store.getState().workspace);
  const stateWith = (index: number) => ({ ...(target.history.state as object | null), bgbIndex: index });
  const replace = (hash: string) => target.history.replaceState(stateWith(position), '', url(hash));
  const push = (hash: string) => { position += 1; target.history.pushState({ bgbIndex: position }, '', url(hash)); };
  if (!isForeignHash(target.location.hash)) replace(current);
  writePref('last-workspace', store.getState().workspace);

  let following = false;
  const sync = () => {
    if (following) return;
    writePref('last-workspace', store.getState().workspace);
    const next = hashFor(store.getState().workspace);
    if (next === current) return;
    current = next;
    if (target.location.hash === next) return;
    const correction = next.startsWith('#library') ? library.getState().replace : next.startsWith('#mechanics') && mechanics.getState().replace;
    if (correction) replace(next); else push(next);
  };
  const unsubscribers = [store.subscribe(sync), library.subscribe(sync), mechanics.subscribe(sync)];

  /** True while a history step that undoes a held navigation is on its way. */
  let holding = false;
  const follow = () => {
    const { hash } = target.location;
    if (isForeignHash(hash)) return;
    if (holding) {
      if (hash !== current) return;
      holding = false;
      position = positionOf() ?? position;
      return;
    }
    const workspace = resolveWorkspace(hash);
    const location = parseLibraryHash(hash);
    const mechanicId = parseMechanicsHash(hash);
    const wanted = workspace === 'library' ? `#${libraryPath(location)}` : workspace === 'mechanics' ? `#${mechanicsPath({ mechanicId })}` : `#${workspace}`;
    const arrived = positionOf();
    if (wanted === current) {
      position = arrived ?? position;
      if (hash !== wanted) replace(wanted);
      return;
    }
    // Leaving would unmount an open authoring dialog and its draft, so stay: put this page back on top.
    if (target.document.querySelector('dialog.authoring-dialog:modal')) { position = arrived ?? position + 1; push(current); return; }
    // An entry made by typing a hash has no position yet; it sits just after the current one.
    const delta = (arrived ?? position + 1) - position;
    if (delta !== 0 && holdForLeave(() => target.history.go(delta))) { holding = true; target.history.go(-delta); return; }
    // Fields commit their draft on blur, so blur before history navigation swaps the page out.
    const focused = target.document.activeElement;
    if (focused instanceof HTMLElement && focused.matches('input,textarea,select')) focused.blur();
    following = true;
    try {
      position = arrived ?? position + 1;
      if (workspace === 'library') library.getState().show(location.category, location.entryId, true);
      if (workspace === 'mechanics') mechanics.getState().show(mechanicId, true);
      store.getState().setWorkspace(workspace);
    } finally { following = false; }
    current = hashFor(workspace);
    writePref('last-workspace', workspace);
    if (target.location.hash !== current || arrived === undefined) replace(current);
  };
  target.addEventListener('hashchange', follow);
  target.addEventListener('popstate', follow);
  return () => { unsubscribers.forEach(stop => stop()); target.removeEventListener('hashchange', follow); target.removeEventListener('popstate', follow); };
}
