import {useEffect,useState} from 'react';
import {FolderOpen,RefreshCw,Trash2} from 'lucide-react';
import {deleteAccountItem,listSavedItems,loadAccountItem,type SavedItem,type SavedItemType} from './cloudSaves';
import {accountConfigured} from './supabase';
import {useEntitlement} from './subscription';
import {useEditor} from '../state/editor';
import {parseBoard} from '../domain/persistence';
import {pasteSelection} from '../domain/clipboard';
import type {Structure,Element} from '../domain/model';
import {Action} from '../ui/Controls';

export default function SavedItemsList({types,otherKind,title='Saved to account'}:{types:SavedItemType[];otherKind?:string;title?:string}){
 const entitlement=useEntitlement();
 const [items,setItems]=useState<SavedItem[]>([]),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const active=accountConfigured&&entitlement.state==='active';
 async function refresh(){
  if(!active)return;
  try{const all=await listSavedItems();setItems(all.filter(item=>types.includes(item.itemType)&&(!otherKind||item.itemType==='other'&&!Array.isArray(item.payload)&&item.payload.kind===otherKind)));setMessage('');}
  catch(error){setMessage((error as Error).message);}
 }
 useEffect(()=>{if(!active){setItems([]);return;}void refresh();const update=()=>void refresh();window.addEventListener('bgb:account-save-updated',update);return()=>window.removeEventListener('bgb:account-save-updated',update);},[active,otherKind,types.join(',')]);
 async function load(item:SavedItem){
  if(item.itemType==='board'&&!window.confirm(`Replace the current board with “${item.name}”? Undo will not restore the previous board.`))return;
  setBusy(true);setMessage('');
  try{
   const full=await loadAccountItem(item.id);
   if(full.itemType==='board')useEditor.getState().load(parseBoard(JSON.stringify(full.payload)));
   else if(full.itemType==='other'&&!Array.isArray(full.payload)&&full.payload.kind==='structure'){
    const payload=full.payload;
    if(!payload.structure||typeof payload.structure!=='object'||Array.isArray(payload.structure)||!Array.isArray(payload.elements))throw Error('The saved structure is incomplete.');
    const structure=payload.structure as Structure,elements=payload.elements as Element[];
    if(typeof structure.id!=='string'||typeof structure.type!=='string'||!Array.isArray(structure.parts)||elements.some(element=>!element||typeof element.id!=='string'||element.parentId!==structure.id))throw Error('The saved structure is invalid.');
    const clipboard={structures:[structure],elements,markers:[],offset:1};
    let ids:string[]=[];
    const ok=useEditor.getState().commit(board=>{const result=pasteSelection(board,clipboard);ids=result.ids;return result.board;},'Saved structure added to this board.');
    if(!ok)return;
    useEditor.getState().select(ids);
   } else if(full.itemType==='other'&&!Array.isArray(full.payload)&&full.payload.kind==='mechanic_modifier'){
    useEditor.getState().setWorkspace('mechanics');setMessage('Open a mechanic and select this under My saved modifiers.');return;
   } else window.dispatchEvent(new CustomEvent('bgb:restore-account-item',{detail:full}));
   setMessage(`Loaded “${item.name}” into this session.`);
  }catch(error){setMessage((error as Error).message);}finally{setBusy(false);}
 }
 async function remove(item:SavedItem){
  if(!window.confirm(`Delete “${item.name}” from your account?`))return;
  setBusy(true);setMessage('');try{await deleteAccountItem(item.id);setItems(current=>current.filter(saved=>saved.id!==item.id));setMessage('Saved item deleted.');}
  catch(error){setMessage((error as Error).message);}finally{setBusy(false);}
 }
 if(!active)return null;
 return <section className="saved-items-panel" aria-label={title}>
  <div className="saved-items-heading"><span className="section-label">{title.toUpperCase()}</span><button className="icon-button" aria-label={`Refresh ${title}`} title="Refresh saved items" onClick={()=>void refresh()} disabled={busy}><RefreshCw size={14}/></button></div>
  {items.length?<div className="saved-items-list">{items.map(item=><div className="saved-items-row" key={item.id}><span><b>{item.name}</b><small>{new Date(item.updatedAt).toLocaleDateString()}</small></span><Action disabled={busy} onClick={()=>void load(item)}><FolderOpen size={14}/>Load</Action><button className="icon-button" aria-label={`Delete saved ${item.name}`} title="Delete from account" disabled={busy} onClick={()=>void remove(item)}><Trash2 size={14}/></button></div>)}</div>:<p className="hint">No saved {title.toLowerCase()} yet.</p>}
  {message&&<p className="hint" role="status">{message}</p>}
 </section>;
}
