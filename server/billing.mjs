// @ts-check
import Stripe from 'stripe';

const MAX_WEBHOOK_BYTES = 1_000_000;
const SUBSCRIPTION_EVENTS = new Set([
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'customer.subscription.paused',
  'customer.subscription.resumed',
]);

/** @param {{writeHead:(status:number,headers:Record<string,string>)=>unknown,end:(body?:string)=>unknown,writableEnded:boolean}} res @param {number} status @param {Record<string,unknown>} body */
function json(res, status, body) {
  if (res.writableEnded) return;
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(body));
}

/** @param {{headers:Record<string,string|string[]|undefined>}} req */
function bearer(req) {
  const header = req.headers.authorization;
  const value = Array.isArray(header) ? header[0] : header;
  const match = /^Bearer ([\x21-\x7e]{20,8192})$/.exec(value ?? '');
  return match?.[1] ?? '';
}

/** @param {AsyncIterable<Buffer|string>} req */
async function rawBody(req) {
  /** @type {Buffer[]} */ const chunks = [];
  let size = 0;
  for await (const part of req) {
    const chunk = Buffer.isBuffer(part) ? part : Buffer.from(part);
    size += chunk.length;
    if (size > MAX_WEBHOOK_BYTES) throw new Error('PAYLOAD_TOO_LARGE');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/** @param {string} value */
function validBaseUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost','127.0.0.1'].includes(url.hostname));
  } catch { return false; }
}

/**
 * Stripe checkout, customer portal, and subscription-entitlement webhooks.
 * All client-facing prices are selected server-side; entitlement writes only
 * happen after verifying the Stripe signature and fetching the current Stripe
 * subscription state.
 * @param {{secretKey?:string,priceId?:string,webhookSecret?:string,appUrl?:string,supabaseUrl?:string,anonKey?:string,serviceRoleKey?:string,fetchImpl?:typeof fetch,stripeClient?:Stripe,log?:(entry:Record<string,unknown>)=>void}} [options]
 */
export function createBillingHandlers(options = {}) {
  const secretKey = options.secretKey ?? process.env.STRIPE_SECRET_KEY ?? '';
  const priceId = options.priceId ?? process.env.STRIPE_PRICE_ID ?? '';
  const webhookSecret = options.webhookSecret ?? process.env.STRIPE_WEBHOOK_SECRET ?? '';
  const appUrl = (options.appUrl ?? process.env.PUBLIC_APP_URL ?? '').replace(/\/$/, '');
  const supabaseUrl = (options.supabaseUrl ?? process.env.VITE_SUPABASE_URL ?? '').replace(/\/$/, '');
  const anonKey = options.anonKey ?? process.env.VITE_SUPABASE_ANON_KEY ?? '';
  const serviceRoleKey = options.serviceRoleKey ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
  const fetchImpl = options.fetchImpl ?? fetch;
  const log = options.log ?? (entry => process.stdout.write(`${JSON.stringify({time:new Date().toISOString(),...entry})}\n`));
  const mode = /^(?:sk|rk)_(test|live)_/.exec(secretKey)?.[1] ?? '';
  const stripe = options.stripeClient ?? (secretKey ? new Stripe(secretKey, {maxNetworkRetries:2,timeout:10_000}) : null);

  function configured({webhook = false} = {}) {
    if (!stripe || !mode || !priceId || !validBaseUrl(appUrl) || !supabaseUrl || !anonKey || !serviceRoleKey || (webhook && !webhookSecret)) {
      throw Object.assign(new Error('Subscription checkout is not fully configured on this server.'), {status:503});
    }
  }

  /** @param {{webhook?:boolean}} [options] */
  function requireStripe(options = {}) {
    configured(options);
    if (!stripe) throw Object.assign(new Error('Subscription checkout is not configured.'),{status:503});
    return stripe;
  }

  /** @param {unknown} error */
  function errorStatus(error) {
    if (error && typeof error === 'object' && 'status' in error && typeof error.status === 'number') return error.status;
    return 502;
  }

  /** @param {unknown} error */
  function errorMessage(error) { return error instanceof Error ? error.message : 'The request could not be completed.'; }

  /**
   * @param {string} userId @param {Record<string,unknown>} values
   * @returns {Promise<'saved'|'no-such-user'>} `no-such-user` when the foreign key to auth.users fails (Postgres 23503): the account was deleted.
   */
  async function upsertEntitlement(userId, values) {
    const response = await fetchImpl(`${supabaseUrl}/rest/v1/account_entitlements?on_conflict=user_id`, {
      method:'POST',
      headers:{apikey:serviceRoleKey,Authorization:`Bearer ${serviceRoleKey}`,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},
      body:JSON.stringify({user_id:userId,provider:'stripe',...values,updated_at:new Date().toISOString()}),
      signal:AbortSignal.timeout(8_000),
    });
    if (response.ok) return 'saved';
    const detail = /** @type {{code?:unknown}|null} */ (await response.json().catch(() => null));
    if (detail?.code === '23503') return 'no-such-user';
    throw new Error('Could not update the account subscription record.');
  }

  /** @param {string} token */
  async function authenticatedUser(token) {
    if (!token || !supabaseUrl || !anonKey) throw Object.assign(new Error('Sign in to manage a subscription.'),{status:401});
    const response = await fetchImpl(`${supabaseUrl}/auth/v1/user`,{headers:{apikey:anonKey,Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(8_000)});
    if (!response.ok) throw Object.assign(new Error('Sign in again to manage a subscription.'),{status:401});
    const user = /** @type {{id?:unknown,email?:unknown}} */ (await response.json());
    if (typeof user.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(user.id)) throw Object.assign(new Error('The signed-in account could not be verified.'),{status:401});
    return {id:user.id,email:typeof user.email === 'string' ? user.email : ''};
  }

  /** @param {string} userId */
  async function entitlementForUser(userId) {
    const url = `${supabaseUrl}/rest/v1/account_entitlements?select=status,provider_customer_id,provider_subscription_id,current_period_end&user_id=eq.${encodeURIComponent(userId)}&limit=1`;
    const response = await fetchImpl(url,{headers:{apikey:serviceRoleKey,Authorization:`Bearer ${serviceRoleKey}`},signal:AbortSignal.timeout(8_000)});
    if (!response.ok) throw new Error('Could not check the current subscription.');
    const rows = /** @type {Array<{status?:string,provider_customer_id?:string|null,provider_subscription_id?:string|null,current_period_end?:string|null}>} */ (await response.json());
    if (!Array.isArray(rows)) throw new Error('Invalid subscription response.');
    return rows[0] ?? null;
  }

  /** @param {{method?:string,headers:Record<string,string|string[]|undefined>}} req @param {Parameters<typeof json>[0]} res */
  async function checkout(req,res) {
    if (req.method !== 'POST') { json(res,405,{error:'Use POST to start checkout.'}); return true; }
    try {
      const api = requireStripe();
      const user = await authenticatedUser(bearer(req));
      const current = await entitlementForUser(user.id);
      if (current?.status === 'active' && (!current.current_period_end || Date.parse(current.current_period_end) > Date.now())) {
        json(res,409,{error:'This account already has an active subscription. Use Manage subscription instead.'}); return true;
      }
      const price = await api.prices.retrieve(priceId);
      if (!price.active || price.livemode !== (mode === 'live') || price.unit_amount !== 599 || price.currency !== 'usd' || price.recurring?.interval !== 'month') {
        json(res,503,{error:'The configured BGB monthly price is unavailable or does not match the expected $5.99 USD monthly plan.'}); return true;
      }
      const metadata = {bgb_user_id:user.id};
      const session = await api.checkout.sessions.create({
        mode:'subscription',
        line_items:[{price:price.id,quantity:1}],
        ...(current?.provider_customer_id ? {customer:current.provider_customer_id} : {customer_email:user.email || undefined}),
        client_reference_id:user.id,
        metadata,
        subscription_data:{metadata},
        success_url:`${appUrl}/?billing=success`,
        cancel_url:`${appUrl}/?billing=cancelled`,
      },{idempotencyKey:`bgb-subscription-checkout-${user.id}-${Math.floor(Date.now()/60_000)}`});
      if (!session.url) throw new Error('Stripe did not return a checkout address.');
      json(res,200,{url:session.url});
    } catch (error) {
      const status = errorStatus(error);
      json(res,status,{error:status < 500 || status === 503 ? errorMessage(error) : 'Could not start secure checkout. Please try again.'});
    }
    return true;
  }

  /** @param {string} subscriptionId */
  async function syncSubscription(subscriptionId) {
    const api = requireStripe({webhook:true});
    const subscription = /** @type {{id:string,status:string,customer:string|{id:string}|null,metadata?:Record<string,string>,items:{data:Array<{current_period_end?:number}>}}} */ (await api.subscriptions.retrieve(subscriptionId));
    const customerId = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer?.id;
    const userId = subscription.metadata?.bgb_user_id;
    if (typeof userId !== 'string' || !/^[0-9a-f-]{36}$/i.test(userId)) throw new Error('Stripe subscription has no valid account mapping.');
    const periodEndEpoch = subscription.items.data[0]?.current_period_end;
    const end = typeof periodEndEpoch === 'number' ? new Date(periodEndEpoch*1000) : null;
    const periodEnd = end && Number.isFinite(end.getTime()) ? end.toISOString() : null;
    const stillCurrent = periodEnd !== null && Date.parse(periodEnd) > Date.now();
    const status = (subscription.status === 'active' || subscription.status === 'trialing') && stillCurrent
      ? 'active'
      : ['past_due','unpaid'].includes(subscription.status) ? 'past_due'
      : subscription.status === 'canceled' ? 'cancelled'
      : 'inactive';
    const outcome = await upsertEntitlement(userId,{status,provider_customer_id:customerId ?? null,provider_subscription_id:subscription.id,current_period_end:periodEnd});
    // The account was deleted after subscribing. Retrying can never succeed, so acknowledge the event and write nothing.
    if (outcome === 'no-such-user') log({event:'billing-webhook-orphaned-subscription',reason:'mapped user no longer exists',userId,subscriptionId:subscription.id,customerId:customerId ?? null,stripeStatus:subscription.status});
  }

  /** @param {{method?:string,headers:Record<string,string|string[]|undefined>}&AsyncIterable<Buffer|string>} req @param {Parameters<typeof json>[0]} res */
  async function webhook(req,res) {
    if (req.method !== 'POST') { json(res,405,{error:'Use POST for Stripe events.'}); return true; }
    try {
      const api = requireStripe({webhook:true});
      const raw = await rawBody(req);
      const header = req.headers['stripe-signature'];
      const signature = Array.isArray(header) ? header[0] : header;
      if (!signature) { json(res,400,{error:'Missing Stripe signature.'}); return true; }
      const event = api.webhooks.constructEvent(raw,signature,webhookSecret);
      if (event.livemode !== (mode === 'live')) { json(res,400,{error:'Stripe event mode does not match this server.'}); return true; }
      if (SUBSCRIPTION_EVENTS.has(event.type)) {
        await syncSubscription(/** @type {{id:string}} */ (event.data.object).id);
      } else if (event.type === 'checkout.session.completed') {
        const session = event.data.object;
        const subscriptionId = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id;
        if (subscriptionId) await syncSubscription(subscriptionId);
      }
      json(res,200,{received:true});
    } catch (error) {
      if (error instanceof Error && error.message === 'PAYLOAD_TOO_LARGE') { json(res,413,{error:'Webhook payload is too large.'}); return true; }
      const isSignatureError = error && typeof error === 'object' && 'type' in error && error.type === 'StripeSignatureVerificationError';
      const status = isSignatureError ? 400 : errorStatus(error) === 502 ? 500 : errorStatus(error);
      json(res,status,{error:status === 400 ? 'Stripe signature could not be verified.' : 'Stripe event could not be processed.'});
    }
    return true;
  }

  /** @param {{method?:string,headers:Record<string,string|string[]|undefined>}} req @param {Parameters<typeof json>[0]} res */
  async function portal(req,res) {
    if (req.method !== 'POST') { json(res,405,{error:'Use POST to manage a subscription.'}); return true; }
    try {
      const api = requireStripe();
      const user = await authenticatedUser(bearer(req));
      const current = await entitlementForUser(user.id);
      if (!current?.provider_customer_id) { json(res,404,{error:'No billing account is linked to this user yet.'}); return true; }
      const session = await api.billingPortal.sessions.create({customer:current.provider_customer_id,return_url:`${appUrl}/`});
      json(res,200,{url:session.url});
    } catch (error) {
      const status = errorStatus(error);
      json(res,status,{error:status < 500 || status === 503 ? errorMessage(error) : 'Could not open subscription management. Please try again.'});
    }
    return true;
  }

  /** @param {string} userId */
  async function deletionBlocked(userId) {
    const current = await entitlementForUser(userId);
    if (!current) return false;
    const {provider_customer_id: customer, provider_subscription_id: subscriptionId, status} = current;
    if (!customer && !subscriptionId) return status === 'active' || status === 'past_due';
    if (!stripe || !mode) throw new Error('Billing verification is unavailable.');
    const ended = (/** @type {Stripe.Subscription} */ subscription) =>
      subscription.status === 'canceled' || subscription.status === 'incomplete_expired';
    if (!customer && subscriptionId) return !ended(await stripe.subscriptions.retrieve(subscriptionId));
    if (customer) {
      for await (const subscription of stripe.subscriptions.list({customer, status:'all', limit:100})) {
        if (!ended(subscription)) return true;
      }
      for await (const session of stripe.checkout.sessions.list({customer, status:'open', limit:100})) {
        if (session.mode === 'subscription') return true;
      }
    }
    return false;
  }

  return {checkout,webhook,portal,deletionBlocked};
}
