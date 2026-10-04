import {supabase} from './supabase';
import {requireActiveSubscription} from './subscription';
import {collectWorkspaceBackup,parseWorkspaceBackup,restoreWorkspaceBackup,summariseBackup,type BackupSummary,type WorkspaceBackup} from '../simulation/fullBackup';

export type SavedItemType='board'|'unit'|'team'|'equipment'|'stat'|'faction'|'mechanic'|'check_run'|'battle'|'simulation_batch'|'experiment'|'content_library'|'other';
export interface SavedItem {id:string;itemType:SavedItemType;name:string;payload:Record<string,unknown>|unknown[];objectPath?:string|null;createdAt:string;updatedAt:string}
export interface WorkspaceSave {id:string;name:string;createdAt:string;summary:BackupSummary}
const BUCKET='account-workspaces';
const ITEM_LIMIT=5_000_000;
const WORKSPACE_LIMIT=50_000_000;

function client(){if(!supabase)throw new Error('Online accounts are not configured yet.');return supabase;}
async function currentUser(){const {data,error}=await client().auth.getUser();if(error||!data.user)throw new Error('Sign in before saving to your account.');return data.user;}
function assertName(name:string){const clean=name.trim();if(!clean||clean.length>160)throw new Error('Give this save a name between 1 and 160 characters.');return clean;}
function measure(value:unknown){return new TextEncoder().encode(JSON.stringify(value)).byteLength;}

export async function listSavedItems():Promise<SavedItem[]>{
  await requireActiveSubscription();
  const {data,error}=await client().from('account_saved_items').select('id,item_type,name,payload,object_path,created_at,updated_at').order('updated_at',{ascending:false});
  if(error)throw new Error('Your saved items could not be loaded.');
  return (data??[]).map(row=>({id:row.id,itemType:row.item_type as SavedItemType,name:row.name,payload:row.payload as Record<string,unknown>|unknown[],objectPath:row.object_path,createdAt:row.created_at,updatedAt:row.updated_at}));
}

export async function saveAccountItem(item:{itemType:SavedItemType;name:string;payload:Record<string,unknown>|unknown[];id?:string}):Promise<SavedItem>{
  await requireActiveSubscription();
  const owner=await currentUser(),name=assertName(item.name);
  const api=client(),raw=JSON.stringify(item.payload),id=item.id??crypto.randomUUID();
  let objectPath:string|null=null,payload=item.payload;
  if(measure(item.payload)>ITEM_LIMIT){
    const compressed=await compress(raw);objectPath=`${owner.id}/items/${id}.json.gz`;
    const {error:uploadError}=await api.storage.from(BUCKET).upload(objectPath,compressed,{contentType:'application/gzip',upsert:false});
    if(uploadError)throw new Error('This individual save could not be uploaded. Use Save Everything for larger content or check your cloud storage limits.');
    payload={};
  }
  const {data,error}=await api.from('account_saved_items').insert({id,owner_id:owner.id,item_type:item.itemType,name,payload,object_path:objectPath}).select('id,item_type,name,payload,object_path,created_at,updated_at').single();
  if(error){if(objectPath)await api.storage.from(BUCKET).remove([objectPath]);throw new Error('The individual item could not be saved online.');}
  return {id:data.id,itemType:data.item_type as SavedItemType,name:data.name,payload:data.payload as Record<string,unknown>|unknown[],objectPath:data.object_path,createdAt:data.created_at,updatedAt:data.updated_at};
}

export async function loadAccountItem(id:string):Promise<SavedItem>{
  await requireActiveSubscription();
  const api=client(),{data,error}=await api.from('account_saved_items').select('id,item_type,name,payload,object_path,created_at,updated_at').eq('id',id).single();
  if(error||!data)throw new Error('That saved item is unavailable.');
  let payload=data.payload as Record<string,unknown>|unknown[];
  if(data.object_path){const {data:blob,error:downloadError}=await api.storage.from(BUCKET).download(data.object_path);if(downloadError||!blob)throw new Error('The saved item file could not be downloaded.');payload=JSON.parse(await decompress(blob)) as Record<string,unknown>|unknown[];}
  return {id:data.id,itemType:data.item_type as SavedItemType,name:data.name,payload,objectPath:data.object_path,createdAt:data.created_at,updatedAt:data.updated_at};
}

export async function deleteAccountItem(id:string):Promise<void>{
  await requireActiveSubscription();
  const api=client(),{data}=await api.from('account_saved_items').select('object_path').eq('id',id).maybeSingle();
  if(data?.object_path){const {error:removeError}=await api.storage.from(BUCKET).remove([data.object_path]);if(removeError)throw new Error('The saved item file could not be removed.');}
  const {error}=await api.from('account_saved_items').delete().eq('id',id);
  if(error)throw new Error('The saved item could not be deleted.');
}

async function compress(raw:string):Promise<Blob>{
  if(typeof CompressionStream==='undefined')throw new Error('This browser cannot compress workspace saves. Update to a current browser and try again.');
  const stream=new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'));
  const blob=await new Response(stream).blob();
  if(blob.size>WORKSPACE_LIMIT)throw new Error('The compressed workspace exceeds this project’s 50 MB cloud-save limit. Remove old simulation records and retry.');
  return blob;
}
async function decompress(blob:Blob):Promise<string>{
  if(typeof DecompressionStream==='undefined')throw new Error('This browser cannot open compressed workspace saves. Update to a current browser and try again.');
  return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).text();
}

export async function listWorkspaceSaves():Promise<WorkspaceSave[]>{
  await requireActiveSubscription();
  const {data,error}=await client().from('account_workspace_saves').select('id,name,object_path,summary,created_at').order('created_at',{ascending:false});
  if(error)throw new Error('Your workspace saves could not be listed.');
  return (data??[]).map(row=>({id:row.id,name:row.name,createdAt:row.created_at,summary:row.summary as BackupSummary}));
}

export async function saveEntireWorkspace(name:string):Promise<WorkspaceSave>{
  await requireActiveSubscription();
  const api=client(),owner=await currentUser(),id=crypto.randomUUID(),objectPath=`${owner.id}/${id}.json.gz`;
  const backup=await collectWorkspaceBackup(),raw=JSON.stringify(backup),compressed=await compress(raw);
  const summary=summariseBackup(backup,new Blob([raw]).size);
  const {error:uploadError}=await api.storage.from(BUCKET).upload(objectPath,compressed,{contentType:'application/gzip',upsert:false});
  if(uploadError)throw new Error('The workspace file could not be uploaded. Check the connection and cloud storage limit.');
  const {data,error}=await api.from('account_workspace_saves').insert({id,owner_id:owner.id,name:assertName(name),object_path:objectPath,summary}).select('id,name,created_at').single();
  if(error){await api.storage.from(BUCKET).remove([objectPath]);throw new Error('The workspace uploaded but its save record could not be created; the temporary file was removed.');}
  return {id:data.id,name:data.name,createdAt:data.created_at,summary};
}

export async function restoreEntireWorkspace(id:string):Promise<WorkspaceBackup>{
  await requireActiveSubscription();
  const api=client(),{data:record,error}=await api.from('account_workspace_saves').select('object_path').eq('id',id).single();
  if(error||!record)throw new Error('That workspace save is unavailable.');
  const {data:blob,error:downloadError}=await api.storage.from(BUCKET).download(record.object_path);
  if(downloadError||!blob)throw new Error('The workspace file could not be downloaded.');
  const backup=parseWorkspaceBackup(await decompress(blob));
  const report=await restoreWorkspaceBackup(backup);
  if(report.outcome!=='restored')throw new Error(`Workspace restore did not complete: ${report.failures[0]??report.rollback?.detail??'unknown error'}`);
  return backup;
}

export async function deleteWorkspaceSave(id:string):Promise<void>{
  await requireActiveSubscription();
  const api=client(),{data:record,error:readError}=await api.from('account_workspace_saves').select('object_path').eq('id',id).single();
  if(readError||!record)throw new Error('That workspace save is unavailable.');
  const {error:removeError}=await api.storage.from(BUCKET).remove([record.object_path]);
  if(removeError)throw new Error('The workspace file could not be removed.');
  const {error}=await api.from('account_workspace_saves').delete().eq('id',id);
  if(error)throw new Error('The workspace file was removed but its listing could not be deleted. Contact support.');
}
