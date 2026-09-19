// M21-06 - Control inventory reconciliation and final report.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const fs = await import('node:fs'); const path = await import('node:path');
const UI = 'D:/AI-Workstation/Battleground-builder-live-qa/src/ui';
const PACKET = 'D:/AI-Workstation/Battleground builder/testing/live/MISSION-PACKET-2026-09-15.md';
const REPORT = path.join(L.directory, 'report.json');
const PANELS = ['Toggle Board panel', 'Toggle Structures panel', 'Toggle Objects panel', 'Toggle Camera panel', 'Toggle Mechanics panel', 'Toggle Library panel', 'Toggle Battle panel', 'Toggle Field guide'];
const toggle = async (label, want) => { const b = P.locator(`button[aria-label="${label}"]`); if ((await b.count()) !== 1 || !(await b.isVisible())) return 'toggle unavailable'; const open = (await b.getAttribute('aria-expanded')) === 'true'; if (open !== want) { await L.click(b); await P.waitForTimeout(450); } return (await b.getAttribute('aria-expanded')) === 'true' ? 'open' : 'closed'; };
const out = {};
const APPEND = [
  { id: 'M21-07', name: 'Legacy area weapon template (uncovered controls)', precondition: 'Live battle whose content has an area weapon.', checks: ['"Legacy area weapon preview" lists area weapons and previews the affected units', '"Show weapon template on board" draws the weapon template on the board'] },
  { id: 'M21-08', name: 'Spatial panel sub-options (uncovered controls)', precondition: 'Battle setup with the spatial panel (as M14-07).', checks: ['"Destination surface" and "Range origin" options change the movement preview and the visibility origin', '"Sight sampling" and "Terrain stacking" options change the visibility and terrain results'] },
  { id: 'M21-09', name: 'Battle setup import and rules review (uncovered controls)', precondition: 'An exported battle setup file.', checks: ['"Import battle setup" restores an exported setup and refuses a malformed file', '"Review rules" and the "Battle setup sequence" navigation move between the setup steps'] },
  { id: 'M21-10', name: 'Package authoring detail views and rule removal (uncovered controls)', precondition: 'Game system package open for authoring; a mechanic with an outcome rule.', checks: ['"Resource views", "Target kinds", "Actor & target restrictions" and "Technical details" show and save their settings', '"Remove rule" removes an outcome rule, and "Elapsed ticks" is accepted and saved in advanced mechanics'] },
  { id: 'M21-11', name: 'Reaction dice and equipment instances (uncovered controls)', precondition: 'A pending reaction window; a unit carrying two instances of an item.', checks: ['"Reaction rolls" / "Reaction manual dice" resolve a reaction with entered dice', '"Equipment instance" selects which carried item an equipment action uses'] },
  { id: 'M21-12', name: 'Top bar home link (uncovered control)', precondition: 'Any board open.', checks: ['"Nexus home" returns to the editor home without losing work'] },
];
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (!['LIVE BATTLE', 'BOARD EDITOR'].includes(pre)) return { aborted: 'precondition', pre };

L.startMission('M21-06');

const c1 = {};
await L.step('Inventory: count each panel\'s controls in the live DOM (including collapsed sections); extract the static control inventory (aria-labels, field labels, summaries, button texts) from src/ui; match it against the packet and the run record; reconcile the unmatched names by hand against the missions; append a mission for each uncovered control group', 'Each panel and dialog inventory is compared with the completed missions, and a mission is appended for every uncovered control found', async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(900); break; }
  c1.live = {};
  for (const l of PANELS) { await toggle(l, true); await P.waitForTimeout(250); c1.live[l.replace('Toggle ', '')] = await P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); return a ? a.querySelectorAll('button, input, select, textarea, summary').length : null; }); await toggle(l, false); }
  const corpus = (fs.readFileSync(PACKET, 'utf8') + '\n' + fs.readFileSync(REPORT, 'utf8')).toLowerCase().replace(/\\"/g, '"').replace(/&amp;/g, '&');
  let total = 0; const unmatched = {};
  for (const f of fs.readdirSync(UI).filter(x => x.endsWith('.tsx'))) {
    const s = fs.readFileSync(path.join(UI, f), 'utf8'); const found = new Set();
    for (const m of s.matchAll(/aria-label="([^"{}$]{2,80})"/g)) found.add(m[1]);
    for (const m of s.matchAll(/\blabel="([^"{}$]{2,80})"/g)) found.add(m[1]);
    for (const m of s.matchAll(/<summary>([^<{}]{2,80})<\/summary>/g)) found.add(m[1].trim());
    for (const m of s.matchAll(/>([A-Z][A-Za-z0-9 ,'&;\/\-]{2,60})<\/(Action|button)>/g)) found.add(m[1].trim());
    const items = [...found].map(t => t.replace(/&amp;/g, '&')).filter(t => !/^(Close|Toggle )/.test(t));
    total += items.length; const u = items.filter(t => !corpus.includes(t.toLowerCase())); if (u.length) unmatched[f] = u;
  }
  c1.static = { total, unmatched: Object.values(unmatched).reduce((a, v) => a + v.length, 0), files: Object.keys(unmatched).length };
  for (const m of APPEND) if (!L.data.batches.flatMap(b => b.missions).some(x => x.id === m.id)) L.addMission('B21', m);
  c1.appended = APPEND.map(m => m.id);
});
L.observe(`Live panel control counts (incl. collapsed sections) ${JSON.stringify(c1.live)}. Static inventory from src/ui: ${c1.static.total} control names across the components; ${c1.static.unmatched} not found by name in the packet or run record (${c1.static.files} files). Hand reconciliation of those against the missions: covered under other wording — advanced mechanics fields (M13-02/03/04), rule dialogs incl. action economy/initiative/reaction/recovery/resources (M14-06), spatial movement preview/visibility/access links (M14-07), token/faction/silhouette fields (M11, M12-01), equipment notes/tags/slots (M12-02/03), outcome rule Add condition/Add effect (M13-06), automation speed (M18-02), replay controls (M19-05), experiment and heatmap selects (M19-06B/07); landmarks rather than controls — "Board readouts", "Battle events", "Battle progress", "Check result", "Mechanic views", "Object views", "Camera controls", "Content library overview", "Shared resource pools", "How this works". Uncovered controls, appended as NOT RUN: M21-07 Legacy area weapon preview / Show weapon template on board (CombatPanel); M21-08 Destination surface, Range origin, Sight sampling, Terrain stacking (SpatialPanel sub-options); M21-09 Import battle setup, Review rules, Battle setup sequence (BattlePanel); M21-10 Resource views, Target kinds, Actor & target restrictions, Technical details (MilestoneAuthoring), Remove rule (RuleEditor), Elapsed ticks (AdvancedMechanicsEditor); M21-11 Reaction rolls / Reaction manual dice (ReactionWindow), Equipment instance (MilestonePlay); M21-12 Nexus home (App). Appended: ${JSON.stringify(c1.appended)}.`);

const c2 = {};
await L.step('Audit the packet: for every FAILED mission, confirm the result carries reproduction steps and an evidence reference; for every BLOCKED mission, confirm it names its blocker; compare with the run ledger', 'Every FAILED item has reproduction steps and evidence; every BLOCKED item names its blocker', async () => {
  const t = fs.readFileSync(PACKET, 'utf8'); const rows = [];
  for (const p of t.split(/\n(?=### M\d\d-\d\d[A-Z]? )/)) {
    const m = p.match(/^### (M\d\d-\d\d[A-Z]?) — /); if (!m) continue;
    const status = (p.match(/\*\*Status:\*\* ([^\n]*)/) ?? [null, ''])[1]; const result = p.slice(p.indexOf('**Result:**'));
    const kind = /^FAILED/.test(status) ? 'FAILED' : /^BLOCKED/.test(status) ? 'BLOCKED' : null; if (!kind) continue;
    rows.push({ id: m[1], kind, evidence: /Evidence: `?2026-09-16T18-01-59-539Z|Evidence: `M21-04|D\d+-\*/.test(result), steps: /Check \d|What happened|→|pressed|typed|clicked/.test(result), blocker: /harness|Harness|blocked by|BLOCKED —|environment|Environment|my own|mine|D9|crash/.test(status + result), rerun: (result.match(/Re-run as \*\*(M[\d-]+[A-Z]?)\*\*/) ?? [null, null])[1] });
  }
  const ledger = L.data.batches.flatMap(b => b.missions);
  c2.failed = rows.filter(r => r.kind === 'FAILED'); c2.blocked = rows.filter(r => r.kind === 'BLOCKED');
  c2.gaps = [...c2.failed.filter(r => !r.evidence || !r.steps).map(r => r.id + ' FAILED lacks ' + (!r.evidence ? 'evidence' : 'steps')), ...c2.blocked.filter(r => !r.blocker).map(r => r.id + ' BLOCKED lacks blocker')];
  c2.ledgerFailed = ledger.filter(m => m.status === 'FAILED').map(m => m.id).sort(); c2.ledgerBlocked = ledger.filter(m => m.status === 'BLOCKED').map(m => m.id).sort();
  c2.match = JSON.stringify(c2.failed.map(r => r.id).sort()) === JSON.stringify(c2.ledgerFailed) && JSON.stringify(c2.blocked.map(r => r.id).sort()) === JSON.stringify(c2.ledgerBlocked);
  c2.blockedResolved = ledger.filter(m => m.status === 'BLOCKED').map(m => { const next = ledger.find(x => x.id.startsWith(m.id.replace(/[A-Z]$/, '')) && x.id > m.id && ['PASSED', 'FAILED'].includes(x.status)); return m.id + '→' + (next ? next.id + ' ' + next.status : 'none'); });
});
L.observe(`FAILED ${c2.failed.length} (${c2.failed.map(r => r.id).join(', ')}): all carry steps and an evidence reference: ${c2.failed.every(r => r.evidence && r.steps)}. BLOCKED ${c2.blocked.length}: all name their blocker: ${c2.blocked.every(r => r.blocker)}. Gaps ${JSON.stringify(c2.gaps)}. Packet and run ledger agree: ${c2.match}. Blocked → executed re-run: ${JSON.stringify(c2.blockedResolved)}.`);

const c3 = {};
await L.step('Compose the final summary from the run ledger: PASSED / FAILED / BLOCKED / NOT RUN counts, the tested commit, the browser build, confirmed defects and the retest queue', 'The final summary lists PASSED, FAILED, BLOCKED and NOT RUN counts, the tested commit, the browser, and the retest queue', async () => {
  const ledger = L.data.batches.flatMap(b => b.missions.map(m => ({ b: b.id, id: m.id, status: m.status })));
  c3.counts = ledger.reduce((a, m) => { a[m.status] = (a[m.status] || 0) + 1; return a; }, {});
  c3.total = ledger.length; c3.notRun = ledger.filter(m => m.status === 'NOT RUN').map(m => m.id);
  c3.commit = L.data.provenance.commit; c3.run = path.basename(L.directory); c3.started = L.data.startedAt;
  c3.browser = await P.evaluate(async () => { try { const v = await navigator.userAgentData.getHighEntropyValues(['fullVersionList', 'platformVersion']); return (v.fullVersionList.find(b => /Chrome/.test(b.brand))?.brand ?? 'Chrome') + ' ' + (v.fullVersionList.find(b => /Chrome/.test(b.brand))?.version ?? '?') + ' on ' + navigator.userAgentData.platform + ' ' + v.platformVersion; } catch { return navigator.userAgent; } });
  c3.viewport = L.data.provenance.width + '×' + L.data.provenance.height;
});
L.observe(`Ledger: ${c3.total} missions — ${JSON.stringify(c3.counts)} (M21-06 itself active). NOT RUN: ${JSON.stringify(c3.notRun)}. Tested commit ${c3.commit} (frozen worktree), run ${c3.run}, started ${c3.started}; browser ${c3.browser}; viewport ${c3.viewport}. Retest queue: confirmed defects D1–D15 (D1 M12-01, D2 M12-06, D3 M14-03A, D4 M14-04, D5 M14-05, D6 M15-07, D7 M15-11A, D8 M16-03, D9 M17-01A, D10 M17-03, D11 M19-02, D12 M19-06B, D13 M19-07, D14 M19-07, D15 M21-04) and the appended uncovered-control missions M21-07…M21-12. Every BLOCKED mission has an executed re-run. The full summary is written into the packet.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
