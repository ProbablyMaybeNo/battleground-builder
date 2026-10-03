import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Cloud, Download, LogIn, LogOut, UserRound, X } from 'lucide-react';
import type { Board } from '../domain/model';
import { accountConfigMessage, accountConfigured, supabase } from './supabase';
import { readCloudBoard, writeCloudBoard, type CloudBoard } from './cloudBoard';
import { useEditor } from '../state/editor';

type Mode = 'sign-in' | 'sign-up' | 'reset' | 'update-password';

export default function AccountAccess() {
  const board = useEditor(state => state.board);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [cloud, setCloud] = useState<CloudBoard | null>(null);
  const [cloudChecked, setCloudChecked] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [topbar, setTopbar] = useState<HTMLElement | null>(null);
  const [installPrompt, setInstallPrompt] = useState<(Event & {prompt:()=>Promise<void>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>}) | null>(null);

  const onLoadBoard = (saved: Board) => useEditor.getState().load(saved);
  const onSaveLocal = () => useEditor.getState().save();

  useEffect(() => {
    if (!supabase) return;
    let live = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (live) setUserEmail(data.session?.user.email ?? null);
    });
    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (!live) return;
      setUserEmail(session?.user.email ?? null);
      if (event === 'PASSWORD_RECOVERY') setMode('update-password');
      if (!session) { setCloud(null); setCloudChecked(false); }
    });
    return () => { live = false; subscription.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    setTopbar(document.querySelector('.topbar'));
    const interceptSave = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element) || !target.closest('.save-button')) return;
      if (!accountConfigured) return;
      event.preventDefault(); event.stopPropagation();
      setOpen(true); setMessage(userEmail ? '' : 'Sign in or create a free account to save this board online.');
    };
    const interceptShortcut = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return;
      if (!accountConfigured) return;
      if ((event.target as HTMLElement | null)?.closest('input,textarea,select,[contenteditable=true],[role=dialog]')) return;
      event.preventDefault(); event.stopPropagation();
      setOpen(true); setMessage(userEmail ? '' : 'Sign in or create a free account to save this board online.');
    };
    document.addEventListener('click', interceptSave, true);
    window.addEventListener('keydown', interceptShortcut, true);
    const saveButton = document.querySelector<HTMLButtonElement>('.save-button');
    if (saveButton && accountConfigured) { saveButton.title = 'Save a copy to your online account'; const label = saveButton.querySelector('span'); if (label) label.textContent = 'Save to account'; }
    return () => { document.removeEventListener('click', interceptSave, true); window.removeEventListener('keydown', interceptShortcut, true); };
  }, [userEmail]);

  useEffect(() => {
    const onInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as Event & {prompt:()=>Promise<void>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>});
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => { window.removeEventListener('beforeinstallprompt', onInstall); window.removeEventListener('appinstalled', onInstalled); };
  }, []);

  async function installApp() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  useEffect(() => {
    if (!open || !userEmail || !supabase) return;
    let live = true;
    setCloudChecked(false);
    void readCloudBoard().then(result => {
      if (live) { setCloud(result); setCloudChecked(true); }
    }).catch(error => {
      if (live) { setCloud(null); setCloudChecked(true); setMessage(error instanceof Error ? error.message : 'Could not check your online board.'); }
    });
    return () => { live = false; };
  }, [open, userEmail]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) { setMessage(accountConfigMessage); return; }
    setBusy(true); setMessage('');
    try {
      if (mode === 'sign-up') {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        if (!data.session) setMessage('Check your email for a confirmation link, then return here to sign in.');
        else setMessage('Account created. You can now save this board online.');
      } else if (mode === 'sign-in') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        setPassword(''); setMessage('Signed in. Checking for your online board…');
      } else if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
        if (error) throw error;
        setMessage('If an account exists for that address, password reset instructions have been sent.');
      } else {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setPassword(''); setMode('sign-in'); setMessage('Password updated.');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'That request could not be completed. Please try again.');
    } finally { setBusy(false); }
  }

  async function saveOnline(replace = false) {
    if (cloud && !replace) return;
    if (cloud && !window.confirm('Replace the board already saved to this account with the board currently open on this device?')) return;
    setBusy(true); setMessage('Saving your board to your account…');
    try {
      onSaveLocal();
      const saved = await writeCloudBoard(board);
    setCloud(saved); setCloudChecked(true);
      setMessage('Board saved to your account. Your local browser draft is also kept.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Online save failed. Your browser draft is still available.');
    } finally { setBusy(false); }
  }

  async function loadOnline() {
    if (!cloud) return;
    if (!window.confirm('Load the online board into this browser? Your current local draft will be replaced. Download a full backup first if you need to preserve it.')) return;
    onLoadBoard(cloud.board); setMessage('Online board loaded into this browser.');
  }

  async function signOut() {
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.auth.signOut();
    setBusy(false);
    setMessage(error ? 'Sign out failed. Try again.' : 'Signed out. Your browser draft remains on this device.');
  }

  async function deleteAccount() {
    if (!supabase) return;
    if (window.prompt('Permanently delete your account and online board? Type DELETE to confirm.') !== 'DELETE') return;
    setBusy(true); setMessage('Deleting your account…');
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session) throw new Error('Sign in again before deleting this account.');
      const response = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { Authorization: `Bearer ${data.session.access_token}` },
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || 'The account could not be deleted. Contact support if this continues.');
      }
      await supabase.auth.signOut();
      setMessage('Account and online board deleted. Any local browser draft remains on this device.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The account could not be deleted.');
    } finally { setBusy(false); }
  }

  const label = userEmail ? userEmail.split('@')[0] : 'Account';
  const launcher = topbar && createPortal(<button className="account-button" onClick={() => { setMessage(''); setOpen(true); }} aria-label={userEmail ? `Account: ${userEmail}` : 'Sign in or create an account'}>
      <UserRound size={15}/><span>{label}</span>
    </button>, topbar);
  const dialogPortal = createPortal(<>
    <dialog ref={dialog} className="account-dialog" aria-labelledby="account-title" onCancel={event => { event.preventDefault(); setOpen(false); }} onClose={() => setOpen(false)} onPointerDown={event => event.stopPropagation()}>
      <header className="account-header"><div><span className="account-kicker">BATTLEGROUND BUILDER</span><h2 id="account-title">{userEmail ? 'Your account' : mode === 'sign-up' ? 'Create your account' : mode === 'reset' ? 'Reset password' : mode === 'update-password' ? 'Choose a new password' : 'Sign in'}</h2></div><button className="icon-button" aria-label="Close account" onClick={() => setOpen(false)}><X size={20}/></button></header>
      <div className="account-content">
        {!accountConfigured && <p className="account-notice" role="status">{accountConfigMessage} You can still explore the demo; account saves will be enabled after setup.</p>}
        {userEmail && mode !== 'update-password' ? <>
          <div className="account-identity"><UserRound size={17}/><span>Signed in as <strong>{userEmail}</strong></span></div>
          <section className="account-cloud" aria-live="polite">
            <h3><Cloud size={16}/> Online board</h3>
            {!cloudChecked ? <p>Checking your account…</p> : cloud ? <>
              <p><strong>{cloud.board.name}</strong> · {cloud.board.width} × {cloud.board.depth}″</p>
              <p className="account-muted">Last saved {new Date(cloud.updatedAt).toLocaleString()}</p>
              <div className="account-actions"><button className="action" onClick={() => void loadOnline()} disabled={busy}><Download size={15}/>Load online board</button><button className="action account-replace" onClick={() => void saveOnline(true)} disabled={busy}>Replace with this board</button></div>
            </> : <>
              <p>No board is saved to this account yet. Your current board remains on this device until you save it online.</p>
              <button className="action" onClick={() => void saveOnline()} disabled={busy}><Cloud size={15}/>Save current board online</button>
            </>}
          </section>
          <p className="account-note">This free account supports one online board. Editing is saved locally on this device; use “Save to account” to update your online copy.</p>
          <button className="text-button account-signout" onClick={() => void signOut()} disabled={busy}><LogOut size={15}/>Sign out</button>
          <button className="text-button account-delete" onClick={() => void deleteAccount()} disabled={busy}>Delete account and online board</button>
        </> : <>
          <p className="account-intro">Explore the board builder as a guest. Sign in when you’re ready to keep one board in your account and access it from another device.</p>
          <form className="account-form" onSubmit={event => void submit(event)}>
            {mode !== 'update-password' && <label>Email<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} /></label>}
            {mode !== 'reset' && <label>{mode === 'update-password' ? 'New password' : 'Password'}<input type="password" autoComplete={mode === 'sign-up' || mode === 'update-password' ? 'new-password' : 'current-password'} minLength={12} required value={password} onChange={event => setPassword(event.target.value)} /><span className="account-muted">Use at least 12 characters.</span></label>}
            <button className="action account-submit" disabled={busy || !accountConfigured}>{busy ? 'Please wait…' : mode === 'sign-up' ? 'Create account' : mode === 'reset' ? 'Send reset email' : mode === 'update-password' ? 'Update password' : <><LogIn size={15}/>Sign in</>}</button>
          </form>
          {mode === 'sign-in' && <div className="account-links"><button className="text-button" onClick={() => { setMode('sign-up'); setMessage(''); }}>Create an account</button><button className="text-button" onClick={() => { setMode('reset'); setMessage(''); }}>Forgot password?</button></div>}
          {mode === 'sign-up' && <button className="text-button" onClick={() => { setMode('sign-in'); setMessage(''); }}>Already have an account? Sign in</button>}
          {(mode === 'reset' || mode === 'update-password') && <button className="text-button" onClick={() => { setMode('sign-in'); setMessage(''); }}>Back to sign in</button>}
        </>}
        {installPrompt && <button className="action account-install" onClick={() => void installApp()}><Download size={15}/>Install Battleground Builder</button>}
        {!installPrompt && <p className="account-install-hint">You can install this website as a desktop app from your browser’s menu. Your browser copy stays on this device; the account backup is separate.</p>}
        {message && <p className="account-message" role="status">{message}</p>}
      </div>
    </dialog>
  </>, document.body);
  return <Fragment>{launcher}{dialogPortal}</Fragment>;
}
