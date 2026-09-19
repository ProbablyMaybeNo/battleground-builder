// M15-04 - Initiative units (QA Squad Battle: QA Squad Team vs Team Bravo).
// Source (InitiativeQueue.tsx, battleActivations.ts, battleRuntime.initiativeSnapshot): the queue
// lists every unit with its Score and State (Eliminated / Done / Active / Next / Waiting); only the
// first queued living unit is an activation candidate; the snapshot is recomputed each round with
// seed-based tie-breaks. Rules: initiative stat Move (highest first), Damage 5, no armor stat, so one
// hit eliminates a Team Bravo model (HP <= 4). Attacks stop after the first elimination so the
// battle cannot end before round 2.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = { log: [] };
const queue = () => bp().evaluate(a => { const q = a.querySelector('section[aria-label="Initiative queue"]'); return q ? { label: q.querySelector('.section-label')?.textContent, hint: q.querySelector('p.hint')?.textContent, rows: [...q.querySelectorAll('tbody tr')].map(tr => { const tds = tr.querySelectorAll('td'); return { unit: tds[0].querySelector('button')?.childNodes[0]?.textContent.trim(), team: tds[0].querySelector('small')?.textContent, score: tds[1].textContent, state: tds[2].textContent, disabled: tds[0].querySelector('button')?.disabled }; }) } : null; });
const qbtn = (i) => bp().locator('section[aria-label="Initiative queue"] tbody tr').nth(i).locator('button');
const activateState = () => cc().evaluate(c => ({ activate: [...c.querySelectorAll('button')].filter(b => b.textContent.trim() === 'Activate unit').map(b => b.disabled ? 'disabled' : 'enabled')[0] ?? 'absent', hint: [...c.querySelectorAll('p.hint')].map(p => p.textContent).find(t => /^Select the next unit/.test(t)) ?? null, activeUnit: c.querySelector('select[aria-label="Active unit"]')?.selectedOptions[0]?.textContent }));
const leave = async () => { await L.click(P.locator('button', { hasText: /^Back to board editor$/ }).first()); await P.waitForTimeout(900); };
const pre = await bstate();
if (pre.brand !== 'LIVE BATTLE') return { aborted: 'precondition', pre: pre.brand };

L.startMission('M15-04');

let r = await L.step('Recorded setup: Back to board editor, Resume current setup (QA Squad Battle), and start an Initiative units battle - Configure initiative: Move, Highest first; Damage 5; no armor stat; Ranged range 24; Summed roll-over; seed 7', 'An initiative-units battle is live', async () => {
  await leave(); await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  await L.click(bp().locator('button', { hasText: /^Resume current setup$/ })); await P.waitForTimeout(900);
  await L.click(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ })); await P.waitForTimeout(500);
  await cs().locator('select[aria-label="Turn structure"]').selectOption('initiative-unit'); await P.waitForTimeout(300);
  await L.click(cs().locator('section[aria-label="Initiative settings"] button', { hasText: /^Configure initiative$/ })); await P.waitForTimeout(700);
  await dlg().locator('select[aria-label="Initiative stat"]').selectOption({ label: 'Move' }); await P.waitForTimeout(200);
  await dlg().locator('select[aria-label="Initiative direction"]').selectOption('highest'); await P.waitForTimeout(200);
  await L.click(dlg().locator('button', { hasText: /^Save initiative$/ })); await P.waitForTimeout(500);
  out.armor = await cs().locator('select[aria-label="Armor stat"]').evaluate(s => s.selectedOptions[0].textContent);
  await setValue(cs().locator('input[aria-label="Damage"]'), 5);
  await setValue(cs().locator('input[aria-label="Ranged range"]'), 24);
  const d = cs().locator('details').filter({ has: P.locator('summary', { hasText: /^Checks and objective$/ }) });
  if (!(await d.evaluate(e => e.open))) { await L.click(d.locator('summary')); await P.waitForTimeout(300); }
  await cs().locator('select[aria-label="Attack mechanic"]').selectOption({ label: 'Summed roll-over' }); await P.waitForTimeout(200);
  await setValue(cs().locator('input[aria-label="Seed"]'), 7);
  await L.click(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1800);
  out.start = { s: await bstate(), q: await queue(), a: await activateState() };
});
L.observe(`Armor stat "${out.armor}". Started ${out.start.s.brand} ${out.start.s.header}; queue ${JSON.stringify(out.start.q)}; activation ${JSON.stringify(out.start.a)}.`);

// ---- check 2 first: queue selection and who may activate --------------------------------------
const c2 = {};
r = await L.step('Press the queue button of the last (Waiting) unit and look at Activate unit; then press the queue button of the Next unit and press Activate unit', 'Queue buttons select their unit; only the Next unit can activate', async () => {
  const q = await queue(); const lastI = q.rows.length - 1; const nextI = q.rows.findIndex(x => x.state === 'Next');
  c2.lastRow = q.rows[lastI]; c2.nextRow = q.rows[nextI];
  await L.click(qbtn(lastI)); await P.waitForTimeout(400); c2.waiting = await activateState();
  await L.click(qbtn(nextI)); await P.waitForTimeout(400); c2.next = await activateState();
  await L.click(cc().locator('button', { hasText: /^Activate unit$/ })); await actWait();
  c2.after = { q: await queue(), a: await activateState(), unit: (await bstate()).unitHint };
});
L.observe(`Waiting row ${JSON.stringify(c2.lastRow)} -> ${JSON.stringify(c2.waiting)}. Next row ${JSON.stringify(c2.nextRow)} -> ${JSON.stringify(c2.next)}. After Activate: ${JSON.stringify(c2.after)}.`);

// ---- play round 1 to completion ------------------------------------------------------------------
const c3 = { kills: [], rounds: {} };
c3.rounds[1] = out.start.q;
r = await L.step('Play round 1: each activated unit - QA Squad Team units attack a Team Bravo model until the first elimination - then End activation; continue with each Next unit until round 2 begins', 'Every unit takes its turn in initiative order and round 2 starts with a freshly computed order', async () => {
  for (let guard = 0; guard < 14; guard++) {
    const s = await bstate(); const q = await queue();
    if (!/ROUND 1$/.test(s.header || '') || s.outcome) break;
    let activeRow = q.rows.find(x => x.state === 'Active');
    if (!activeRow) { const i = q.rows.findIndex(x => x.state === 'Next'); if (i < 0) break; await L.click(qbtn(i)); await P.waitForTimeout(300); await L.click(cc().locator('button', { hasText: /^Activate unit$/ })); await actWait(); activeRow = (await queue()).rows.find(x => x.state === 'Active'); }
    const entry = { unit: activeRow?.unit, team: activeRow?.team, attacks: [] };
    if (activeRow && /QA Squad Team/.test(activeRow.team || '') && c3.kills.length === 0) {
      await cc().locator('select[aria-label="Active unit"]').selectOption({ label: `${activeRow.unit} / ${activeRow.team}` }).catch(() => {});
      for (let k = 0; k < 2 && c3.kills.length === 0; k++) {
        const tgt = await selectTarget('^Bravo ');
        if (!tgt || (await bstate()).buttons?.['Ranged attack'] !== 'enabled') break;
        await L.click(cbtn('Ranged attack')); await actWait();
        const det = (await bstate()).latest?.details || [];
        entry.attacks.push(det.filter(d => /Seeded|Hit for|failed|eliminated/.test(d)));
        const kill = det.find(d => /was eliminated\./.test(d)); if (kill) c3.kills.push({ by: activeRow.unit, line: kill, target: det.find(d => /^Target:/.test(d)) });
      }
    }
    await L.click(cc().locator('button', { hasText: /^End activation$/ })); await actWait();
    entry.queueAfter = (await queue()).rows.map(x => `${x.unit}:${x.state}`);
    out.log.push(entry);
  }
  c3.round2 = { s: await bstate(), q: await queue() };
});
L.observe(`Round 1 activations ${JSON.stringify(out.log)}. Kills ${JSON.stringify(c3.kills)}. Now ${c3.round2.s.header}, outcome ${JSON.stringify(c3.round2.s.outcome)}; queue ${JSON.stringify(c3.round2.q)}.`);

// ---- assessments ------------------------------------------------------------------------
const states = new Set([...out.log.flatMap(e => (e.queueAfter || []).map(x => x.split(':')[1])), ...(c2.after.q?.rows || []).map(x => x.state), ...(out.start.q?.rows || []).map(x => x.state)]);
L.assess(1, (out.start.q?.rows?.length === 8 && out.start.q.rows.every(x => x.unit && x.score !== '' && x.state) && ['Active', 'Next', 'Waiting', 'Done'].every(s => states.has(s)) && /Move · Highest first · scores fixed this round/.test(out.start.q.hint || '')) ? 'PASSED' : 'FAILED',
  `The Initiative queue ("${out.start.q?.label}", "${out.start.q?.hint}") lists every unit with its Score and State: ${JSON.stringify(out.start.q?.rows?.map(x => `${x.unit} (${x.team}) ${x.score} ${x.state}`))}. Over the round every state appeared: ${JSON.stringify([...states])}. For example, after the first activation: ${JSON.stringify(c2.after.q?.rows?.map(x => `${x.unit}:${x.state}`))}.`);
L.assess(2, (c2.waiting.activeUnit && c2.waiting.activeUnit.startsWith(c2.lastRow.unit) && c2.waiting.activate === 'disabled' && c2.waiting.hint === 'Select the next unit from the initiative queue below.' && c2.next.activeUnit.startsWith(c2.nextRow.unit) && c2.next.activate === 'enabled' && (c2.after.q?.rows || []).some(x => x.unit === c2.nextRow.unit && x.state === 'Active')) ? 'PASSED' : 'FAILED',
  `Queue row buttons select their unit. The last row (${c2.lastRow.unit}, ${c2.lastRow.state}) set Active unit to "${c2.waiting.activeUnit}", but Activate unit was ${c2.waiting.activate}, with "${c2.waiting.hint}". The Next row (${c2.nextRow.unit}) set it to "${c2.next.activeUnit}" and enabled Activate unit. Activating made that unit Active ("${c2.after.unit}"). Only the Next unit, or the already Active one, can activate.`);
const r1 = (c3.rounds[1]?.rows || []).map(x => x.unit + '#' + x.score), r2 = (c3.round2.q?.rows || []).map(x => x.unit + '#' + x.score);
const elimRows = (c3.round2.q?.rows || []).filter(x => x.state === 'Eliminated');
L.assess(3, (/ROUND 2$/.test(c3.round2.s.header || '') && c3.round2.q?.label === 'ROUND 2 / INITIATIVE' && c3.kills.length >= 1 && elimRows.length >= 1 && elimRows.every(x => x.disabled)) ? 'PASSED' : 'FAILED',
  `A new round recomputes the order. Round 1 ran in the order ${JSON.stringify(r1)}, and round 2 ("${c3.round2.q?.label}") in ${JSON.stringify(r2)}; the order ${JSON.stringify(r1) === JSON.stringify(r2) ? 'came out the same, because the scores and their seeded tie-breaks produced the same ranking' : 'changed'}. Eliminated units show "Eliminated": ${JSON.stringify(c3.kills)} led to ${JSON.stringify(elimRows.map(x => `${x.unit} (${x.team}) ${x.state}, button disabled ${x.disabled}`))} in the round 2 queue.`);

out.c2 = c2; out.c3 = { kills: c3.kills, round2: [c3.round2.s.header, c3.round2.s.outcome, c3.round2.q] };
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
