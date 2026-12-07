/** @param {DeleteResponse} res @param {number} status @param {string|null} message */
const reply = (res, status, message) => {
  if (res.writableEnded) return;
  res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'});
  res.end(JSON.stringify(message ? {error: message} : {ok: true}));
};

/** @typedef {{method?:string,headers:{authorization?:string}}} DeleteRequest */
/** @typedef {{writableEnded:boolean,writeHead:(status:number,headers:Record<string,string>)=>unknown,end:(body?:string)=>unknown}} DeleteResponse */

/** Delete only the authenticated caller through Supabase's Admin Auth API. */
/** @param {{url?:string,anonKey?:string,serviceRoleKey?:string,fetchImpl?:typeof fetch,deletionBlocked:(userId:string)=>Promise<boolean>}} options */
export function createAccountDeleteHandler({
  url = process.env.VITE_SUPABASE_URL ?? '',
  anonKey = process.env.VITE_SUPABASE_ANON_KEY ?? '',
  serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  fetchImpl = fetch,
  deletionBlocked,
}) {
  /** @param {DeleteRequest} req @param {DeleteResponse} res */
  return async function handleAccountDelete(req, res) {
    if (req.method !== 'POST') { reply(res, 405, 'Use POST for account deletion.'); return true; }
    if (!url || !anonKey || !serviceRoleKey) { reply(res, 503, 'Account deletion is not configured. Contact support.'); return true; }
    const authorization = req.headers.authorization ?? '';
    const match = /^Bearer ([\x21-\x7e]{20,8192})$/.exec(authorization);
    if (!match) { reply(res, 401, 'Sign in again before deleting this account.'); return true; }

    let base;
    try { base = new URL(url).origin; } catch { reply(res, 503, 'Account service is misconfigured.'); return true; }
    const adminHeaders={apikey:serviceRoleKey,Authorization:`Bearer ${serviceRoleKey}`,'Content-Type':'application/json'};
    let removedCount=0;
    /** @param {string[]} batch */
    const removeBatch=async(batch)=>{
      const r=await fetchImpl(`${base}/storage/v1/object/account-workspaces`,{method:'DELETE',headers:adminHeaders,body:JSON.stringify({prefixes:batch}),signal:AbortSignal.timeout(8_000)});
      if(r.ok)removedCount+=batch.length;
      return r;
    };
    /** @param {string} userId @returns {Promise<{error:string,objects:string[]}|{error:null,objects:string[]}>} */
    const listObjects=async(userId)=>{
      /** @type {string[]} */ const objects=[];
      const folders=[userId];
      while(folders.length){
        const prefix=folders.shift();
        const listed=await fetchImpl(`${base}/storage/v1/object/list/account-workspaces`,{method:'POST',headers:adminHeaders,body:JSON.stringify({prefix,limit:1000,offset:0}),signal:AbortSignal.timeout(8_000)});
        if(!listed.ok)return {error:'Could not verify all saved files before account deletion. No account data was deleted.',objects};
        const entries=/** @type {Array<{name?:unknown,id?:unknown}>} */ (await listed.json());
        if(!Array.isArray(entries))return {error:'Could not verify saved files before account deletion. No account data was deleted.',objects};
        for(const entry of entries){
          if(typeof entry?.name!=='string'||entry.name.includes('/')||entry.name==='.'||entry.name==='..')continue;
          const path=`${prefix}/${entry.name}`;
          if(entry.id===null||entry.id===undefined)folders.push(path);else objects.push(path);
        }
        if(entries.length===1000)return {error:'This account has too many saved files for safe self-service deletion. Contact support.',objects};
      }
      return {error:null,objects};
    };
    try {
      const identity = await fetchImpl(`${base}/auth/v1/user`, {
        headers: {apikey: anonKey, Authorization: `Bearer ${match[1]}`},
        signal: AbortSignal.timeout(8_000),
      });
      if (!identity.ok) { reply(res, 401, 'Sign in again before deleting this account.'); return true; }
      const user = /** @type {{id?:unknown}} */ (await identity.json());
      if (typeof user?.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(user.id)) { reply(res, 401, 'Could not verify this account.'); return true; }
      // Discover every nested private object first. If listing fails, do not
      // delete the account while leaving a partial, inaccessible data trail.
      try {
        if (await deletionBlocked(user.id)) {
          reply(res,409,'Account deletion is available after your subscription ends or your open checkout expires. Use Manage billing or cancel in Account.');
          return true;
        }
      } catch {
        reply(res,502,'Billing status could not be verified. Your account and cloud saves are still available. Try again later.');
        return true;
      }
      const found=await listObjects(user.id);
      if(found.error){reply(res,502,found.error);return true;}
      const objects=found.objects;
      // Remove the files first and the account last, so a storage failure leaves
      // an account the user can still sign in to and retry, never orphaned files.
      for(let start=0;start<objects.length;start+=1000){
        const batch=objects.slice(start,start+1000);
        const removed=await removeBatch(batch);
        if(!removed.ok){
          reply(res,502,removedCount
            ?'Some of your saved files were removed, but others could not be. Your account still exists. Try again, or contact support if this continues.'
            :'Your saved files could not be removed. Your account still exists and nothing was deleted. Try again, or contact support if this continues.');
          return true;
        }
      }
      const deleted = await fetchImpl(`${base}/auth/v1/admin/users/${encodeURIComponent(user.id)}`, {
        method: 'DELETE',
        headers: {apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}`},
        signal: AbortSignal.timeout(8_000),
      });
      if (!deleted.ok) { reply(res, 502, removedCount?'Your saved files were removed, but the account itself could not be deleted. Try again, or contact support if this continues.':'The account could not be deleted. Contact support if this continues.'); return true; }
      // Files saved after the first listing (e.g. an autosave from another
      // session) would survive. The account is already gone, so a failure here
      // is logged for support and the deletion still reports success.
      try {
        const late=await listObjects(user.id);
        if(late.error)throw Error(late.error);
        for(let start=0;start<late.objects.length;start+=1000){
          const removed=await removeBatch(late.objects.slice(start,start+1000));
          if(!removed.ok)throw Error(`storage removal returned ${removed.status}`);
        }
      } catch {
        console.error(JSON.stringify({event:'account_delete_storage_sweep_failed',userId:user.id,prefix:`account-workspaces/${user.id}`}));
      }
      reply(res, 200, null);
    } catch {
      reply(res, 502, removedCount
        ?'Some of your saved files were removed, but the request did not finish. Your account still exists or was not confirmed deleted. Try again, or contact support if this continues.'
        :'The account service could not be reached. Your account was not confirmed deleted.');
    }
    return true;
  };
}
