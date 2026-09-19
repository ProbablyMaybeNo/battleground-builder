// M19-05 - Replay dialog. Source: ReplayDialog.tsx (AuthoringDialog "Battle replay"; Previous action / Play replay|Pause replay /
// Next action; selects "Replay speed" Slow 1000 / Normal 500 / Fast 100 ms and "Replay round" (round -> first frame of that round,
// initial round -> 0); range "Replay action" 0..steps; status "Round R · status · Scores"; RecordedBoard (yellow move, orange target,
// red casualty lines, "Replay floor"); frame h3 "type · team", reason, new events, "Check n: ..." details, "Policy and alternatives").
// AuthoringDialog: native showModal, Esc -> onCancel -> close, focus returns to the opener.
// Reference frames for QA Batch 1 Seed 2 (from the M19-04 export): 2 move, 6 attack, 33 casualty, 84 round-2 endTurn.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const fs = await import('node:fs'); const path = await import('node:path');
const out = {};
const SB = () => P.locator('section[aria-label="Simulation batches"]');
const R = () => P.locator('dialog.authoring-dialog[open][aria-label="Battle replay"]');
const openBatches = async () => { const s = P.locator('aside[id^="workspace-panel-"] summary').filter({ hasText: /^Simulation batches$/ }); if ((await s.count()) === 1 && await s.isVisible() && !(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } };
const selectBatch = async (re) => { const s = P.locator('select[aria-label="Saved batch"]'); if ((await s.count()) !== 1 || !(await s.isVisible())) return null; const v = await s.evaluate((e, src) => [...e.options].find(x => new RegExp(src).test(x.textContent))?.value ?? null, re); if (v) { await s.selectOption(v); await P.waitForTimeout(900); } return v; };
const choose = async (loc, label) => { if ((await loc.count()) !== 1 || !(await loc.isVisible()) || !(await loc.isEnabled())) return 'unavailable'; await loc.selectOption({ label }); await P.waitForTimeout(400); return 'chosen ' + label; };
const slide = async (n) => { const s = R().locator('input[aria-label="Replay action"]'); if ((await s.count()) !== 1 || !(await s.isVisible())) return 'unavailable'; await s.fill(String(n)); await P.waitForTimeout(600); return 'set ' + n; };
const rbtn = (t) => R().locator('button', { hasText: new RegExp('^' + t + '$') });
const rstate = () => P.evaluate(() => {
  const d = document.querySelector('dialog[open][aria-label="Battle replay"]'); if (!d) return null;
  const body = d.querySelector('.simulation-review');
  const btn = t => { const b = [...d.querySelectorAll('button')].find(x => x.textContent.trim() === t); return b ? (b.disabled ? 'disabled' : 'enabled') : 'absent'; };
  const rs = d.querySelector('select[aria-label="Replay round"]');
  return {
    intro: body?.querySelector(':scope > p')?.textContent ?? null, alert: d.querySelector('[role="alert"]')?.textContent ?? null,
    action: [...d.querySelectorAll('label')].find(l => l.querySelector('input[aria-label="Replay action"]'))?.textContent.trim() ?? null,
    slider: d.querySelector('input[aria-label="Replay action"]')?.value ?? null,
    status: [...d.querySelectorAll('p[role="status"]')].map(p => p.textContent),
    speed: d.querySelector('select[aria-label="Replay speed"]')?.selectedOptions[0]?.textContent ?? null,
    round: rs?.value ?? null, roundOptions: rs ? [...rs.options].map(o => o.textContent) : null,
    buttons: { prev: btn('Previous action'), play: btn('Play replay'), pause: btn('Pause replay'), next: btn('Next action') },
    h3: body?.querySelector(':scope > h3')?.textContent ?? null, reason: body?.querySelector(':scope > h3')?.nextElementSibling?.textContent ?? null,
    events: body ? [...body.querySelectorAll(':scope > section:not([aria-label])')].map(s => ({ summary: s.querySelector('strong')?.textContent, details: [...s.querySelectorAll('li')].map(l => l.textContent) })) : [],
    checks: body ? [...body.querySelectorAll(':scope > details > summary')].map(s => s.textContent) : [],
    policy: (() => { const p = body ? [...body.querySelectorAll(':scope > details')].find(x => x.querySelector('summary')?.textContent === 'Policy and alternatives') : null; return p ? p.querySelector('pre')?.textContent ?? null : null; })(),
    checkJson: body ? [...body.querySelectorAll(':scope > details')].filter(x => /^Check \d/.test(x.querySelector('summary')?.textContent ?? '')).map(x => x.querySelector('pre')?.textContent ?? null) : [],
    board: !!d.querySelector('section[aria-label="Recorded board"] canvas'), floor: d.querySelector('input[aria-label="Replay floor"]')?.value ?? null, floorMax: d.querySelector('input[aria-label="Replay floor"]')?.max ?? null,
    boardHint: d.querySelector('section[aria-label="Recorded board"] p.hint')?.textContent ?? null,
    labels: [...d.querySelectorAll('section[aria-label="Recorded board"] .unit-name')].map(s => s.textContent),
  };
});
const brief = (s) => s && { action: s.action, status: s.status, round: s.round, speed: s.speed, buttons: s.buttons, h3: s.h3 };
const snap = () => P.evaluate(() => { const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h + ':' + s.length; }; const g = k => hash(localStorage.getItem(k) || ''); const c = document.querySelector('section[aria-label="Combat controls"]'); return { brand: document.querySelector('header small')?.textContent, header: c?.querySelector('.section-label')?.textContent ?? null, live: c ? [...c.querySelectorAll('.live-status span')].map(s => s.textContent).join(' / ') : null, runtime: g('nexus.battle.runtime.v1'), draft: g('nexus.board.draft.v1'), backup: g('nexus.battle.editor-backup.v1'), setup: g('nexus.battle.setup.v1'), dialog: document.querySelector('dialog[open]')?.getAttribute('aria-label') ?? null, focus: document.activeElement ? (document.activeElement.tagName + ':' + (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent.trim().slice(0, 40))) : null }; });
const storedRun = () => P.evaluate(() => new Promise((resolve) => { const req = indexedDB.open('nexus.simulation-runs.v1'); req.onsuccess = () => { const db = req.result; const tx = db.transaction(['batches', 'runs', 'frames'], 'readonly'); const b = tx.objectStore('batches').getAll(); const r = tx.objectStore('runs').getAll(); const f = tx.objectStore('frames').count(); tx.oncomplete = () => { const batch = b.result.map(x => x.value).find(x => x.name === 'QA Batch 1'); const run = batch ? r.result.map(x => x.value).find(x => x.batchId === batch.id && x.initial?.seed === 2) : null; resolve({ id: run?.id, status: run?.status, revision: run?.revision, steps: run?.checkpoint?.automation?.steps, frames: f.result }); db.close(); }; }; req.onerror = () => resolve({ error: String(req.error) }); }));
// Recorded decisions and checks for Seed 2, from the M19-04 export.
const arch = JSON.parse(fs.readFileSync(path.join(L.directory, '1789779586383-simulation-526edede-4847-4a17-9040-743b45d28afe.json'), 'utf8'));
const run2 = arch.runs.map(r => r.value).find(r => r.initial.seed === 2);
const fr = (arch.frames || []).find(x => x.runId === run2.id)?.frames ?? (arch.storedFrames || []).find(x => x.runId === run2.id).envelopes.map(e => e.value);
fr.sort((a, b) => a.step - b.step);
const canon = (v) => Array.isArray(v) ? '[' + v.map(canon).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}' : JSON.stringify(v);
const compare = (n, s) => { const f = fr[n - 1]; let pol = null; try { pol = JSON.parse(s.policy); } catch { } return { step: n, recordedType: f.decision.action?.type, recordedTeam: f.decision.teamId, recordedActor: f.decision.action?.actorId ?? null, recordedTarget: f.decision.action?.targetId ?? null, policyMatches: !!pol && canon(pol) === canon(f.decision), reasonMatches: s.reason === f.decision.reason, checksMatch: s.checkJson.length === f.checks.length && s.checkJson.every((t, i) => { try { return canon(JSON.parse(t)) === canon(f.checks[i]); } catch { return false; } }), recordedChecks: f.checks.map(c => ({ success: c.result.success, rolls: c.result.rolls, score: c.result.score })) }; };
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (!['LIVE BATTLE', 'BOARD EDITOR'].includes(pre)) return { aborted: 'precondition', pre };

L.startMission('M19-05');

const c1 = {};
let r = await L.step('Load the Opposed roll-under reference battle as the live battle; Battle panel > Simulation batches: choose QA Batch 1, open Seed 2 (finished, 84 actions) and press "Replay recorded battle"; step with Next / Previous, Play and Pause at Fast and Slow, choose round 2 then round 1, and drag the action slider to 33', '"Replay recorded battle" opens "Battle replay", and Previous, Next, Play and Pause, speed, the round select and the action slider step through the frames', async () => {
  c1.load = await loadRef('Opposed roll-under');
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(600); await openBatches();
  c1.sel = await selectBatch('^QA Batch 1 ');
  const li = SB().locator('li.automation-decision').filter({ hasText: /^Seed 2 · / });
  const sum = li.locator('details > summary');
  if ((await sum.count()) === 1 && await sum.isVisible() && !(await sum.evaluate(e => e.parentElement.open))) { await L.click(sum); await P.waitForTimeout(300); }
  c1.before = await snap(); c1.runBefore = await storedRun();
  c1.open = await press(li.locator('button', { hasText: /^Replay recorded battle$/ }));
  for (let i = 0; i < 40; i++) { await P.waitForTimeout(250); const s = await rstate(); if (s && (s.action || s.alert)) break; }
  const s0 = await rstate(); c1.initial = { title: await P.evaluate(() => document.querySelector('dialog[open][aria-label="Battle replay"] h2')?.textContent ?? null), intro: s0?.intro, alert: s0?.alert, ...brief(s0), slider: s0?.slider, roundOptions: s0?.roundOptions, board: s0?.board, floor: s0?.floor, floorMax: s0?.floorMax, boardHint: s0?.boardHint };
  c1.seq = [];
  const rec = async (label) => { const s = await rstate(); c1.seq.push({ label, action: s?.action, round: s?.round, status: s?.status?.[0], buttons: s?.buttons, h3: s?.h3 }); };
  c1.next1 = await press(rbtn('Next action')); await rec('Next');
  c1.next2 = await press(rbtn('Next action')); await rec('Next');
  c1.prev = await press(rbtn('Previous action')); await rec('Previous');
  c1.fast = await choose(R().locator('select[aria-label="Replay speed"]'), 'Fast');
  c1.play = await press(rbtn('Play replay')); await P.waitForTimeout(1000); await rec('Play at Fast, after 1 s');
  c1.pause = await press(rbtn('Pause replay')); await rec('Pause'); await P.waitForTimeout(900); await rec('0.9 s after Pause');
  c1.slow = await choose(R().locator('select[aria-label="Replay speed"]'), 'Slow');
  c1.play2 = await press(rbtn('Play replay')); await P.waitForTimeout(2600); await rec('Play at Slow, after 2.6 s');
  c1.pause2 = await press(rbtn('Pause replay')); await rec('Pause');
  c1.round2 = await choose(R().locator('select[aria-label="Replay round"]'), '2'); await rec('Round 2');
  c1.round1 = await choose(R().locator('select[aria-label="Replay round"]'), '1'); await rec('Round 1');
  c1.slide = await slide(33); await rec('Slider 33');
});
L.observe(`Load: ${JSON.stringify(c1.load)}. Batch ${c1.sel}. Replay ${c1.open}: ${JSON.stringify(c1.initial)}. Controls: next ${c1.next1}/${c1.next2}, prev ${c1.prev}, ${c1.fast}, play ${c1.play}, pause ${c1.pause}, ${c1.slow}, play ${c1.play2}, pause ${c1.pause2}, round ${c1.round2}, round ${c1.round1}, slider ${c1.slide}. Sequence ${JSON.stringify(c1.seq)}.`);

const c2 = { frames: [] };
r = await L.step('In the replay, visit action 2 (move), 6 (attack), 33 (casualty) and 84 (round 2 end turn) with the slider; at each read the heading, reason, events, check details, "Policy and alternatives" and the recorded board, and compare with the recorded decision', 'Each frame shows the actor, team, reason, events and check details, and the recorded board shows movement, targets and casualties', async () => {
  const pol = R().locator('details > summary').filter({ hasText: /^Policy and alternatives$/ });
  for (const [n, tag] of [[2, 'move'], [6, 'attack'], [33, 'casualty'], [84, 'round2']]) {
    const st = await slide(n);
    if ((await pol.count()) === 1 && await pol.isVisible() && !(await pol.evaluate(e => e.parentElement.open))) { await L.click(pol); await P.waitForTimeout(200); }
    const chk = R().locator('details > summary').filter({ hasText: /^Check 1:/ });
    if ((await chk.count()) === 1 && await chk.isVisible() && !(await chk.evaluate(e => e.parentElement.open))) { await L.click(chk); await P.waitForTimeout(200); }
    await P.waitForTimeout(700);
    const shot = `M19-05-frame-${String(n).padStart(3, '0')}-${tag}.png`;
    const board = R().locator('section[aria-label="Recorded board"]');
    if ((await board.count()) === 1 && await board.isVisible()) { await board.scrollIntoViewIfNeeded(); await board.screenshot({ path: path.join(L.directory, shot) }); }
    const s = await rstate();
    c2.frames.push({ n, slide: st, action: s?.action, status: s?.status?.[0], h3: s?.h3, reason: s?.reason, events: s?.events, checks: s?.checks, labels: s?.labels, policyHead: s?.policy?.slice(0, 400), shot, cmp: s ? compare(n, s) : null });
  }
});
L.observe(`Frames: ${JSON.stringify(c2.frames)}.`);

const c3 = {};
r = await L.step('Close the replay with Esc and compare the live battle, editor draft, backup and the stored run with the snapshot taken before opening; reopen the replay, step to action 10, close it with the "Close Battle replay" button, and compare again', 'Replay does not change the live battle or editor, and close or Esc returns to the previous state', async () => {
  const d = R(); c3.openBeforeEsc = (await d.count()) === 1;
  if (c3.openBeforeEsc) { await P.keyboard.press('Escape'); await P.waitForTimeout(800); }
  c3.afterEsc = await snap(); c3.runAfterEsc = await storedRun();
  const li = SB().locator('li.automation-decision').filter({ hasText: /^Seed 2 · / });
  c3.seedDetailsOpen = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Simulation batches"] li.automation-decision > details')].find(x => /^Seed 2 · /.test(x.querySelector('summary')?.textContent ?? ''))?.open ?? null);
  c3.reopen = await press(li.locator('button', { hasText: /^Replay recorded battle$/ }));
  for (let i = 0; i < 40; i++) { await P.waitForTimeout(250); const s = await rstate(); if (s && (s.action || s.alert)) break; }
  c3.reopenState = brief(await rstate());
  c3.slide = await slide(10); c3.at10 = brief(await rstate());
  c3.closeBtn = await press(R().locator('button[aria-label="Close Battle replay"]')); await P.waitForTimeout(800);
  c3.afterClose = await snap(); c3.runAfterClose = await storedRun();
});
const same = (a, b) => !!a && !!b && ['brand', 'header', 'live', 'runtime', 'draft', 'backup', 'setup'].every(k => a[k] === b[k]);
c3.escUnchanged = same(c1.before, c3.afterEsc); c3.closeUnchanged = same(c1.before, c3.afterClose);
L.observe(`Before opening: ${JSON.stringify(c1.before)}; run ${JSON.stringify(c1.runBefore)}. Esc (dialog open ${c3.openBeforeEsc}): ${JSON.stringify(c3.afterEsc)}; run ${JSON.stringify(c3.runAfterEsc)}; unchanged ${c3.escUnchanged}; Seed 2 details still open ${c3.seedDetailsOpen}. Reopen ${c3.reopen}: ${JSON.stringify(c3.reopenState)}; ${c3.slide}: ${JSON.stringify(c3.at10)}. Close button ${c3.closeBtn}: ${JSON.stringify(c3.afterClose)}; run ${JSON.stringify(c3.runAfterClose)}; unchanged ${c3.closeUnchanged}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
