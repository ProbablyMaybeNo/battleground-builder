/**
 * Slack transport for the battleground-builder QA channel.
 *
 * Two modes, chosen in testing/config.json:
 *
 *   "direct" — post straight to Slack with SLACK_BOT_TOKEN from the
 *              environment. No agent in the loop; works from a cron job.
 *   "queue"  — write the formatted message to logs/outbox.jsonl for the QA
 *              agent to relay through its Slack MCP connection, and mark it
 *              delivered afterwards. This is the default while no bot token
 *              is provisioned.
 *
 * Either way the test engine is unaware of which one is active.
 */
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const NOTIFY = new Set(['TEST_RUN_COMPLETE', 'BLOCKED', 'HUMAN_REVIEW_REQUIRED', 'READY_FOR_RETEST']);

export async function slackTransport(event, settings, root) {
  if (!NOTIFY.has(event.type)) return;

  const text = event.summary ?? `${event.type} — ${event.runId ?? ''}`;
  const message = {
    queuedAt: new Date().toISOString(),
    channelId: settings.channelId,
    runId: event.runId ?? null,
    eventType: event.type,
    text,
  };

  if (settings.mode === 'direct') {
    const token = process.env.SLACK_BOT_TOKEN;
    if (!token) throw new Error('slack transport is in direct mode but SLACK_BOT_TOKEN is not set');
    const res = await fetch('https://slack.com/api/chat.postMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ channel: settings.channelId, text }),
    });
    const body = await res.json();
    if (!body.ok) throw new Error(`slack rejected the message: ${body.error}`);
    return;
  }

  const outbox = join(root, 'logs', 'outbox.jsonl');
  mkdirSync(join(root, 'logs'), { recursive: true });
  appendFileSync(outbox, `${JSON.stringify({ ...message, delivered: false })}\n`);
}
