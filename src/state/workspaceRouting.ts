import { readPref, writePref, type Workspace } from './uiPrefs';

export type SimulateView = 'setup' | 'report';
export const parseSimulateView = (hash: string): SimulateView =>
  hash.replace(/^#/, '') === 'simulate/report' ? 'report' : 'setup';

// Leave authentication callbacks intact until Supabase has consumed them.
export const isForeignHash = (hash: string) => /^#?(access_token|refresh_token|error|error_description|error_code|code|type)=/.test(hash);

export function parseHash(hash: string): Workspace | null {
  const path = hash.replace(/^#/, '');
  if (!path || isForeignHash(hash)) return null;
  return path === 'board' ? 'board' : 'simulate';
}

export const resolveWorkspace = (hash: string): Workspace => parseHash(hash) ?? readPref('last-workspace');

interface Store {
  getState: () => { workspace: Workspace; setWorkspace: (workspace: Workspace) => void };
  subscribe: (listener: () => void) => () => void;
}

export function focusWorkspaceTab(workspace: Workspace, root: Document = document) {
  root.querySelector<HTMLElement>(`[data-workspace-tab="${workspace}"]`)?.focus({ preventScroll: true });
}

export function installWorkspaceRouting(store: Store, target: Window = window): () => void {
  const url = (hash: string) => target.location.pathname + target.location.search + hash;
  let current = store.getState().workspace;
  const follow = () => {
    const { hash } = target.location;
    if (isForeignHash(hash)) return;
    const workspace = resolveWorkspace(hash);
    const canonical = parseSimulateView(hash) === 'report' ? '#simulate/report' : '#' + workspace;
    if (hash !== canonical) target.history.replaceState(target.history.state, '', url(canonical));
    if (current !== workspace) {
      const focused = target.document.activeElement;
      if (focused instanceof HTMLElement && focused.matches('input,textarea,select')) focused.blur();
      current = workspace;
      store.getState().setWorkspace(workspace);
      focusWorkspaceTab(workspace, target.document);
    }
    writePref('last-workspace', current);
  };
  follow();
  const unsubscribe = store.subscribe(() => {
    const { workspace } = store.getState();
    if (workspace === current) return;
    current = workspace;
    writePref('last-workspace', current);
    target.history.pushState(null, '', url('#' + workspace));
  });
  target.addEventListener('hashchange', follow);
  target.addEventListener('popstate', follow);
  return () => {
    unsubscribe();
    target.removeEventListener('hashchange', follow);
    target.removeEventListener('popstate', follow);
  };
}
