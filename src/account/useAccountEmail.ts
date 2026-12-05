import { useEffect, useState } from 'react';
import { supabase } from './supabase';

/** The signed-in account's email, or null for a guest (always null when accounts are not configured). */
export function useAccountEmail(): string | null {
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => {
    if (!supabase) return;
    let live = true;
    void supabase.auth.getSession().then(({ data }) => { if (live) setEmail(data.session?.user.email ?? null); });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => { if (live) setEmail(session?.user.email ?? null); });
    return () => { live = false; data.subscription.unsubscribe(); };
  }, []);
  return email;
}
