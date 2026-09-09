/**
 * Phase 9 loop safety.
 *
 * Tracks consecutive failed retest cycles per mission ID. Three unsuccessful
 * fix/retest attempts on the same mission raises HUMAN_REVIEW_REQUIRED and the
 * runner stops auto-retesting it until the flag is cleared deliberately.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const file = root => join(root, 'state', 'attempts.json');

export function loadAttempts(root) {
  const path = file(root);
  if (!existsSync(path)) return {};
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return {};
  }
}

export function saveAttempts(root, data) {
  mkdirSync(join(root, 'state'), { recursive: true });
  writeFileSync(file(root), `${JSON.stringify(data, null, 2)}\n`);
}

/**
 * Update the ledger from a completed run.
 *
 * `isRetest` matters: a failure on a first-discovery run is attempt 0 (nobody
 * has tried to fix it yet). Only a failure on a retest counts against the
 * three-strike budget.
 */
export function recordRun(root, { runId, commit, results, isRetest }) {
  const data = loadAttempts(root);
  const escalated = [];

  for (const r of results) {
    const entry = data[r.id] ?? { consecutiveFailures: 0, humanReviewRequired: false, history: [] };

    if (r.status === 'PASS') {
      if (entry.consecutiveFailures > 0 || entry.humanReviewRequired) {
        entry.history.push({ runId, commit, timestamp: new Date().toISOString(), outcome: 'RESOLVED' });
      }
      entry.consecutiveFailures = 0;
      entry.humanReviewRequired = false;
    } else if (r.status === 'FAIL') {
      if (isRetest) entry.consecutiveFailures += 1;
      entry.history.push({
        runId, commit, timestamp: new Date().toISOString(),
        outcome: isRetest ? 'FAILED_RETEST' : 'FAILED_FIRST_DISCOVERY',
        headline: r.headline,
      });
      if (entry.consecutiveFailures >= 3 && !entry.humanReviewRequired) {
        entry.humanReviewRequired = true;
        escalated.push(r.id);
      }
    } else {
      entry.history.push({ runId, commit, timestamp: new Date().toISOString(), outcome: r.status });
    }

    // Keep the ledger bounded; the reports hold the full record.
    entry.history = entry.history.slice(-20);
    data[r.id] = entry;
  }

  saveAttempts(root, data);
  return { attempts: data, escalated };
}
