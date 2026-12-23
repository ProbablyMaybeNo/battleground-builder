import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useStore } from 'zustand';
import { supabase } from '../../account/supabase';
import { createRulesetsStore } from '../../state/simulateRulesets';

type Store = ReturnType<typeof createRulesetsStore>;
const Context = createContext<Store | null>(null);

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
  return <Context.Provider value={store}>{children}</Context.Provider>;
}

export const useRulesetsStore = () => useContext(Context);
export function useRulesets() {
  return useStore(useRulesetsStore()!);
}
