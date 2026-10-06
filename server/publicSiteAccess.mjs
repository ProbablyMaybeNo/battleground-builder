const PUBLIC_SITE_HOSTS = new Set(['battlegroundbuilder.com', 'www.battlegroundbuilder.com']);

const PUBLIC_PAGES = new Map([
  ['/', 'index.html'],
  ['/welcome', 'index.html'],
  ['/privacy', 'privacy.html'],
  ['/terms', 'terms.html'],
]);
const PUBLIC_ASSETS = new Set([
  '/landing/site.css',
  '/landing/board-editor.png',
  '/landing/mechanics-lab.png',
  '/landing/battle-setup.png',
]);

/** Return the static marketing page for a public path, if one exists. */
/** @param {string} path */
export function publicSitePage(path) {
  const normalized = path.replace(/\/+$/, '') || '/';
  return PUBLIC_PAGES.get(normalized) ?? null;
}

/**
 * Only the marketing domain may bypass staging Basic Auth, and only for
 * read-only public pages and their isolated /landing/ assets. App/API paths
 * and the app subdomain remain protected.
 * @param {string | undefined} hostHeader
 * @param {string} path
 * @param {string} [method]
 */
export function isPublicSiteRequest(hostHeader, path, method = 'GET') {
  if (!['GET', 'HEAD'].includes(method)) return false;
  const hostname = String(hostHeader ?? '').split(':')[0].replace(/\.$/, '').toLowerCase();
  if (!PUBLIC_SITE_HOSTS.has(hostname)) return false;
  const normalized = path.replace(/\/+$/, '') || '/';
  return PUBLIC_PAGES.has(normalized) || PUBLIC_ASSETS.has(normalized);
}
