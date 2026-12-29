import { createContext, useContext, useLayoutEffect, type ReactNode } from 'react';

export const EditorContext = createContext<{
  dirty: boolean;
  setDirty: (dirty: boolean) => void;
  guard: (action: () => void) => void;
} | null>(null);

export function useEditorGuard<T>(draft: T | undefined, original: T | undefined, pending = false) {
  const { guard, setDirty } = useContext(EditorContext)!;
  const dirty = pending || (!!draft && JSON.stringify(draft) !== JSON.stringify(original));
  useLayoutEffect(() => {
    setDirty(dirty);
    return () => setDirty(false);
  }, [dirty, setDirty]);
  return guard;
}

export function EditorActions({ cancel, children }: { cancel: () => void; children: ReactNode }) {
  const { dirty, guard } = useContext(EditorContext)!;
  return <footer className="sim-row sim-editor-actions">
    {dirty && <span role="status">Unsaved changes</span>}
    <button type="button" onClick={() => guard(cancel)}>Cancel</button>
    {children}
  </footer>;
}

export function Back({ cancel }: { cancel: () => void }) {
  const { guard } = useContext(EditorContext)!;
  return <button className="sim-back" type="button" onClick={() => guard(cancel)}>← Back</button>;
}
