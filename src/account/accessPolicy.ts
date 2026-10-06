const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

/** Keep local development/demo workflows open; require accounts on deployed app hosts. */
export function requiresWorkspaceAccount(hostname: string, production: boolean): boolean {
  return production && !LOCAL_HOSTS.has(hostname.toLowerCase());
}
