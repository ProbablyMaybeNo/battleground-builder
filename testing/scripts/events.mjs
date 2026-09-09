/**
 * Protocol event layer.
 *
 * The test engine emits events here and never knows where they go. Transports
 * are registered from config; adding Slack or GitHub later is a new module in
 * `transports/`, not a change to the runner.
 */
import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { consoleTransport } from './transports/console.mjs';
import { fileTransport } from './transports/file.mjs';
import { slackTransport } from './transports/slack.mjs';

export const EVENT_TYPES = [
  'TEST_REQUEST',
  'TEST_RUNNING',
  'TEST_RUN_COMPLETE',
  'FIX_RUNNING',
  'READY_FOR_RETEST',
  'BLOCKED',
  'HUMAN_REVIEW_REQUIRED',
];

const REGISTRY = { console: consoleTransport, file: fileTransport, slack: slackTransport };

export function createEmitter(config, root) {
  const transports = Object.entries(config.transports ?? {})
    .filter(([name, settings]) => settings?.enabled && REGISTRY[name])
    .map(([name, settings]) => ({ name, settings, send: REGISTRY[name] }));

  return async function emit(type, payload = {}) {
    if (!EVENT_TYPES.includes(type)) throw new Error(`Unknown event type: ${type}`);
    const event = { type, timestamp: new Date().toISOString(), project: config.project, ...payload };

    // The raw ledger is written regardless of transport health, so an event is
    // never lost because a delivery target was unreachable.
    const ledger = join(root, 'logs', 'events.jsonl');
    mkdirSync(dirname(ledger), { recursive: true });
    appendFileSync(ledger, `${JSON.stringify(event)}\n`);

    for (const t of transports) {
      try {
        await t.send(event, t.settings, root);
      } catch (err) {
        appendFileSync(ledger, `${JSON.stringify({
          type: 'TRANSPORT_ERROR', timestamp: new Date().toISOString(),
          transport: t.name, error: String(err?.message ?? err), forEvent: type,
        })}\n`);
      }
    }
    return event;
  };
}

/** The Phase 6 summary block, used as the human-readable body of an event. */
export function summaryBlock(run) {
  const lines = [
    run.event ?? 'TEST_RUN_COMPLETE',
    `Run: ${run.runId}`,
    `Commit: ${run.git.shortSha}${run.git.dirty ? ' (working tree dirty)' : ''}`,
    '',
    `TOTAL: ${run.totals.total}`,
    `PASS: ${run.totals.PASS}`,
    `FAIL: ${run.totals.FAIL}`,
    `BLOCKED: ${run.totals.BLOCKED}`,
    `SKIPPED: ${run.totals.SKIPPED}`,
  ];
  const failed = run.results.filter(r => r.status === 'FAIL' || r.status === 'BLOCKED');
  if (failed.length) {
    lines.push('', failed.some(f => f.status === 'FAIL') ? 'FAILED:' : 'BLOCKED:');
    for (const f of failed) {
      lines.push('', `${f.id} — ${f.severity}${f.status === 'BLOCKED' ? ' (BLOCKED)' : ''}`, f.headline);
    }
  }
  lines.push('', 'Full report:', `testing/reports/${run.runId}.md`);
  return lines.join('\n');
}
