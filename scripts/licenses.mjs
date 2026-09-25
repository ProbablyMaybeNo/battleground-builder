// @ts-check
/**
 * Collect the licence of every package that actually reaches the browser, and
 * write the notices the app must ship.
 *
 * The bundled webfont is under SIL OFL-1.1, which requires the notice to travel
 * with the software, so this file is not optional paperwork: it is served at
 * /licenses.txt and linked from the app.
 */
import {readFile, readdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

/** @type {string[]} */
const LICENCE_FILES = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'LICENCE', 'LICENCE.md', 'licence', 'license', 'LICENSE-MIT', 'COPYING'];

/** @param {string} name */
async function packageInfo(name) {
  const dir = join('node_modules', name);
  try {
    const manifest = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'));
    let text = '';
    const entries = await readdir(dir).catch(() => /** @type {string[]} */ ([]));
    const match = LICENCE_FILES.find(file => entries.includes(file));
    if (match) text = await readFile(join(dir, match), 'utf8').catch(() => '');
    return {
      name,
      version: manifest.version ?? 'unknown',
      license: manifest.license ?? manifest.licenses?.[0]?.type ?? 'UNDECLARED',
      homepage: manifest.homepage ?? manifest.repository?.url ?? '',
      dependencies: Object.keys(manifest.dependencies ?? {}),
      text: text.trim(),
    };
  } catch {
    return null;
  }
}

/** Walk the production dependency graph; devDependencies never reach a user. */
async function productionPackages() {
  const root = JSON.parse(await readFile('package.json', 'utf8'));
  const seen = new Map();
  const queue = Object.keys(root.dependencies ?? {});
  while (queue.length) {
    const name = queue.shift();
    if (!name || seen.has(name)) continue;
    const info = await packageInfo(name);
    if (!info) continue;
    seen.set(name, info);
    queue.push(...info.dependencies);
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}

const packages = await productionPackages();
const undeclared = packages.filter(p => p.license === 'UNDECLARED');

const header = `Battleground Builder — third-party licences
===========================================

This file lists every third-party package whose code or assets are included in
the application delivered to your browser. Development-only tooling is not
listed because it is not distributed.

Generated from package-lock.json at build time. ${packages.length} packages.

`;

const fontNotice = `-------------------------------------------------------------------------------
JetBrains Mono (bundled webfont)
-------------------------------------------------------------------------------
The interface is set in JetBrains Mono, supplied by the @fontsource/jetbrains-mono
package and served from this application's own domain. It is licensed under the
SIL Open Font License 1.1, which requires this notice to accompany the font.

`;

const body = packages.map(p => {
  const heading = `-------------------------------------------------------------------------------
${p.name} ${p.version}
Licence: ${p.license}${p.homepage ? `\nSource: ${p.homepage}` : ''}
-------------------------------------------------------------------------------`;
  return `${heading}\n${p.text || '(no licence text file was included in the package)'}\n`;
}).join('\n');

await writeFile(join('dist', 'licenses.txt'), `${header}${fontNotice}${body}`);

/** @type {Record<string,number>} */
const summary = {};
for (const p of packages) summary[p.license] = (summary[p.license] ?? 0) + 1;
await writeFile(join('dist', 'licenses.json'), `${JSON.stringify({generatedAt: new Date().toISOString(), count: packages.length, summary, packages: packages.map(({text, dependencies, ...rest}) => rest)}, null, 2)}\n`);

process.stdout.write(`licences: ${packages.length} production packages (${Object.entries(summary).map(([k, v]) => `${k}:${v}`).join(', ')})\n`);
if (undeclared.length) {
  process.stdout.write(`  NOTE: no licence field declared by: ${undeclared.map(p => p.name).join(', ')}\n`);
}
