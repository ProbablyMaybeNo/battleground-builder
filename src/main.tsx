import './ui/tokens.css';
import './ui/tokens-scene.css';
import './ui/components.css';
import './account/sessionBootstrap';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './ui/App';
import { RulesetsProvider } from './ui/simulate/RulesetsProvider';
import AccountAccess from './account/AccountAccess';
import { accountConfigured, supabase } from './account/supabase';
import { requiresWorkspaceAccount } from './account/accessPolicy';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './ui/styles.css';
import './ui/simulate/simulate.css';
import './account/account.css';
import { useRulesPacks } from './state/rulesPacks';

void useRulesPacks.getState().refresh().catch(() => {});

function WorkspaceEntry() {
  const required = requiresWorkspaceAccount(window.location.hostname, import.meta.env.PROD);
  const [authState, setAuthState] = React.useState<'checking' | 'signed-out' | 'signed-in'>(required ? 'checking' : 'signed-in');

  React.useEffect(() => {
    if (!required) return;
    if (!accountConfigured || !supabase) { setAuthState('signed-out'); return; }
    let live = true;
    let authEventReceived = false;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      authEventReceived = true;
      if (live) setAuthState(session ? 'signed-in' : 'signed-out');
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (live && !authEventReceived) setAuthState(!error && data.session ? 'signed-in' : 'signed-out');
    }).catch(() => { if (live && !authEventReceived) setAuthState('signed-out'); });
    return () => { live = false; subscription.unsubscribe(); };
  }, [required]);

  if (required && authState === 'checking') return <main className="account-checking" role="status">Checking your account…</main>;
  const signedIn = authState === 'signed-in';
  return <>{(!required || signedIn) && <RulesetsProvider><App /></RulesetsProvider>}<AccountAccess required={required && !signedIn} /></>;
}

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><WorkspaceEntry /></React.StrictMode>);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').catch(() => undefined), { once: true });
}

