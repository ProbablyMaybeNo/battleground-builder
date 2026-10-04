import {supabase} from './supabase';

async function billingRedirect(path:'checkout'|'portal'):Promise<void>{
  if(!supabase)throw new Error('Account sign-in is not configured yet.');
  const {data,error}=await supabase.auth.getSession();
  if(error||!data.session)throw new Error('Sign in before managing your subscription.');
  const response=await fetch(`/api/billing/${path}`,{method:'POST',headers:{Authorization:`Bearer ${data.session.access_token}`}});
  const body=await response.json().catch(()=>({})) as {url?:unknown;error?:unknown};
  if(!response.ok)throw new Error(typeof body.error==='string'?body.error:'Subscription checkout could not be opened.');
  if(typeof body.url!=='string')throw new Error('Stripe did not return a secure checkout link.');
  const destination=new URL(body.url);
  const allowed=path==='checkout'?destination.origin==='https://checkout.stripe.com':destination.origin==='https://billing.stripe.com';
  if(!allowed)throw new Error('Stripe returned an unexpected billing address.');
  window.location.assign(destination.href);
}

export function startStripeCheckout(){return billingRedirect('checkout');}
export function openStripePortal(){return billingRedirect('portal');}
