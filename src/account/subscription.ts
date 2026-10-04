import {useSyncExternalStore} from 'react';
import {supabase} from './supabase';

export type EntitlementStatus='active'|'inactive'|'past_due'|'cancelled';
export interface AccountEntitlement {status:EntitlementStatus;currentPeriodEnd:string|null}
export type EntitlementView={state:'unknown'|'loading'|'inactive'|'active'|'error';currentPeriodEnd:string|null;message?:string};
let view:EntitlementView={state:'unknown',currentPeriodEnd:null};
const listeners=new Set<()=>void>();
function publish(next:EntitlementView){view=next;for(const listener of listeners)listener();}
function subscribe(listener:()=>void){listeners.add(listener);return()=>listeners.delete(listener);}
export function useEntitlement():EntitlementView{return useSyncExternalStore(subscribe,()=>view,()=>view);}

function client(){if(!supabase)throw new Error('Accounts are not configured yet.');return supabase;}

export async function readAccountEntitlement():Promise<AccountEntitlement>{
  const api=client();
  const {data:auth,error:authError}=await api.auth.getUser();
  if(authError||!auth.user)throw new Error('Sign in to check save access.');
  const {data,error}=await api.from('account_entitlements').select('status,current_period_end').eq('user_id',auth.user.id).maybeSingle();
  if(error)throw new Error('Subscription status could not be checked. Saving is disabled until it can be verified.');
  const status=(data?.status??'inactive') as EntitlementStatus;
  const currentPeriodEnd=(data?.current_period_end as string|null|undefined)??null;
  return {status,currentPeriodEnd};
}

export async function refreshAccountEntitlement():Promise<AccountEntitlement|null>{
  if(!supabase){publish({state:'inactive',currentPeriodEnd:null});return null;}
  publish({state:'loading',currentPeriodEnd:null});
  try{
    const entitlement=await readAccountEntitlement();
    publish({state:entitlementIsActive(entitlement)?'active':'inactive',currentPeriodEnd:entitlement.currentPeriodEnd});
    return entitlement;
  }catch(error){
    publish({state:'error',currentPeriodEnd:null,message:error instanceof Error?error.message:'Subscription status could not be verified.'});
    return null;
  }
}

export function clearAccountEntitlement(){publish({state:'inactive',currentPeriodEnd:null});}

export function entitlementIsActive(value:AccountEntitlement,now=Date.now()):boolean{
  return value.status==='active'&&(!value.currentPeriodEnd||Date.parse(value.currentPeriodEnd)>now);
}

export async function requireActiveSubscription():Promise<void>{
  const entitlement=await readAccountEntitlement();
  if(!entitlementIsActive(entitlement))throw new Error('An active subscription is required to save or restore persistent work. You can keep exploring in this session.');
}
