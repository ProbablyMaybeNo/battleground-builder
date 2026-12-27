import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Cloud, Download, LogIn, LogOut, UserRound, X } from 'lucide-react';
import { accountConfigMessage, accountConfigured, googleAuthConfigured, supabase } from './supabase';
import { clearAccountEntitlement, refreshAccountEntitlement, useEntitlement } from './subscription';
import { openStripePortal, startStripeCheckout } from './billing';
import DataPanel from '../ui/DataPanel';
import { Tab, tabListKeys } from '../ui/components';

type Mode = 'sign-in' | 'sign-up' | 'reset' | 'update-password';

export default function AccountAccess({ required = false }: { required?: boolean }) {
  const entitlement = useEntitlement();
  const [open, setOpen] = useState(required);
  const [savePrompt, setSavePrompt] = useState(false);
  const [view, setView] = useState<'account' | 'data'>('account');
  const [mode, setMode] = useState<Mode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [deletionNeedsBilling, setDeletionNeedsBilling] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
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
      if (!session) clearAccountEntitlement();
      else window.setTimeout(() => { if (live) void refreshAccountEntitlement(); }, 0);
    });
    return () => { live = false; subscription.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    setTopbar(document.querySelector('.shell-utilities'));
    const requestedAccount=new URLSearchParams(window.location.search).get('account');
    if(requestedAccount==='sign-in'||requestedAccount==='sign-up'){
      setMode(requestedAccount);
      setOpen(true);
      const url=new URL(window.location.href);url.searchParams.delete('account');
      window.history.replaceState({},'',`${url.pathname}${url.search}${url.hash}`);
    }
    const openAccount = (event: Event) => {
      const detail=(event as CustomEvent<string>).detail;
      setView('account');
      setOpen(true);
      setSavePrompt(Boolean(detail)&&entitlement.state!=='active');
      if(detail)setMessage(detail);
      else setMessage(userEmail ? '' : 'Sign in or create an account to save this work.');
    };
    const interceptExport = (event: Event) => {
      const target=event.target;
      if(!(target instanceof Element)||!target.closest('a[download]')||!accountConfigured||entitlement.state==='active')return;
      event.preventDefault();event.stopPropagation();
      setView('account');
      setOpen(true);
      setSavePrompt(true);
      setMessage('Free sessions cannot create persistent downloads. Subscribe to keep this work in your account.');
    };
    document.addEventListener('click', interceptExport, true);
    const openData = () => { setMessage(''); setSavePrompt(false); setView('data'); setOpen(true); };
    window.addEventListener('bgb:open-account',openAccount);
    window.addEventListener('bgb:open-data',openData);
    return () => { document.removeEventListener('click',interceptExport,true);window.removeEventListener('bgb:open-account',openAccount);window.removeEventListener('bgb:open-data',openData); };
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

  async function changeEmail(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!supabase||!newEmail.trim())return;
    setBusy(true);setMessage('');
    try{const {error}=await supabase.auth.updateUser({email:newEmail.trim()},{emailRedirectTo:window.location.origin});if(error)throw error;setNewEmail('');setMessage('Email change requested. Check your inbox for any confirmation links.');}
    catch(error){setMessage(error instanceof Error?error.message:'Email could not be changed.');}
    finally{setBusy(false);}
  }

  async function changePassword(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!supabase||newPassword.length<12)return;
    setBusy(true);setMessage('');
    try{const {error}=await supabase.auth.updateUser({password:newPassword});if(error)throw error;setNewPassword('');setMessage('Password updated.');}
    catch(error){setMessage(error instanceof Error?error.message:'Password could not be changed.');}
    finally{setBusy(false);}
  }

  async function signOut() {
    if (!supabase) return;
    setBusy(true); const { error } = await supabase.auth.signOut(); setBusy(false);
    if (!error) setDeletionNeedsBilling(false);
    setMessage(error ? 'Sign out failed. Try again.' : 'Signed out. This session’s work is not saved to your account.');
  }

  async function deleteAccount() {
    if (!supabase) return;
    if (window.prompt('Permanently delete your account and all cloud saves? If you subscribe, cancel billing and wait until your subscription ends first. Type DELETE to confirm.') !== 'DELETE') return;
    setBusy(true); setMessage('Deleting your account…');
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session) throw new Error('Sign in again before deleting this account.');
      const response = await fetch('/api/account/delete', { method: 'POST', headers: { Authorization: `Bearer ${data.session.access_token}` } });
      if (!response.ok) {
        setDeletionNeedsBilling(response.status === 409);
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || 'The account could not be deleted. Contact support if this continues.');
      }
      setDeletionNeedsBilling(false);
      await supabase.auth.signOut(); setMessage('Account and its cloud saves were deleted.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'The account could not be deleted.'); }
    finally { setBusy(false); }
  }

  const label = userEmail ? userEmail.split('@')[0] : 'Account';
  const launcher = topbar && createPortal(<button className="account-button" onClick={() => { setMessage(''); setSavePrompt(false); setView('account'); setOpen(true); }} aria-label={userEmail ? `Account: ${userEmail}` : 'Sign in or create an account'}><UserRound size={15}/><span>{label}</span></button>, topbar);
  // Data & backups belongs to the workspace, so it is not offered on the sign-in wall.
  const data = !required && view === 'data';
  const dialogPortal = createPortal(<>
    <dialog ref={dialog} className="account-dialog" aria-labelledby="account-title" onCancel={event => { /* A dismissed file picker inside Data & backups bubbles its own cancel event. */ if (event.target !== event.currentTarget) return; event.preventDefault(); if (!required) setOpen(false); }} onClose={event => { if (event.target === event.currentTarget) setOpen(false); }} onPointerDown={event => event.stopPropagation()}>
      <header className="account-header"><div><span className="account-kicker">BATTLEGROUND BUILDER</span><h2 id="account-title">{data ? 'Data & backups' : userEmail ? 'Your account' : mode === 'sign-up' ? 'Create your account' : mode === 'reset' ? 'Reset password' : mode === 'update-password' ? 'Choose a new password' : 'Sign in'}</h2></div>{!required && <button className="icon-button" aria-label="Close account" onClick={() => setOpen(false)}><X size={20}/></button>}</header>
      {!required && <div className="account-tabs" role="tablist" aria-label="Account sections" onKeyDown={tabListKeys}>
        <Tab selected={!data} onClick={() => setView('account')}>Account</Tab>
        <Tab selected={data} onClick={() => setView('data')}>Data &amp; backups</Tab>
      </div>}
      {data ? <div className="account-content account-data" role="tabpanel" aria-label="Data and backups">{open && <DataPanel/>}</div> : <div className="account-content">
        {savePrompt && <section className="account-save-prompt" aria-labelledby="save-prompt-title">
          <h3 id="save-prompt-title"><Cloud size={17}/> Support Battleground Builder and keep your work</h3>
          <p>Subscribe to save your work online and support Battleground Builder’s development. Free work is temporary; it will not be available in a new session.</p>
          {!userEmail && <p className="account-muted">Create an account first, then subscribe when checkout is available.</p>}
          {!userEmail
            ? <button className="action account-subscribe-cta" disabled={!accountConfigured} onClick={()=>{setMode('sign-up');setMessage('Create an account to continue to subscription checkout.');}}>Create an account to subscribe · $5.99/month</button>
            : <button className="action account-subscribe-cta" disabled={busy} onClick={()=>void subscribe()}>Support the app and subscribe to save · $5.99/month</button>}
        </section>}
        {!accountConfigured && <p className="account-notice" role="note">{accountConfigMessage} You can explore this session; accounts and cloud saves will be enabled after setup.</p>}
        {userEmail && mode !== 'update-password' ? <>
          <div className="account-identity"><UserRound size={17}/><span>Signed in as <strong>{userEmail}</strong></span></div>
          <section className="account-cloud" aria-label="Subscription" aria-live="polite">
            <div className="account-section-heading"><h3><Cloud size={16}/> Subscription</h3><span className={`account-status account-status-${entitlement.state}`}>{entitlement.state==='active'?'Active':entitlement.state==='inactive'?'Free':entitlement.state==='error'?'Unavailable':'Checking'}</span></div>
            {entitlement.state==='active'
              ? <p>Your subscription is active. You can keep boards and other work online. {entitlement.currentPeriodEnd?`Current paid period ends ${new Date(entitlement.currentPeriodEnd).toLocaleDateString()}.`:''}</p>
              : entitlement.state==='inactive'
                ? <p>Free access lets you explore the app. Work is not kept between sessions unless you subscribe.</p>
                : entitlement.state==='error'
                  ? <p role="alert">{entitlement.message} Saving stays locked until your status can be verified.</p>
                  : <p>Checking subscription status…</p>}
            <div className="account-actions">
              {(entitlement.state==='active'||deletionNeedsBilling)&&<button className="text-button" disabled={busy} onClick={()=>void manageSubscription()}>Manage billing or cancel</button>}
              {entitlement.state==='inactive'&&!savePrompt&&!deletionNeedsBilling&&<button className="action" disabled={busy} onClick={()=>void subscribe()}>Subscribe · $5.99/month</button>}
              <button className="text-button" disabled={busy} onClick={()=>void refreshAccountEntitlement()}>Refresh status</button>
            </div>
          </section>
          <section className="account-cloud" aria-label="Account security">
            <h3>Sign-in details</h3>
            <form className="account-form" onSubmit={event=>void changeEmail(event)}><label>Change email address<input type="email" autoComplete="email" required value={newEmail} onChange={event=>setNewEmail(event.target.value)} placeholder={userEmail}/></label><button className="action" disabled={busy||!newEmail.trim()||newEmail.trim()===userEmail}>Send confirmation email</button></form>
            <form className="account-form" onSubmit={event=>void changePassword(event)}><label>Set or change password<input type="password" autoComplete="new-password" minLength={12} required value={newPassword} onChange={event=>setNewPassword(event.target.value)} placeholder="At least 12 characters"/></label><button className="action" disabled={busy||newPassword.length<12}>Update password</button></form>
            <p className="account-muted">Email changes may require confirmation. Google sign-in continues to work if it is linked to this account.</p>
          </section>
          <p className="account-muted">Your saved boards are in Board, saved structures in Structures, and full workspace backups in Data &amp; backups.</p>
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
      </div>}
    </dialog>
  </>, document.body);
  return <Fragment>{launcher}{dialogPortal}</Fragment>;
}
