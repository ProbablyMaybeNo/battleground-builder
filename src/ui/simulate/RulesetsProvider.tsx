import { createContext, useContext, useEffect, useState, useRef, type RefObject, type ReactNode } from 'react';
import { useStore } from 'zustand';
import { supabase } from '../../account/supabase';
import { createRulesetsStore } from '../../state/simulateRulesets';

type Store = ReturnType<typeof createRulesetsStore>;
const Context = createContext<Store | null>(null);

type Destination = 'mechanics' | 'units' | 'new' | 'win_conditions' | 'edit_mechanic';
const DrawerContext = createContext<{
  dialog: RefObject<HTMLDialogElement | null>;
  request?: { destination: Destination; rulesetId: string; key: number; mechanicId?: string };
  open: (destination: Destination, rulesetId: string, mechanicId?: string) => void;
  boardSlot: HTMLDivElement | null;
  setBoardSlot: (node: HTMLDivElement | null) => void;
  running: boolean;
  setRunning: (running: boolean) => void;
} | null>(null);
export const useRulesetsDrawer = () => useContext(DrawerContext)!;

export function RulesetsProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<Store | null>(null);
  useEffect(() => {
    if (!supabase) {
      setStore(createRulesetsStore());
      return;
    }
    // Wait for INITIAL_SESSION before displaying any local data, including guest drafts.
    let owner: string | null = null;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const id = session?.user.id ?? '';
      if (owner !== id) setStore(createRulesetsStore(id));
      owner = id;
    });
    return () => data.subscription.unsubscribe();
  }, []);
  const dialog = useRef<HTMLDialogElement>(null);
  const [boardSlot, setBoardSlot] = useState<HTMLDivElement | null>(null);
  const [running, setRunning] = useState(false);
  const [request, setRequest] = useState<NonNullable<React.ContextType<typeof DrawerContext>>['request']>();
  function open(destination: Destination, rulesetId: string, mechanicId?: string) {
    store?.getState().switchRuleset(rulesetId);
    setRequest(last => ({ destination, rulesetId, mechanicId, key: (last?.key ?? 0) + 1 }));
    dialog.current?.showModal();
  }
  return <Context.Provider value={store}>
    <DrawerContext.Provider value={{ boardSlot, setBoardSlot, dialog, request, open, running, setRunning }}>{children}</DrawerContext.Provider>
  </Context.Provider>;
}

export const useRulesetsStore = () => useContext(Context);
export function useRulesets() {
  return useStore(useRulesetsStore()!);
}
