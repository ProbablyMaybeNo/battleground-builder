// @ts-check
/**
 * The engine identity stamped into the client build.
 *
 * A saved simulation batch records the identity it was produced under and
 * refuses to resume on a different one, so this must be computed identically
 * on every platform: paths are normalised to forward slashes, line endings to
 * LF, and the file list is sorted before hashing.
 *
 * Scope note: the list deliberately still includes `server/`, so any change to
 * the request boundary also invalidates resumption. That is broader than
 * strictly necessary — transport code cannot change dice results — but it fails
 * safe. Narrowing it is tracked as a follow-up, not a launch change.
 */
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';

const SOURCE = /\.(ts|mjs|py)$/;

/** @param {string} dir @returns {string[]} */
export function engineFiles(dir) {
  return readdirSync(dir, {withFileTypes: true}).flatMap(entry =>
    entry.isDirectory()
      ? engineFiles(join(dir, entry.name))
      : SOURCE.test(entry.name) && !entry.name.includes('.test.') && !entry.name.startsWith('test_')
        ? [join(dir, entry.name)]
        : []);
}

export function engineHash() {
  const hash = createHash('sha256');
  const files = [...engineFiles('src/simulation'), ...engineFiles('simulation'), ...engineFiles('src/domain'), ...engineFiles('server'), 'package-lock.json'].sort();
  for (const path of files) {
    hash.update(path.replaceAll('\\', '/'));
    hash.update(readFileSync(path, 'utf8').replaceAll('\r\n', '\n'));
  }
  return hash.digest('hex');
}
