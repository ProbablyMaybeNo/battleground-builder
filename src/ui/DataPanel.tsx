import {useCallback,useEffect,useRef,useState} from 'react';
import {Cloud,Download,Upload,HardDrive,RefreshCw,Trash2} from 'lucide-react';
import {Action} from './Controls';
import FormError from './FormError';
import {describeLocalData,downloadWorkspaceBackup,parseWorkspaceBackup,restoreWorkspaceBackup,type BackupSummary} from '../simulation/fullBackup';
import {BUILD_ID,fetchServerBuild,type ServerBuild} from '../simulation/buildCheck';
import {accountConfigured} from '../account/supabase';
import {useEntitlement} from '../account/subscription';
import {deleteWorkspaceSave,listWorkspaceSaves,restoreEntireWorkspace,saveEntireWorkspace,type WorkspaceSave} from '../account/cloudSaves';
import {useEditor} from '../state/editor';

declare const __SUPPORT_CONTACT__:string;
const SUPPORT_CONTACT=typeof __SUPPORT_CONTACT__==='string'?__SUPPORT_CONTACT__:'';

function megabytes(bytes:number|null){return bytes===null?null:`${(bytes/1_000_000).toFixed(bytes>=10_000_000?0:1)} MB`;}

/**
 * The one place that answers "where is my work and how do I keep it".
 *
 * Working data in the browser is separate from explicit online account saves.
 */
export default function DataPanel(){
 const entitlement=useEntitlement();
 const [state,setState]=useState<(BackupSummary&{quotaBytes:number|null;usedBytes:number|null})|null>(null);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [busy,setBusy]=useState(false);
 const [pending,setPending]=useState<string|null>(null);
 const [server,setServer]=useState<ServerBuild|null>(null);
 const [workspaceName,setWorkspaceName]=useState(useEditor.getState().board.name);
 const [workspaces,setWorkspaces]=useState<WorkspaceSave[]>([]);
 const file=useRef<HTMLInputElement>(null);

 const refresh=useCallback(async()=>{
  try{setState(await describeLocalData());setError('');}
  catch(e){setError((e as Error).message);}
 },[]);
 useEffect(()=>{void refresh();void fetchServerBuild().then(setServer);},[refresh]);
 const refreshWorkspaces=useCallback(async()=>{if(entitlement.state!=='active')return;try{setWorkspaces(await listWorkspaceSaves());}catch(e){setError((e as Error).message);}},[entitlement.state]);
 useEffect(()=>{if(entitlement.state==='active')void refreshWorkspaces();else setWorkspaces([]);},[entitlement.state,refreshWorkspaces]);

 const run=async(work:()=>Promise<string>)=>{
  setBusy(true);setError('');setNotice('');
  try{setNotice(await work());await refresh();}
  catch(e){setError((e as Error).message);}
  finally{setBusy(false);}
 };

 const saveEverything=()=>{
  if(entitlement.state!=='active'){window.dispatchEvent(new CustomEvent('bgb:open-account',{detail:'Subscribe to save your complete workspace online.'}));return;}
  void run(async()=>{await saveEntireWorkspace(workspaceName.trim()||'Workspace');await refreshWorkspaces();return 'Everything in this session was saved to your account.';});
 };
 const loadWorkspace=(save:WorkspaceSave)=>{
  if(!window.confirm(`Replace this session with “${save.name}”? Unsaved work will be lost.`))return;
  void run(async()=>{await restoreEntireWorkspace(save.id);window.location.reload();return 'Workspace restored.';});
 };
 const removeWorkspace=(save:WorkspaceSave)=>{
  if(!window.confirm(`Permanently delete “${save.name}” from your account?`))return;
  void run(async()=>{await deleteWorkspaceSave(save.id);await refreshWorkspaces();return 'Workspace save deleted.';});
 };
 const downloadBackup=()=>run(async()=>{const summary=await downloadWorkspaceBackup();return `Backup downloaded — ${summary.localKeys} settings and ${summary.records} records.`;});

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
    <b>Working changes are in this browser session.</b>
    <small>{entitlement.state==='active'?'Use Save Everything to keep an online copy you can open later. Unsaved changes stay in this session.':'Free work is temporary. Subscribe to save individual items or your whole workspace online.'}</small>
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
  <div className="section-label">KEEP THIS WORK</div>
  {accountConfigured&&entitlement.state==='active'&&<label className="field"><span>Workspace save name</span><input value={workspaceName} maxLength={160} onChange={event=>setWorkspaceName(event.target.value)}/></label>}
  {accountConfigured&&<Action className="primary full" onClick={saveEverything}><Cloud size={15}/>Save Everything to account</Action>}
  {(!accountConfigured||entitlement.state==='active')&&<Action className="full" disabled={busy} onClick={()=>void downloadBackup()}><Download size={15}/>Download full backup</Action>}
  <p className="hint">Save Everything captures the current board, custom library, mechanics, battle records, and simulation data online. A subscription is required.</p>
  {entitlement.state==='active'&&<section className="saved-items-panel" aria-label="Complete workspace saves"><div className="saved-items-heading"><span className="section-label">COMPLETE WORKSPACE SAVES</span><button className="icon-button" aria-label="Refresh workspace saves" onClick={()=>void refreshWorkspaces()}><RefreshCw size={14}/></button></div>{workspaces.length?<div className="saved-items-list">{workspaces.map(save=><div className="saved-items-row" key={save.id}><span><b>{save.name}</b><small>{new Date(save.createdAt).toLocaleDateString()} · {save.summary.records} records</small></span><Action disabled={busy} onClick={()=>loadWorkspace(save)}>Restore</Action><button className="icon-button" aria-label={`Delete workspace ${save.name}`} disabled={busy} onClick={()=>removeWorkspace(save)}><Trash2 size={14}/></button></div>)}</div>:<p className="hint">No complete workspace saves yet.</p>}</section>}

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
