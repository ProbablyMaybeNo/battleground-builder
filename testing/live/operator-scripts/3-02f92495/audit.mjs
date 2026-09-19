import fs from 'node:fs';
const PACKET = 'D:/AI-Workstation/Battleground builder/testing/live/MISSION-PACKET-2026-09-15.md';
const t = fs.readFileSync(PACKET, 'utf8');
const parts = t.split(/\n(?=### M\d\d-\d\d[A-Z]? )/);
const rows = [];
for (const p of parts) {
  const m = p.match(/^### (M\d\d-\d\d[A-Z]?) — (.*)/); if (!m) continue;
  const status = (p.match(/\*\*Status:\*\* ([^\n]*)/) ?? [null, ''])[1];
  const result = p.slice(p.indexOf('**Result:**'));
  const kind = /^FAILED/.test(status) ? 'FAILED' : /^BLOCKED/.test(status) ? 'BLOCKED' : null;
  if (!kind) continue;
  const evidence = /Evidence|2026-09-1\d[T-]|\.png|\.json|repro|Repro/.test(result);
  const blocker = /harness|Harness|blocked by|BLOCKED —|blocker|environment|Environment|my own|mine|Re-run|re-run|D9|crash|about:blank|source guard|no texture|no width|Never reached/.test(status + result);
  const repro = kind === 'FAILED' ? /\*\*Check \d|Check \d|→|pressed|typed|clicked|loaded|press|Proof|Cause|What happened/.test(result) : null;
  rows.push({ id: m[1], kind, status: status.slice(0, 70), len: result.length, evidence, blocker: kind === 'BLOCKED' ? blocker : null, repro });
}
const gaps = rows.filter(r => (r.kind === 'FAILED' && (!r.evidence || !r.repro)) || (r.kind === 'BLOCKED' && !r.blocker));
console.log(JSON.stringify({ failed: rows.filter(r => r.kind === 'FAILED').length, blocked: rows.filter(r => r.kind === 'BLOCKED').length, gaps, failedIds: rows.filter(r => r.kind === 'FAILED').map(r => r.id + (r.evidence ? '' : ' (no evidence)')), blockedIds: rows.filter(r => r.kind === 'BLOCKED').map(r => r.id) }, null, 1));
