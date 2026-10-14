import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Cloud, Download, LogIn, LogOut, Save, Trash2, UserRound, X } from 'lucide-react';
import { accountConfigMessage, accountConfigured, googleAuthConfigured, supabase } from './supabase';
import { deleteAccountItem, deleteWorkspaceSave, listSavedItems, listWorkspaceSaves, loadAccountItem, restoreEntireWorkspace, saveAccountItem, saveEntireWorkspace, type SavedItem, type WorkspaceSave } from './cloudSaves';
import { clearAccountEntitlement, refreshAccountEntitlement, useEntitlement } from './subscription';
import { openStripePortal, startStripeCheckout } from './billing';
import { parseBoard } from '../domain/persistence';
import { useEditor } from '../state/editor';

type Mode = 'sign-in' | 'sign-up' | 'reset' | 'update-password';

export default function AccountAccess({ required = false }: { required?: boolean }) {
  const board = useEditor(state => state.board);
  const entitlement = useEntitlement();
  const [open, setOpen] = useState(required);
  const [savePrompt, setSavePrompt] = useState(false);
  const [mode, setMode] = useState<Mode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [savesChecked, setSavesChecked] = useState(false);
  const [items, setItems] = useState<SavedItem[]>([]);
  const [workspaces, setWorkspaces] = useState<WorkspaceSave[]>([]);
  const [saveName, setSaveName] = useState(board.name);
  const dialog = useRef<HTMLDialogElement>(null);
  const [topbar, setTopbar] = useState<HTMLElement | null>(null);
  const [installPrompt, setInstallPrompt] = useState<(Event & {prompt:()=>Promise<void>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>}) | null>(null);

  useEffect(() => {
    if (required && !userEmail) setOpen(true);
    else if (userEmail) setOpen(false);
  }, [required, userEmail]);

  useEffect(() => {
    if (!supabase) { clearAccountEntitlement(); return; }
    let live = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!live) return;
      const session = data.session;
      setUserEmail(session?.user.email ?? null);
      if (session) void refreshAccountEntitlement(); else clearAccountEntitlement();
    });
    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (!live) return;
      setUserEmail(session?.user.email ?? null);
      if (event === 'PASSWORD_RECOVERY') setMode('update-password');
      if (!session) { setItems([]); setWorkspaces([]); setSavesChecked(false); clearAccountEntitlement(); }
      else window.setTimeout(() => { if (live) void refreshAccountEntitlement(); }, 0);
    });
    return () => { live = false; subscription.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    setTopbar(document.querySelector('.topbar'));
    const requestedAccount=new URLSearchParams(window.location.search).get('account');
    if(requestedAccount==='sign-in'||requestedAccount==='sign-up'){
      setMode(requestedAccount);
      setOpen(true);
      const url=new URL(window.location.href);url.searchParams.delete('account');
      window.history.replaceState({},'',`${url.pathname}${url.search}${url.hash}`);
    }
    const openAccount = (event: Event) => {
      const detail=(event as CustomEvent<string>).detail;
      setOpen(true);
      setSavePrompt(Boolean(detail));
      if(detail)setMessage(detail);
      else setMessage(userEmail ? '' : 'Sign in or create an account to save this work.');
    };
    const interceptExport = (event: Event) => {
      const target=event.target;
      if(!(target instanceof Element)||!target.closest('a[download]')||!accountConfigured||entitlement.state==='active')return;
      event.preventDefault();event.stopPropagation();
      setOpen(true);
      setSavePrompt(true);
      setMessage('Free sessions cannot create persistent downloads. Subscribe to keep this work in your account.');
    };
    document.addEventListener('click', interceptExport, true);
    window.addEventListener('bgb:open-account',openAccount);
    return () => { document.removeEventListener('click',interceptExport,true);window.removeEventListener('bgb:open-account',openAccount); };
  }, [userEmail,entitlement.state]);

  useEffect(() => {
    const onInstall = (event: Event) => { event.preventDefault(); setInstallPrompt(event as Event & {prompt:()=>Promise<void>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>}); };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => { window.removeEventListener('beforeinstallprompt', onInstall); window.removeEventListener('appinstalled', onInstalled); };
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  async function refreshSaves() {
    if (entitlement.state !== 'active') return;
    setSavesChecked(false);
    try {
      const [nextItems, nextWorkspaces] = await Promise.all([listSavedItems(), listWorkspaceSaves()]);
      setItems(nextItems); setWorkspaces(nextWorkspaces);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Your cloud saves could not be loaded.'); }
    finally { setSavesChecked(true); }
  }

  useEffect(() => {
    if (!open || !userEmail || entitlement.state !== 'active') return;
    void refreshSaves();
    // The effect is intentionally keyed to the account and entitlement state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, userEmail, entitlement.state]);

  async function installApp() { if (!installPrompt) return; await installPrompt.prompt(); await installPrompt.userChoice; setInstallPrompt(null); }

  async function subscribe() {
    setBusy(true); setMessage('Opening secure Stripe checkout…');
    try { await startStripeCheckout(); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Secure checkout could not be opened.'); }
    finally { setBusy(false); }
  }

  async function manageSubscription() {
    setBusy(true); setMessage('Opening subscription management…');
    try { await openStripePortal(); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Subscription management could not be opened.'); }
    finally { setBusy(false); }
  }

  useEffect(() => {
    const url = new URL(window.location.href);
    const result = url.searchParams.get('billing');
    if (result !== 'success' && result !== 'cancelled') return;
    setOpen(true);
    if (result === 'cancelled') {
      url.searchParams.delete('billing');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
      setMessage('Checkout was canceled; no subscription was started. Your current session remains available in this tab.'); return;
    }
    if (!userEmail) return;
    url.searchParams.delete('billing');
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    let live = true;
    setMessage('Checkout completed. Confirming your subscription…');
    if (userEmail) void (async () => {
      for (let attempt = 0; attempt < 6 && live; attempt += 1) {
        const current = await refreshAccountEntitlement();
        if (!live) return;
        if (current?.status === 'active') { setMessage('Subscription active. You can now save your work to your account.'); return; }
        await new Promise(resolve => window.setTimeout(resolve, 1500));
      }
      if (live) setMessage('Payment return received, but the subscription is not confirmed yet. Please refresh in a moment; saving stays locked until Stripe confirms it.');
    })();
    return () => { live = false; };
  }, [userEmail]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) { setMessage(accountConfigMessage); return; }
    setBusy(true); setMessage('');
    try {
      if (mode === 'sign-up') {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        if (!data.session) setMessage('Check your email to confirm the account, then return here to sign in.');
        else { setMessage('Account created. Explore for free; an active subscription will unlock saving.'); void refreshAccountEntitlement(); }
      } else if (mode === 'sign-in') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        setPassword(''); setMessage('Signed in. Checking your save access…');
      } else if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
        if (error) throw error;
        setMessage('If an account exists for that address, password reset instructions have been sent.');
      } else {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setPassword(''); setMode('sign-in'); setMessage('Password updated.');
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : 'That request could not be completed. Please try again.'); }
    finally { setBusy(false); }
  }

  async function signInWithGoogle() {
    if (!supabase) { setMessage(accountConfigMessage); return; }
    setBusy(true); setMessage('Redirecting to Google…');
    try {
      const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
      if (error) throw error;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Google sign-in could not be started. Please try again.');
      setBusy(false);
    }
  }

  async function saveCurrentBoard() {
    setBusy(true); setMessage('Saving this board to your account…');
    try {
      const saved = await saveAccountItem({ itemType: 'board', name: saveName || board.name, payload: board as unknown as Record<string, unknown> });
      setItems(current => [saved, ...current]); setMessage('Board saved to your account.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'The board could not be saved.'); }
    finally { setBusy(false); }
  }

  async function saveEverything() {
    setBusy(true); setMessage('Creating a complete workspace save…');
    try {
      const saved = await saveEntireWorkspace(saveName || `Workspace · ${new Date().toLocaleDateString()}`);
      setWorkspaces(current => [saved, ...current]); setMessage('Everything in this session was saved to your account.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'The workspace could not be saved.'); }
    finally { setBusy(false); }
  }

  async function loadItem(item:SavedItem) {
    if(item.itemType==='other'&&!Array.isArray(item.payload)&&item.payload.kind==='mechanic_modifier'){
      useEditor.getState().setPanel('mechanics');setOpen(false);
      useEditor.getState().notify('Open a mechanic, then choose this item under My saved modifiers.');
      return;
    }
    if (!window.confirm(item.itemType==='board'?`Replace the current session board with “${item.name}”?`:`Load “${item.name}” into the matching area of this session?`)) return;
    try { const full=await loadAccountItem(item.id);if(full.itemType==='board')useEditor.getState().load(parseBoard(JSON.stringify(full.payload)));else window.dispatchEvent(new CustomEvent('bgb:restore-account-item',{detail:full}));setMessage(`Loaded “${item.name}” into this session.`); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'This saved board could not be loaded.'); }
  }

  async function loadWorkspace(save:WorkspaceSave) {
    if (!window.confirm(`Replace this session with the complete workspace “${save.name}”?`)) return;
    setBusy(true); setMessage('Restoring the saved workspace…');
    try { await restoreEntireWorkspace(save.id); window.location.reload(); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'The workspace could not be restored.'); }
    finally { setBusy(false); }
  }

  async function removeItem(item:SavedItem) {
    if (!window.confirm(`Delete “${item.name}” from your account?`)) return;
    setBusy(true);
    try { await deleteAccountItem(item.id); setItems(current => current.filter(value => value.id !== item.id)); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'The item could not be deleted.'); }
    finally { setBusy(false); }
  }

  async function removeWorkspace(save:WorkspaceSave) {
    if (!window.confirm(`Delete the complete workspace save “${save.name}”?`)) return;
    setBusy(true);
    try { await deleteWorkspaceSave(save.id); setWorkspaces(current => current.filter(value => value.id !== save.id)); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'The workspace save could not be deleted.'); }
    finally { setBusy(false); }
  }

  async function signOut() {
    if (!supabase) return;
    setBusy(true); const { error } = await supabase.auth.signOut(); setBusy(false);
    setMessage(error ? 'Sign out failed. Try again.' : 'Signed out. This session’s work remains until you close this browser tab.');
  }

  async function deleteAccount() {
    if (!supabase) return;
    if (window.prompt('Permanently delete your account and all cloud saves? Type DELETE to confirm.') !== 'DELETE') return;
    setBusy(true); setMessage('Deleting your account…');
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session) throw new Error('Sign in again before deleting this account.');
      const response = await fetch('/api/account/delete', { method: 'POST', headers: { Authorization: `Bearer ${data.session.access_token}` } });
      if (!response.ok) { const body = await response.json().catch(() => ({})); throw new Error(body.error || 'The account could not be deleted. Contact support if this continues.'); }
      await supabase.auth.signOut(); setMessage('Account and its cloud saves were deleted.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'The account could not be deleted.'); }
    finally { setBusy(false); }
  }

  const label = userEmail ? userEmail.split('@')[0] : 'Account';
  const launcher = topbar && createPortal(<button className="account-button" onClick={() => { setMessage(''); setOpen(true); }} aria-label={userEmail ? `Account: ${userEmail}` : 'Sign in or create an account'}><UserRound size={15}/><span>{label}</span></button>, topbar);
  const dialogPortal = createPortal(<>
    <dialog ref={dialog} className="account-dialog" aria-labelledby="account-title" onCancel={event => { event.preventDefault(); if (!required) setOpen(false); }} onClose={() => setOpen(false)} onPointerDown={event => event.stopPropagation()}>
      <header className="account-header"><div><span className="account-kicker">BATTLEGROUND BUILDER</span><h2 id="account-title">{userEmail ? 'Your account' : mode === 'sign-up' ? 'Create your account' : mode === 'reset' ? 'Reset password' : mode === 'update-password' ? 'Choose a new password' : 'Sign in'}</h2></div>{!required && <button className="icon-button" aria-label="Close account" onClick={() => setOpen(false)}><X size={20}/></button>}</header>
      <div className="account-content">
        {savePrompt && <section className="account-save-prompt" aria-labelledby="save-prompt-title">
          <h3 id="save-prompt-title"><Cloud size={17}/> Support Battleground Builder and keep your work</h3>
          <p>A subscription supports Battleground Builder’s continued development and unlocks online saves. <strong>An active subscription is required to save your board and return to it in the future.</strong> Without one, this session’s progress is temporary and will be lost when you close this browser tab.</p>
          {!userEmail && <p className="account-muted">Create an account first, then subscribe when checkout is available.</p>}
          {!userEmail
            ? <button className="action account-subscribe-cta" disabled={!accountConfigured} onClick={()=>{setMode('sign-up');setMessage('Create an account to continue to subscription checkout.');}}>Create an account to subscribe · $5.99/month</button>
            : <button className="action account-subscribe-cta" disabled={busy} onClick={()=>void subscribe()}>Support the app and subscribe to save · $5.99/month</button>}
        </section>}
        {!accountConfigured && <p className="account-notice" role="note">{accountConfigMessage} You can explore this session; accounts and cloud saves will be enabled after setup.</p>}
        {userEmail && mode !== 'update-password' ? <>
          <div className="account-identity"><UserRound size={17}/><span>Signed in as <strong>{userEmail}</strong></span></div>
          <section className="account-cloud" aria-live="polite">
            <h3><Cloud size={16}/> Save access</h3>
            {entitlement.state === 'unknown' || entitlement.state === 'loading'
              ? <p>Checking subscription…</p>
              : entitlement.state === 'error'
                ? <p role="alert">{entitlement.message} Cloud saving stays locked until status can be verified.</p>
                : entitlement.state !== 'active'
                  ? <><p>Your account is on the free explore level. All app features remain available; this session’s work disappears when you close the tab. Subscribe for $5.99/month to keep boards, units, mechanics, battles, and simulation results.</p>{!savePrompt&&<button className="action" disabled={busy} onClick={()=>void subscribe()}><Cloud size={15}/>Subscribe · $5.99/month</button>}</>
                  : <>
                    <label className="save-name">Save name<input value={saveName} maxLength={160} onChange={event => setSaveName(event.target.value)} /></label>
                    <div className="account-actions"><button className="action" disabled={busy} onClick={() => void saveCurrentBoard()}><Save size={15}/>Save this board</button><button className="action account-save-all" disabled={busy} onClick={() => void saveEverything()}><Cloud size={15}/>SAVE EVERYTHING</button></div>
                    <p className="account-muted">“Save Everything” captures the board, custom library, mechanics, battle records, and simulation data currently in this session.</p>
                    <h4>Individual saves</h4>
                     {!savesChecked ? <p>Loading saves…</p> : items.length ? <ul className="account-save-list">{items.map(item=>{const modifier=item.itemType==='other'&&!Array.isArray(item.payload)&&item.payload.kind==='mechanic_modifier';return <li key={item.id}><span><b>{item.name}</b><small>{modifier?'modifier':item.itemType.replaceAll('_',' ')} · {new Date(item.updatedAt).toLocaleDateString()}</small></span><div><button className="action" disabled={busy} onClick={()=>void loadItem(item)}>{modifier?'Use in Mechanics':'Load'}</button><button className="icon-button" aria-label={`Delete ${item.name}`} disabled={busy} onClick={()=>void removeItem(item)}><Trash2 size={14}/></button></div></li>;})}</ul> : <p>No individual saves yet.</p>}
                    <h4>Complete workspace saves</h4>
                    {!savesChecked ? <p>Loading saves…</p> : workspaces.length ? <ul className="account-save-list">{workspaces.map(save=><li key={save.id}><span><b>{save.name}</b><small>{new Date(save.createdAt).toLocaleString()} · {save.summary.records} records</small></span><div><button className="action" disabled={busy} onClick={()=>void loadWorkspace(save)}>Restore</button><button className="icon-button" aria-label={`Delete workspace ${save.name}`} disabled={busy} onClick={()=>void removeWorkspace(save)}><Trash2 size={14}/></button></div></li>)}</ul> : <p>No complete workspace saves yet.</p>}
                    <button className="text-button" onClick={()=>void refreshSaves()} disabled={busy}>Refresh cloud saves</button>
                    <button className="text-button" onClick={()=>void manageSubscription()} disabled={busy}>Manage or cancel subscription</button>
                  </>}
          </section>
          <button className="text-button account-signout" onClick={() => void signOut()} disabled={busy}><LogOut size={15}/>Sign out</button>
          <button className="text-button account-delete" onClick={() => void deleteAccount()} disabled={busy}>Delete account and all cloud saves</button>
        </> : <>
          <p className="account-intro">Sign in or create a free account to enter the workspace. Explore every feature at no cost; a subscription is only needed to keep your work saved online between visits.</p>
          <form className="account-form" onSubmit={event => void submit(event)}>
            {mode !== 'update-password' && <label>Email<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} /></label>}
            {mode !== 'reset' && <label>{mode === 'update-password' ? 'New password' : 'Password'}<input type="password" autoComplete={mode === 'sign-up' || mode === 'update-password' ? 'new-password' : 'current-password'} minLength={12} required value={password} onChange={event => setPassword(event.target.value)} /><span className="account-muted">Use at least 12 characters.</span></label>}
            <button className="action account-submit" disabled={busy || !accountConfigured}>{busy ? 'Please wait…' : mode === 'sign-up' ? 'Create account' : mode === 'reset' ? 'Send reset email' : mode === 'update-password' ? 'Update password' : <><LogIn size={15}/>Sign in</>}</button>
          </form>
          {(mode === 'sign-in' || mode === 'sign-up') && (googleAuthConfigured
            ? <button type="button" className="action account-google" disabled={busy || !accountConfigured} onClick={() => void signInWithGoogle()}>Continue with Google</button>
            : <p className="account-muted">Google sign-in is not set up yet. Use email and password for now.</p>)}
          {mode === 'sign-in' && <div className="account-links"><button className="text-button" onClick={() => { setMode('sign-up'); setMessage(''); }}>Create an account</button><button className="text-button" onClick={() => { setMode('reset'); setMessage(''); }}>Forgot password?</button></div>}
          {mode === 'sign-up' && <button className="text-button" onClick={() => { setMode('sign-in'); setMessage(''); }}>Already have an account? Sign in</button>}
          {(mode === 'reset' || mode === 'update-password') && <button className="text-button" onClick={() => { setMode('sign-in'); setMessage(''); }}>Back to sign in</button>}
        </>}
        {installPrompt && <button className="action account-install" onClick={() => void installApp()}><Download size={15}/>Install Battleground Builder</button>}
        {!installPrompt && <p className="account-install-hint">Installing the app does not make session work persistent. Only an active subscription saves your work online.</p>}
        {message && <p className="account-message" role="status">{message}</p>}
      </div>
    </dialog>
  </>, document.body);
  return <Fragment>{launcher}{dialogPortal}</Fragment>;
}
