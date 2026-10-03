/** @param {DeleteResponse} res @param {number} status @param {string|null} message */
const reply = (res, status, message) => {
  if (res.writableEnded) return;
  res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'});
  res.end(JSON.stringify(message ? {error: message} : {ok: true}));
};

/** @typedef {{method?:string,headers:{authorization?:string}}} DeleteRequest */
/** @typedef {{writableEnded:boolean,writeHead:(status:number,headers:Record<string,string>)=>unknown,end:(body?:string)=>unknown}} DeleteResponse */

/** Delete only the authenticated caller through Supabase's Admin Auth API. */
/** @param {{url?:string,anonKey?:string,serviceRoleKey?:string,fetchImpl?:typeof fetch}} [options] */
export function createAccountDeleteHandler({
  url = process.env.VITE_SUPABASE_URL ?? '',
  anonKey = process.env.VITE_SUPABASE_ANON_KEY ?? '',
  serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  fetchImpl = fetch,
} = {}) {
  /** @param {DeleteRequest} req @param {DeleteResponse} res */
  return async function handleAccountDelete(req, res) {
    if (req.method !== 'POST') { reply(res, 405, 'Use POST for account deletion.'); return true; }
    if (!url || !anonKey || !serviceRoleKey) { reply(res, 503, 'Account deletion is not configured. Contact support.'); return true; }
    const authorization = req.headers.authorization ?? '';
    const match = /^Bearer ([\x21-\x7e]{20,8192})$/.exec(authorization);
    if (!match) { reply(res, 401, 'Sign in again before deleting this account.'); return true; }

    let base;
    try { base = new URL(url).origin; } catch { reply(res, 503, 'Account service is misconfigured.'); return true; }
    try {
      const identity = await fetchImpl(`${base}/auth/v1/user`, {
        headers: {apikey: anonKey, Authorization: `Bearer ${match[1]}`},
        signal: AbortSignal.timeout(8_000),
      });
      if (!identity.ok) { reply(res, 401, 'Sign in again before deleting this account.'); return true; }
      const user = /** @type {{id?:unknown}} */ (await identity.json());
      if (typeof user?.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(user.id)) { reply(res, 401, 'Could not verify this account.'); return true; }
      const deleted = await fetchImpl(`${base}/auth/v1/admin/users/${encodeURIComponent(user.id)}`, {
        method: 'DELETE',
        headers: {apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}`},
        signal: AbortSignal.timeout(8_000),
      });
      if (!deleted.ok) { reply(res, 502, 'The account could not be deleted. Contact support if this continues.'); return true; }
      reply(res, 200, null);
    } catch {
      reply(res, 502, 'The account service could not be reached. Your account was not confirmed deleted.');
    }
    return true;
  };
}
