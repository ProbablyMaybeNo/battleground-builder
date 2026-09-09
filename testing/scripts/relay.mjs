#!/usr/bin/env node
/**
 * Slack relay helper.
 *
 *   node testing/scripts/relay.mjs            # show undelivered messages
 *   node testing/scripts/relay.mjs --mark-sent  # mark them delivered
 *
 * While the Slack transport is in "queue" mode it appends formatted messages
 * to logs/outbox.jsonl instead of posting them. The QA agent posts them through
 * its Slack MCP connection and then marks them sent, so nothing is delivered
 * twice and nothing is silently dropped.
 *
 * Setting SLACK_BOT_TOKEN and switching the transport to "direct" removes this
 * step entirely — the runner posts for itself and this script becomes unused.
 * The test engine is unchanged either way.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outbox = join(ROOT, 'logs', 'outbox.jsonl');
const markSent = process.argv.includes('--mark-sent');

if (!existsSync(outbox)) {
  console.log('No outbox — nothing queued for Slack.');
  process.exit(0);
}

const lines = readFileSync(outbox, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const pending = lines.filter(m => !m.delivered);

if (!pending.length) {
  console.log('Nothing pending. All queued Slack messages have been delivered.');
  process.exit(0);
}

if (markSent) {
  const now = new Date().toISOString();
  const updated = lines.map(m => (m.delivered ? m : { ...m, delivered: true, deliveredAt: now }));
  writeFileSync(outbox, `${updated.map(m => JSON.stringify(m)).join('\n')}\n`);
  console.log(`Marked ${pending.length} message(s) delivered.`);
  process.exit(0);
}

console.log(`${pending.length} message(s) pending for channel ${pending[0].channelId}:\n`);
for (const m of pending) {
  console.log('─'.repeat(60));
  console.log(`${m.eventType}  ${m.runId ?? ''}  queued ${m.queuedAt}`);
  console.log('─'.repeat(60));
  console.log(m.text);
  console.log();
}
console.log('Post these, then run: node testing/scripts/relay.mjs --mark-sent');
