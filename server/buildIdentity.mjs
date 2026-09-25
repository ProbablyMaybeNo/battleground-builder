// @ts-check
/**
 * Build identity for support and for the stale-tab check.
 *
 * `buildId` is baked into the client bundle and also written to
 * dist/build-info.json, so a running tab can ask the server whether it is
 * still the build being served.
 */
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

function gitCommit() {
  if (process.env.GIT_COMMIT) return process.env.GIT_COMMIT.slice(0, 40);
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim();
  } catch {
    return 'unknown';
  }
}

function packageVersion() {
  try {
    return JSON.parse(readFileSync('package.json', 'utf8')).version ?? '0.0.0';
  } catch {
    return '0.0.0';
  }
}

/** @param {string} engineHash */
export function buildIdentity(engineHash) {
  const commit = gitCommit();
  const version = packageVersion();
  // Reproducible when SOURCE_DATE_EPOCH is set by the build system.
  const builtAt = process.env.SOURCE_DATE_EPOCH
    ? new Date(Number(process.env.SOURCE_DATE_EPOCH) * 1000).toISOString()
    : new Date().toISOString();
  return {
    name: 'battleground-builder',
    version,
    commit,
    engineHash,
    buildId: `${version}+${commit.slice(0, 12)}`,
    builtAt,
  };
}
