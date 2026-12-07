import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccountDeleteHandler} from './accountDelete.mjs';

/** @param {Omit<Parameters<typeof createAccountDeleteHandler>[0], 'deletionBlocked'>} options */
const withoutSubscription = options => createAccountDeleteHandler({...options, deletionBlocked: async () => false});

/** @returns {{status:number,headers:Record<string,string>,body:string,writableEnded:boolean,writeHead:(status:number,headers:Record<string,string>)=>void,end:(body?:string)=>void}} */
function response() {
  return {
    status: 0, headers: {}, body: '', writableEnded: false,
    writeHead(status, headers) { this.status = status; this.headers = headers; },
    end(body = '') { this.body = body; this.writableEnded = true; },
  };
}

test('account deletion requires a bearer token and never contacts Supabase without one', async () => {
  let calls = 0;
  const handle = withoutSubscription({url:'https://project.supabase.co',anonKey:'public',serviceRoleKey:'server-only',fetchImpl:async()=>{calls++;throw Error('unexpected');}});
  const res = response();
  await handle({method:'POST',headers:{}},res);
  assert.equal(res.status,401);
  assert.equal(calls,0);
});

test('account deletion verifies the token and deletes only its verified user id', async () => {
  /** @type {Array<{url:string,options:RequestInit}>} */
  const calls = [];
  const handle = withoutSubscription({url:'https://project.supabase.co/path',anonKey:'public-key',serviceRoleKey:'secret-service-key',fetchImpl:async(input,options)=>{
    const url=String(input); const request=options??{};
    calls.push({url,options:request});
    if (url.endsWith('/auth/v1/user')) return new Response(JSON.stringify({id:'12345678-1234-1234-1234-123456789abc',email:'private@example.test'}),{status:200});
    if (url.endsWith('/storage/v1/object/list/account-workspaces')) return new Response('[]',{status:200});
    return new Response(null,{status:204});
  }});
  const res = response();
  await handle({method:'POST',headers:{authorization:`Bearer ${'x'.repeat(24)}`}},res);
  assert.equal(res.status,200);
  assert.equal(JSON.parse(res.body).ok,true);
  assert.equal(calls.length,4);
  assert.equal(calls[0].url,'https://project.supabase.co/auth/v1/user');
  const verifyCall = calls[0];
  const listCall = calls[1];
  const deleteCall = calls[2];
  if (!verifyCall || !listCall || !deleteCall) throw Error('expected token verification, storage inspection, and account deletion calls');
  assert.equal((/** @type {Record<string,string>} */ (verifyCall.options.headers)).apikey,'public-key');
  assert.equal(listCall.url,'https://project.supabase.co/storage/v1/object/list/account-workspaces');
  assert.deepEqual(JSON.parse(String(listCall.options.body)),{prefix:'12345678-1234-1234-1234-123456789abc',limit:1000,offset:0});
  assert.equal(deleteCall.url,'https://project.supabase.co/auth/v1/admin/users/12345678-1234-1234-1234-123456789abc');
  assert.equal((/** @type {Record<string,string>} */ (deleteCall.options.headers)).apikey,'secret-service-key');
  assert.equal(JSON.stringify(res.body).includes('private@example.test'),false);
});

test('account deletion rejects an unverified identity and never calls the admin endpoint', async () => {
  let calls = 0;
  const handle = withoutSubscription({url:'https://project.supabase.co',anonKey:'public',serviceRoleKey:'secret',fetchImpl:async()=>{calls++;return new Response(JSON.stringify({message:'bad token'}),{status:401});}});
  const res = response();
  await handle({method:'POST',headers:{authorization:`Bearer ${'t'.repeat(24)}`}},res);
  assert.equal(res.status,401);
  assert.equal(calls,1);
});

test('account deletion refuses to run when server-only configuration is missing', async () => {
  let calls = 0;
  const handle = withoutSubscription({url:'https://project.supabase.co',anonKey:'public',serviceRoleKey:'',fetchImpl:async()=>{calls++;return new Response(null,{status:200});}});
  const res = response();
  await handle({method:'POST',headers:{authorization:`Bearer ${'t'.repeat(24)}`}},res);
  assert.equal(res.status,503);
  assert.equal(calls,0);
});

const USER_ID = '12345678-1234-1234-1234-123456789abc';

/**
 * Fake Supabase: one folder of two objects under the user. Removed objects
 * stop being listed. `lateObject` appears only from the second listing on.
 * @param {{failRemoval?:boolean,throwOnRemovalCall?:number,lateObject?:boolean,failSecondList?:boolean}} [opts]
 */
function supabaseWith({failRemoval = false, throwOnRemovalCall = 0, lateObject = false, failSecondList = false} = {}) {
  /** @type {string[]} */ const events = [];
  /** @type {Set<string>} */ const removed = new Set();
  let userDeleted = false, removalCalls = 0;
  const fetchImpl = async (/** @type {any} */ input, /** @type {RequestInit} */ options = {}) => {
    const url = String(input);
    if (url.endsWith('/auth/v1/user')) return new Response(JSON.stringify({id: USER_ID}), {status: 200});
    if (url.endsWith('/storage/v1/object/list/account-workspaces')) {
      if (userDeleted && failSecondList) return new Response('boom', {status: 500});
      const {prefix} = JSON.parse(String(options.body));
      const live = (/** @type {string} */ n) => !removed.has(`${prefix}/${n}`);
      if (prefix === USER_ID) {
        const list = [{name: 'a.json', id: '1'}, {name: 'sub', id: null}].filter(e => e.id === null || live(e.name));
        if (lateObject && userDeleted && live('late.json')) list.push({name: 'late.json', id: '3'});
        return new Response(JSON.stringify(list), {status: 200});
      }
      return new Response(JSON.stringify([{name: 'b.json', id: '2'}].filter(e => live(e.name))), {status: 200});
    }
    if (url.endsWith('/storage/v1/object/account-workspaces') && options.method === 'DELETE') {
      const prefixes = JSON.parse(String(options.body)).prefixes;
      events.push(`storage:${prefixes.join(',')}`);
      removalCalls++;
      if (removalCalls === throwOnRemovalCall) throw Error('timeout');
      if (failRemoval) return new Response('boom', {status: 500});
      for (const p of prefixes) removed.add(p);
      return new Response('[]', {status: 200});
    }
    if (url.includes('/auth/v1/admin/users/')) { events.push('user'); userDeleted = true; return new Response(null, {status: 204}); }
    throw Error(`unexpected ${url}`);
  };
  return {events, handle: withoutSubscription({url: 'https://project.supabase.co', anonKey: 'public', serviceRoleKey: 'secret', fetchImpl})};
}

const AUTH = {method: 'POST', headers: {authorization: `Bearer ${'x'.repeat(24)}`}};

test('account deletion leaves the account in place when storage removal fails', async () => {
  const {events, handle} = supabaseWith({failRemoval: true});
  const res = response();
  await handle(AUTH, res);
  assert.equal(res.status, 502);
  assert.equal(events.includes('user'), false, 'the auth user must not be deleted');
  assert.match(JSON.parse(res.body).error, /account still exists/i);
});

test('account deletion removes every listed object, then the user, then sweeps once more', async () => {
  const {events, handle} = supabaseWith();
  const res = response();
  await handle(AUTH, res);
  assert.equal(res.status, 200);
  assert.deepEqual(events, [`storage:${USER_ID}/a.json,${USER_ID}/sub/b.json`, 'user']);
});

test('an object saved after the first listing is removed by the final sweep', async () => {
  const {events, handle} = supabaseWith({lateObject: true});
  const res = response();
  await handle(AUTH, res);
  assert.equal(res.status, 200);
  assert.deepEqual(events, [`storage:${USER_ID}/a.json,${USER_ID}/sub/b.json`, 'user', `storage:${USER_ID}/late.json`]);
});

test('a failed final sweep logs the user id and prefix and still returns 200', async () => {
  const {handle} = supabaseWith({failSecondList: true});
  /** @type {unknown[][]} */ const logged = [];
  const original = console.error;
  console.error = (...args) => { logged.push(args); };
  const res = response();
  try { await handle(AUTH, res); } finally { console.error = original; }
  assert.equal(res.status, 200);
  assert.equal(logged.length, 1);
  const line = JSON.parse(String(logged[0]?.[0]));
  assert.equal(line.userId, USER_ID);
  assert.equal(line.prefix, `account-workspaces/${USER_ID}`);
});

test('a throw on a later storage batch reports partial deletion truthfully', async () => {
  // Two removal batches need >1000 objects; use a fake that lists 1001 files.
  /** @type {string[]} */ const events = [];
  let removalCalls = 0;
  const files = Array.from({length: 999}, (_, i) => ({name: `f${i}.json`, id: String(i)}));
  const fetchImpl = async (/** @type {any} */ input, /** @type {RequestInit} */ options = {}) => {
    const url = String(input);
    if (url.endsWith('/auth/v1/user')) return new Response(JSON.stringify({id: USER_ID}), {status: 200});
    if (url.endsWith('/storage/v1/object/list/account-workspaces')) {
      const {prefix} = JSON.parse(String(options.body));
      if (prefix === USER_ID) return new Response(JSON.stringify([...files.slice(0, 998), {name: 'sub', id: null}]), {status: 200});
      return new Response(JSON.stringify(Array.from({length: 5}, (_, i) => ({name: `g${i}.json`, id: `g${i}`}))), {status: 200});
    }
    if (url.endsWith('/storage/v1/object/account-workspaces') && options.method === 'DELETE') {
      removalCalls++;
      events.push('storage');
      if (removalCalls === 2) throw Error('timeout');
      return new Response('[]', {status: 200});
    }
    if (url.includes('/auth/v1/admin/users/')) { events.push('user'); return new Response(null, {status: 204}); }
    throw Error(`unexpected ${url}`);
  };
  const handle = withoutSubscription({url: 'https://project.supabase.co', anonKey: 'public', serviceRoleKey: 'secret', fetchImpl});
  const res = response();
  await handle(AUTH, res);
  assert.equal(res.status, 502);
  assert.equal(events.includes('user'), false);
  assert.match(JSON.parse(res.body).error, /some of your saved files were removed.*still exists or was not confirmed deleted/i);
});

test('a throw before anything was removed keeps the generic message', async () => {
  const {handle} = supabaseWith({throwOnRemovalCall: 1});
  const res = response();
  await handle(AUTH, res);
  assert.equal(res.status, 502);
  assert.match(JSON.parse(res.body).error, /not confirmed deleted/i);
  assert.doesNotMatch(JSON.parse(res.body).error, /were removed/i);
});

test('an unclosed subscription blocks account and file deletion', async () => {
  /** @type {string[]} */ const verifiedUsers = [];
  const handle = createAccountDeleteHandler({
    url:'https://project.supabase.co', anonKey:'public', serviceRoleKey:'secret',
    deletionBlocked:async userId => { verifiedUsers.push(userId); return true; },
    fetchImpl:async input => {
      assert.equal(String(input), 'https://project.supabase.co/auth/v1/user');
      return Response.json({id:USER_ID});
    },
  });
  const res = response();
  await handle(AUTH, res);
  assert.equal(res.status,409);
  assert.deepEqual(verifiedUsers,[USER_ID]);
  assert.match(JSON.parse(res.body).error,/Manage billing or cancel/);
});

test('billing verification failure leaves account data untouched', async () => {
  const handle = createAccountDeleteHandler({
    url:'https://project.supabase.co', anonKey:'public', serviceRoleKey:'secret',
    deletionBlocked:async () => { throw new Error('billing unavailable'); },
    fetchImpl:async input => {
      assert.equal(String(input), 'https://project.supabase.co/auth/v1/user');
      return Response.json({id:USER_ID});
    },
  });
  const res = response();
  await handle(AUTH, res);
  assert.equal(res.status,502);
  assert.match(JSON.parse(res.body).error,/cloud saves are still available/);
});
