// @ts-check
/**
 * Post-build: stamp the build identity into dist and precompress text assets.
 *
 * Compressing at build time keeps the request path cheap — the server streams a
 * ready-made file instead of spending CPU that the simulation queue needs.
 */
import {createReadStream, createWriteStream} from 'node:fs';
import {readdir, rm, stat, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pipeline} from 'node:stream/promises';
import {constants, createBrotliCompress, createGzip} from 'node:zlib';
import {engineHash} from '../server/engineIdentity.mjs';
import {buildIdentity} from '../server/buildIdentity.mjs';

const DIST = 'dist';
const COMPRESSIBLE = new Set(['.js', '.mjs', '.css', '.html', '.json', '.svg', '.txt', '.map', '.webmanifest']);
const MIN_BYTES = 1024;

/** @param {string} dir @returns {Promise<string[]>} */
async function walk(dir) {
  const entries = await readdir(dir, {withFileTypes: true});
  const found = await Promise.all(entries.map(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : Promise.resolve([path]);
  }));
  return found.flat();
}

const identity = buildIdentity(engineHash());
await writeFile(join(DIST, 'build-info.json'), `${JSON.stringify(identity, null, 2)}\n`);

const files = (await walk(DIST)).filter(path => !path.endsWith('.gz') && !path.endsWith('.br'));
let compressed = 0;
for (const path of files) {
  const extension = path.slice(path.lastIndexOf('.'));
  if (!COMPRESSIBLE.has(extension)) continue;
  const info = await stat(path);
  if (info.size < MIN_BYTES) continue;
  await pipeline(createReadStream(path), createGzip({level: 9}), createWriteStream(`${path}.gz`));
  await pipeline(createReadStream(path), createBrotliCompress({params: {[constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: info.size}}), createWriteStream(`${path}.br`));
  // A compressed copy that is not smaller is pure overhead.
  for (const variant of [`${path}.gz`, `${path}.br`]) {
    if ((await stat(variant)).size >= info.size) await rm(variant);
  }
  compressed += 1;
}

process.stdout.write(`build-info ${identity.buildId} (engine ${identity.engineHash.slice(0, 12)}) · precompressed ${compressed} files\n`);
