// @ts-nocheck
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import test from 'node:test';
import Stripe from 'stripe';
import {createBillingHandlers} from './billing.mjs';

const userId='12345678-1234-1234-1234-123456789abc';
const customerId='cus_bgb_test';
const subscriptionId='sub_bgb_test';
const priceId='price_1UMxKnFS2uB43JlMJUbyv6Nr';
const signingSecret='whsec_local_test_secret';
const future=Math.floor(Date.now()/1000)+30*24*60*60;

function setup({upsertResponse=()=>new Response(null,{status:201}),log=()=>{},entitlement=null,price={id:priceId,active:true,livemode:false,unit_amount:599,currency:'usd',recurring:{interval:'month'}},subscription={id:subscriptionId,status:'active',customer:customerId,metadata:{bgb_user_id:userId},items:{data:[{current_period_end:future}]}}}={}){
  const api=new Stripe('sk_test_bgb_local');
  let createdCheckout=null,createdPortal=null,upserted=null;
  api.prices.retrieve=async()=>price;
  api.checkout.sessions.create=async(params)=>{createdCheckout=params;return {url:'https://checkout.stripe.com/c/pay/test'};};
  api.billingPortal.sessions.create=async(params)=>{createdPortal=params;return {url:'https://billing.stripe.com/p/session/test'};};
  api.subscriptions.retrieve=async()=>subscription;
  api.subscriptions.list=async function*(){yield subscription;};
  api.checkout.sessions.list=async function*(){};
  const fetchImpl=async(url,init={})=>{
    if(String(url).endsWith('/auth/v1/user'))return new Response(JSON.stringify({id:userId,email:'pilot@example.test'}),{status:200});
    if(String(url).includes('/account_entitlements?select='))return new Response(JSON.stringify(entitlement?[entitlement]:[]),{status:200});
    if(String(url).includes('/account_entitlements?on_conflict=user_id')){upserted=JSON.parse(init.body);return upsertResponse();}
    throw new Error(`Unexpected fetch: ${init.method??'GET'} ${url}`);
  };
  const handlers=createBillingHandlers({secretKey:'sk_test_bgb_local',priceId,webhookSecret:signingSecret,appUrl:'https://app.battlegroundbuilder.com',supabaseUrl:'https://bgb.supabase.co',anonKey:'public-anon-key',serviceRoleKey:'server-only-test-key',fetchImpl,stripeClient:api,log});
  return {api,handlers,get createdCheckout(){return createdCheckout;},get createdPortal(){return createdPortal;},get upserted(){return upserted;}};
}

function response(){
  return {status:0,headers:{},body:'',writableEnded:false,writeHead(status,headers){this.status=status;this.headers=headers;},end(body=''){this.body=body;this.writableEnded=true;}};
}
function request(path,{method='POST',body='',headers={}}={}){
  const req=Readable.from(body?[Buffer.from(body)]:[]);
  req.url=path;req.method=method;req.headers=headers;
  return req;
}
const auth={authorization:'Bearer test-user-access-token-0123456789'};

test('checkout verifies the signed-in user and always creates the fixed $5.99 monthly subscription session',async()=>{
  const state=setup(),res=response();
  await state.handlers.checkout(request('/api/billing/checkout',{headers:auth,body:JSON.stringify({priceId:'price_attacker_choice'})}),res);
  assert.equal(res.status,200);
  assert.equal(JSON.parse(res.body).url,'https://checkout.stripe.com/c/pay/test');
  assert.equal(state.createdCheckout.mode,'subscription');
  assert.deepEqual(state.createdCheckout.line_items,[{price:priceId,quantity:1}]);
  assert.equal(state.createdCheckout.client_reference_id,userId);
  assert.equal(state.createdCheckout.subscription_data.metadata.bgb_user_id,userId);
});

test('checkout rejects unauthenticated callers before creating a payment session',async()=>{
  const state=setup(),res=response();
  await state.handlers.checkout(request('/api/billing/checkout'),res);
  assert.equal(res.status,401);
  assert.equal(state.createdCheckout,null);
});

test('checkout rejects a live price when configured with a test key',async()=>{
  const state=setup({price:{id:priceId,active:true,livemode:true,unit_amount:599,currency:'usd',recurring:{interval:'month'}}}),res=response();
  await state.handlers.checkout(request('/api/billing/checkout',{headers:auth}),res);
  assert.equal(res.status,503);
  assert.equal(state.createdCheckout,null);
});

test('checkout rejects the wrong amount or billing interval',async()=>{
  const state=setup({price:{id:priceId,active:true,livemode:false,unit_amount:999,currency:'usd',recurring:{interval:'month'}}}),res=response();
  await state.handlers.checkout(request('/api/billing/checkout',{headers:auth}),res);
  assert.equal(res.status,503);
  assert.equal(state.createdCheckout,null);
});

test('checkout prevents creating a duplicate session when the account is already active',async()=>{
  const state=setup({entitlement:{status:'active',current_period_end:new Date((future+100)*1000).toISOString(),provider_customer_id:customerId}}),res=response();
  await state.handlers.checkout(request('/api/billing/checkout',{headers:auth}),res);
  assert.equal(res.status,409);
  assert.equal(state.createdCheckout,null);
});

test('portal only uses the Stripe customer associated with the verified account',async()=>{
  const state=setup({entitlement:{status:'cancelled',current_period_end:null,provider_customer_id:customerId}}),res=response();
  await state.handlers.portal(request('/api/billing/portal',{headers:auth}),res);
  assert.equal(res.status,200);
  assert.deepEqual(state.createdPortal,{customer:customerId,return_url:'https://app.battlegroundbuilder.com/'});
});

test('verified Stripe subscription webhook upserts entitlement using current Stripe state',async()=>{
  const state=setup(),body=JSON.stringify({id:'evt_bgb_test',object:'event',api_version:Stripe.API_VERSION,created:Math.floor(Date.now()/1000),data:{object:{id:subscriptionId}},livemode:false,pending_webhooks:1,request:{id:null,idempotency_key:null},type:'customer.subscription.updated'});
  const signature=state.api.webhooks.generateTestHeaderString({payload:body,secret:signingSecret}),res=response();
  await state.handlers.webhook(request('/api/billing/webhook',{body,headers:{'stripe-signature':signature}}),res);
  assert.equal(res.status,200);
  assert.equal(state.upserted.user_id,userId);
  assert.equal(state.upserted.provider,'stripe');
  assert.equal(state.upserted.status,'active');
  assert.equal(state.upserted.provider_subscription_id,subscriptionId);
});

test('invalid webhook signatures cannot update subscription entitlements',async()=>{
  const state=setup(),res=response();
  await state.handlers.webhook(request('/api/billing/webhook',{body:'{}',headers:{'stripe-signature':'t=1,v1=invalid'}}),res);
  assert.equal(res.status,400);
  assert.equal(state.upserted,null);
});

test('a subscription webhook for a deleted account is acknowledged, writes nothing and logs one structured line',async()=>{
  const logged=[];
  const state=setup({log:entry=>logged.push(entry),upsertResponse:()=>new Response(JSON.stringify({code:'23503',message:'insert or update on table "account_entitlements" violates foreign key constraint'}),{status:409})});
  const body=JSON.stringify({id:'evt_bgb_orphan',object:'event',api_version:Stripe.API_VERSION,created:Math.floor(Date.now()/1000),data:{object:{id:subscriptionId}},livemode:false,pending_webhooks:1,request:{id:null,idempotency_key:null},type:'customer.subscription.updated'});
  const signature=state.api.webhooks.generateTestHeaderString({payload:body,secret:signingSecret}),res=response();
  await state.handlers.webhook(request('/api/billing/webhook',{body,headers:{'stripe-signature':signature}}),res);
  assert.equal(res.status,200);
  assert.equal(JSON.parse(res.body).received,true);
  assert.equal(logged.length,1);
  assert.equal(logged[0].event,'billing-webhook-orphaned-subscription');
  assert.equal(logged[0].userId,userId);
  assert.equal(logged[0].subscriptionId,subscriptionId);
});

test('other entitlement write failures still return an error so Stripe retries',async()=>{
  const state=setup({upsertResponse:()=>new Response(JSON.stringify({code:'XX000'}),{status:500})});
  const body=JSON.stringify({id:'evt_bgb_fail',object:'event',api_version:Stripe.API_VERSION,created:Math.floor(Date.now()/1000),data:{object:{id:subscriptionId}},livemode:false,pending_webhooks:1,request:{id:null,idempotency_key:null},type:'customer.subscription.updated'});
  const signature=state.api.webhooks.generateTestHeaderString({payload:body,secret:signingSecret}),res=response();
  await state.handlers.webhook(request('/api/billing/webhook',{body,headers:{'stripe-signature':signature}}),res);
  assert.equal(res.status,500);
});

test('account deletion checks Stripe when its cached entitlement may be stale', async () => {
  const entitlement={status:'cancelled',provider_customer_id:customerId};
  const state=setup({entitlement});
  assert.equal(await state.handlers.deletionBlocked(userId),true);
  state.api.subscriptions.list=async function*(){yield {status:'canceled'};};
  assert.equal(await state.handlers.deletionBlocked(userId),false);
  state.api.checkout.sessions.list=async function*(){yield {mode:'subscription'};};
  assert.equal(await state.handlers.deletionBlocked(userId),true);
});

test('an account with no entitlement can be deleted without contacting Stripe', async () => {
  const state=setup();
  state.api.subscriptions.list=async function*(){throw new Error('unexpected Stripe request');};
  assert.equal(await state.handlers.deletionBlocked(userId),false);
});
