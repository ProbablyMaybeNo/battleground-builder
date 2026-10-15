import {useState} from 'react';
import {Cloud} from 'lucide-react';
import {saveAccountItem,type SavedItemType} from './cloudSaves';
import {Action} from '../ui/Controls';

/** A single reusable online-save affordance for authored items and test artifacts. */
export default function AccountSaveAction({itemType,name,payload,getPayload,label='Save to account',onSaved,compactIconOnly=false}:{itemType:SavedItemType;name:string;payload?:Record<string,unknown>|unknown[];getPayload?:()=>Promise<Record<string,unknown>|unknown[]>;label?:string;onSaved?:(id:string)=>void;compactIconOnly?:boolean}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function save(){
  setBusy(true);setMessage('');
  try{const value=payload??await getPayload?.();if(!value)throw new Error('There is nothing ready to save yet.');const saved=await saveAccountItem({itemType,name,payload:value});setMessage('Saved online.');window.dispatchEvent(new Event('bgb:account-save-updated'));onSaved?.(saved.id);}
  catch(error){const detail=error instanceof Error?error.message:'Could not save this item.';setMessage(detail);window.dispatchEvent(new CustomEvent('bgb:open-account',{detail}));}
  finally{setBusy(false);}
 }
 return <span className={`account-save-control${compactIconOnly?' compact-account-save':''}`}><Action className={compactIconOnly?'account-save-icon':''} disabled={busy} onClick={()=>void save()} title={compactIconOnly?'Save to account':`Keep ${name} in your online account`} aria-label={compactIconOnly?'Save to account':undefined}><Cloud size={compactIconOnly?18:14}/>{!compactIconOnly&&(busy?'Saving…':label)}</Action>{message==='Saved online.'&&<small className={compactIconOnly?'sr-only':''} role="status">{message}</small>}</span>;
}
