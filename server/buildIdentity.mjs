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

/**
 * The commit this artifact was built from.
 *
 * `.git` is excluded from the Docker context, so a container build depends
 * entirely on a build argument. Render turns its service environment variables
 * into Docker build arguments, and sets RENDER_GIT_COMMIT itself, so declaring
 * that ARG in the Dockerfile is enough there — no blueprint entry is needed,
 * and none is possible: `fromService.property` does not support `commit`.
 */
function gitCommit() {
  for (const name of ['GIT_COMMIT', 'RENDER_GIT_COMMIT', 'SOURCE_COMMIT']) {
    const value = process.env[name];
    if (value && value !== 'unknown') return value.slice(0, 40);
  }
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
