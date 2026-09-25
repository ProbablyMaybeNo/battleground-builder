import {useCallback,useEffect,useRef,useState} from 'react';
import {Download,Upload,HardDrive,ShieldCheck,RefreshCw} from 'lucide-react';
import {Action} from './Controls';
import FormError from './FormError';
import {describeLocalData,downloadWorkspaceBackup,parseWorkspaceBackup,restoreWorkspaceBackup,type BackupSummary} from '../simulation/fullBackup';
import {BUILD_ID,fetchServerBuild,type ServerBuild} from '../simulation/buildCheck';

declare const __SUPPORT_CONTACT__:string;
const SUPPORT_CONTACT=typeof __SUPPORT_CONTACT__==='string'?__SUPPORT_CONTACT__:'';

function megabytes(bytes:number|null){return bytes===null?null:`${(bytes/1_000_000).toFixed(bytes>=10_000_000?0:1)} MB`;}

/**
 * The one place that answers "where is my work and how do I keep it".
 *
 * Deliberately blunt about the distinction: saving puts work in this browser,
 * which site-data clearing, a different browser or a different address will not
 * carry over. Only a downloaded file is a backup.
 */
export default function DataPanel(){
 const [state,setState]=useState<(BackupSummary&{quotaBytes:number|null;usedBytes:number|null})|null>(null);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [busy,setBusy]=useState(false);
 const [persisted,setPersisted]=useState<boolean|null>(null);
 const [pending,setPending]=useState<string|null>(null);
 const [server,setServer]=useState<ServerBuild|null>(null);
 const file=useRef<HTMLInputElement>(null);

 const refresh=useCallback(async()=>{
  try{setState(await describeLocalData());setError('');}
  catch(e){setError((e as Error).message);}
 },[]);
 useEffect(()=>{void refresh();navigator.storage?.persisted?.().then(setPersisted,()=>setPersisted(null));void fetchServerBuild().then(setServer);},[refresh]);

 const run=async(work:()=>Promise<string>)=>{
  setBusy(true);setError('');setNotice('');
  try{setNotice(await work());await refresh();}
  catch(e){setError((e as Error).message);}
  finally{setBusy(false);}
 };

 const backup=()=>run(async()=>{
  const summary=await downloadWorkspaceBackup();
  return `Backup downloaded — ${summary.localKeys} saved settings and ${summary.records} records (${megabytes(summary.bytes)}). Keep it somewhere outside this browser.`;
 });

 const confirmRestore=()=>{
  const raw=pending;
  if(raw===null)return;
  setPending(null);
  void run(async()=>{
   const report=await restoreWorkspaceBackup(parseWorkspaceBackup(raw));
   if(report.outcome==='restored'){
    const removed=report.removedDatabases.length?` ${report.removedDatabases.length} store(s) not in the backup were removed.`:'';
    return `Restored ${report.localKeys} settings and ${report.records} records.${removed} Reload the page to use them.`;
   }
   // A failed restore is never reported as a success, however partial.
   if(report.outcome==='rolled-back')throw Error(`Restore failed and nothing was changed — ${report.rollback?.detail??'your previous data was kept.'} Reason: ${report.failures[0]}`);
   throw Error(`Restore failed and could not be fully undone. ${report.rollback?.detail??''} Reason: ${report.failures[0]}. Do not close this tab: download a backup now if the Data panel still lists your work.`);
  });
 };

 return <>
  <div className="storage-banner" role="note">
   <HardDrive size={16}/>
   <div>
    <b>Your work is stored in this browser only.</b>
    <small>There is no account and no server copy. Clearing site data, switching browser or device, or opening a different web address all start empty.</small>
   </div>
  </div>

  <div className="section-label">IN THIS BROWSER</div>
  {state
   ?<dl className="key-list">
     <div><dt>Saved settings</dt><dd>{state.localKeys} item{state.localKeys===1?'':'s'}</dd></div>
     <div><dt>Stored records</dt><dd>{state.records} across {state.databases} database{state.databases===1?'':'s'}</dd></div>
     <div><dt>Backup size</dt><dd>{megabytes(state.bytes)}</dd></div>
     {state.quotaBytes!==null&&<div><dt>Browser allowance</dt><dd>{megabytes(state.usedBytes)} of {megabytes(state.quotaBytes)} used</dd></div>}
    </dl>
   :<p className="hint">Reading local storage…</p>}
  <Action className="full" disabled={busy} onClick={()=>void refresh()}><RefreshCw size={14}/>Recheck stored data</Action>

  <div className="divider"/>
  <div className="section-label">BACKUP</div>
  <Action className="primary full" disabled={busy} onClick={()=>void backup()}><Download size={15}/>Download full backup</Action>
  <p className="hint">One file containing every board, library, battle setup, saved battle and recorded run in this browser. The individual exports elsewhere in the app each cover only their own feature.</p>

  <div className="divider"/>
  <div className="section-label">RESTORE</div>
  {pending===null
   ?<Action className="full" disabled={busy} onClick={()=>file.current?.click()}><Upload size={15}/>Restore from backup file</Action>
   :<div className="confirm-block" role="alertdialog" aria-label="Confirm restore">
     <p><b>Restoring replaces everything currently in this browser</b> — including boards and records this backup does not contain. Download a backup first if the current work matters.</p>
     <p className="hint">If it fails part-way, your current data is put back and nothing is changed.</p>
     <div className="button-pair">
      <Action tone="negative" disabled={busy} onClick={confirmRestore}>Replace my data</Action>
      <Action disabled={busy} onClick={()=>{setPending(null);setNotice('Restore cancelled. Nothing was changed.');}}>Cancel</Action>
     </div>
    </div>}
  <input ref={file} type="file" accept=".json,application/json" className="sr-only" aria-label="Choose a backup file"
   onChange={async event=>{
    const chosen=event.target.files?.[0];event.target.value='';
    if(!chosen)return;
    setError('');setNotice('');
    try{
     const raw=await chosen.text();
     parseWorkspaceBackup(raw); // Validate before offering to replace anything.
     setPending(raw);
    }catch(e){setError((e as Error).message);}
   }}/>
  <p className="hint">The file is checked before anything is replaced. An unreadable file changes nothing.</p>

  <div className="divider"/>
  <div className="section-label">EVICTION</div>
  {persisted===true
   ?<p className="hint"><ShieldCheck size={13}/> This browser has marked the app’s storage as persistent. It still is not a backup.</p>
   :<><Action className="full" disabled={busy||persisted===null} onClick={()=>void run(async()=>{
      const granted=await navigator.storage?.persist?.();
      setPersisted(granted??false);
      return granted?'Storage marked as persistent. Keep downloading backups anyway.':'The browser declined persistent storage. Downloaded backups are the reliable option.';
     })}><ShieldCheck size={15}/>Ask the browser to keep this data</Action>
    <p className="hint">Browsers may clear site data when disk space runs low. Asking helps, but only a downloaded file protects your work.</p></>}

  <div className="divider"/>
  <div className="section-label">ABOUT THIS BUILD</div>
  <dl className="key-list">
   <div><dt>Version</dt><dd><code>{BUILD_ID}</code></dd></div>
   <div><dt>Engine</dt><dd><code>{server?.engineHash?.slice(0,12)??'—'}</code></dd></div>
   <div><dt>Simulations</dt><dd>{server?server.simulationEnabled===false?'switched off':'available':'not reachable'}</dd></div>
  </dl>
  <p className="hint">Quote the version when reporting a problem. It identifies the exact build without needing any of your project files.</p>
  <div className="button-pair">
   <Action onClick={()=>window.open('/licenses.txt','_blank','noopener')}>Third-party licences</Action>
   {SUPPORT_CONTACT
    ?<Action onClick={()=>window.open(SUPPORT_CONTACT,'_blank','noopener')}>Report a problem</Action>
    :<Action onClick={()=>void navigator.clipboard?.writeText(`Battleground Builder ${BUILD_ID} · engine ${server?.engineHash?.slice(0,12)??'unknown'}`).then(()=>setNotice('Build details copied.'),()=>setError('Could not copy to the clipboard.'))}>Copy build details</Action>}
  </div>

  <FormError message={error}/>
  {notice&&<p className="quiet-note" role="status">{notice}</p>}
 </>;
}
