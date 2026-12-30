import { useCallback, useRef, useState } from 'react';
import { HardDriveDownload } from 'lucide-react';
import { accountConfigured } from '../../account/supabase';
import { useEntitlement } from '../../account/subscription';
import { useAccountEmail } from '../../account/useAccountEmail';
import { downloadWorkspaceBackup } from '../../simulation/fullBackup';
import { Button, Toast, type Tone } from '../components';

/** Shown to guests in every workspace: one click runs the full-backup download from Data & backups. */
export default function GuestChip() {
  const email = useAccountEmail(), entitlement = useEntitlement();
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ tone: Tone; text: string } | null>(null);
  const guest = useRef<HTMLButtonElement>(null);
  const dismiss = useCallback(() => setToast(null), []);
  const download = async () => {
    // Same rule as Data & backups: where accounts exist, persistent downloads need an active subscription.
    if (accountConfigured && entitlement.state !== 'active') {
      window.dispatchEvent(new CustomEvent('bgb:open-account', { detail: 'Subscribe to download a full backup of your workspace.' }));
      return;
    }
    setBusy(true); setToast(null);
    try {
      const summary = await downloadWorkspaceBackup();
      setToast({ tone: 'success', text: `Backup downloaded — ${summary.localKeys} settings and ${summary.records} records.` });
    } catch (error) { setToast({ tone: 'error', text: error instanceof Error ? error.message : 'The backup could not be downloaded.' }); }
    finally { setBusy(false); }
  };
  return <>
    {!email && <Button ref={guest} className="guest-chip" aria-disabled={busy || undefined} onClick={() => { if (!busy) void download(); }} aria-label="Guest · Backup: download a full backup" title="Your work is kept in this tab. Download a full backup to keep it after closing the tab.">
      <HardDriveDownload size={16} aria-hidden="true" /><span className="guest-chip-text"><span className="guest-chip-prefix">Guest · </span>Backup</span>
    </Button>}
    {toast && <Toast tone={toast.tone} onDismiss={dismiss} onDismissClick={() => guest.current?.focus()}>{toast.text}</Toast>}
  </>;
}
