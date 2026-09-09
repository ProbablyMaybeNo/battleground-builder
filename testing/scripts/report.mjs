import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const ICON = { PASS: 'PASS', FAIL: 'FAIL', BLOCKED: 'BLOCKED', SKIPPED: 'SKIPPED' };

function evidenceList(r) {
  if (!r.evidence?.length) return '_No evidence files captured._';
  return r.evidence.map(e => `- \`${e}\``).join('\n');
}

function failureSection(r) {
  const lines = [
    `### ${r.id} — ${r.severity} — ${ICON[r.status]}`,
    '',
    `**${r.name}**`,
    '',
    `System: ${r.system} · Spec: \`testing/${r.spec}\` · Duration: ${(r.durationMs / 1000).toFixed(1)}s`,
  ];

  if (r.previousStatus && r.previousStatus !== r.status) {
    lines.push('', `PREVIOUS STATUS: ${r.previousStatus}`, `CURRENT STATUS: ${r.status}`);
  }

  lines.push(
    '',
    '**EXPECTED BEHAVIOUR**',
    '',
    r.expected,
    '',
    '**OBSERVED FAILURE**',
    '',
    '```',
    (r.error ?? 'No assertion error was captured.').trim(),
    '```',
  );

  if (r.consoleErrors?.length) {
    lines.push('', '**Console errors**', '', '```', r.consoleErrors.join('\n'), '```');
  }
  if (r.pageErrors?.length) {
    lines.push('', '**Uncaught page errors**', '', '```', r.pageErrors.join('\n'), '```');
  }
  if (r.httpErrors?.length) {
    lines.push('', '**HTTP errors**', '',
      ...r.httpErrors.map(e => `- ${e.status} ${e.url}`));
  }
  if (r.failedRequests?.length) {
    lines.push('', '**Failed network requests**', '',
      ...r.failedRequests.map(e => `- ${e.url} — ${e.failure}`));
  }

  lines.push(
    '',
    '**REPRODUCTION STEPS**',
    '',
    ...r.steps.map((s, i) => `${i + 1}. ${s}`),
    '',
    '**LIKELY AFFECTED SUBSYSTEM**',
    '',
    r.system,
    '',
    '**POSSIBLE CAUSE**',
    '',
    '_Not determined. QA reports the observed failure; root-cause analysis belongs to the development agent and requires evidence this run did not gather._',
    '',
    '**EVIDENCE**',
    '',
    evidenceList(r),
    '',
  );
  return lines.join('\n');
}

export function writeReports(root, run) {
  mkdirSync(join(root, 'reports'), { recursive: true });

  writeFileSync(join(root, 'reports', `${run.runId}.json`), `${JSON.stringify(run, null, 2)}\n`);

  const failures = run.results.filter(r => r.status === 'FAIL');
  const blocked = run.results.filter(r => r.status === 'BLOCKED');
  const repaired = run.results.filter(r => r.status === 'PASS' && r.previousStatus === 'FAIL');

  const md = [
    `# ${run.runId} — Battleground Builder QA run`,
    '',
    '| | |',
    '| --- | --- |',
    `| Run | \`${run.runId}\` |`,
    `| Timestamp | ${run.startedAt} |`,
    `| Commit | \`${run.git.sha}\` |`,
    `| Short SHA | \`${run.git.shortSha}\` |`,
    `| Branch | \`${run.git.branch}\` |`,
    `| Working tree | ${run.git.dirty ? `**dirty — ${run.git.dirtyFiles} uncommitted file(s); this result is not reproducible from the commit alone**` : 'clean'} |`,
    `| App version | ${run.appVersion} |`,
    `| Tier | ${run.tier} |`,
    `| Mode | ${run.isRetest ? 'RETEST' : 'standard run'} |`,
    `| Dev server | ${run.server.mode} on ${run.server.baseUrl}${run.server.mode === 'reused' ? ' — **pre-existing server; it may not be serving this commit**' : ''} |`,
    `| Duration | ${(run.durationMs / 1000).toFixed(1)}s |`,
    '',
    '## Summary',
    '',
    '```',
    run.summary,
    '```',
    '',
    '## Results',
    '',
    '| ID | Mission | System | Severity | Status | Duration |',
    '| --- | --- | --- | --- | --- | --- |',
    ...run.results.map(r =>
      `| \`${r.id}\` | ${r.name} | ${r.system} | ${r.severity} | **${ICON[r.status]}** | ${(r.durationMs / 1000).toFixed(1)}s |`),
    '',
  ];

  if (repaired.length) {
    md.push(
      '## Repaired since the previous run',
      '',
      ...repaired.flatMap(r => [`- \`${r.id}\` — ${r.name}`, `  - PREVIOUS STATUS: FAIL`, `  - CURRENT STATUS: PASS`]),
      '',
    );
  }

  if (failures.length || blocked.length) {
    md.push('## Failure evidence', '');
    for (const r of [...failures, ...blocked]) md.push(failureSection(r));
  } else {
    md.push('## Failure evidence', '', '_No failures or blocked missions in this run._', '');
  }

  if (run.inherited?.length) {
    md.push(
      '## Inherited suites',
      '',
      'Authored by the development agent, run untouched as a regression signal. These are not QA missions and carry no mission IDs.',
      '',
      '| Suite | Command | Result | Detail |',
      '| --- | --- | --- | --- |',
      ...run.inherited.map(s => `| ${s.name} | \`${s.command}\` | **${s.status}** | ${s.detail} |`),
      '',
    );
  }

  if (run.escalated?.length) {
    md.push(
      '## HUMAN_REVIEW_REQUIRED',
      '',
      'Three unsuccessful fix/retest cycles have now been recorded for the following missions. Automatic retesting is suspended for them until the flag is cleared in `testing/state/attempts.json`.',
      '',
      ...run.escalated.map(id => `- \`${id}\``),
      '',
    );
  }

  md.push(
    '## Notes on interpretation',
    '',
    '- A mission listed in `registry.json` that produced no Playwright result is reported **BLOCKED**, never omitted. Absence of a result is not evidence of correctness.',
    '- `POSSIBLE CAUSE` is left undetermined unless this run gathered evidence that supports a specific cause.',
    '- Retries are disabled, so a flaky mission is recorded as a failure rather than being silently re-run.',
    '',
  );

  writeFileSync(join(root, 'reports', `${run.runId}.md`), `${md.join('\n')}\n`);
}
