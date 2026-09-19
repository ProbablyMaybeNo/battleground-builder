if (!L.active || L.active.id !== 'M22-06') return { aborted: 'M22-06 not active' };
const out = { presses: [] };
const AUTH = 'Authored game system · Manual skirmish system r1';
const sig = () => P.evaluate(() => {
  const c = document.querySelector('section[aria-label="Combat controls"]');
  const log = [...c.querySelectorAll('summary')].map(s => s.textContent.trim()).find(t => /^Full event log/.test(t)) ?? null;
  const latest = [...c.querySelectorAll('details')].find(d => /^Latest event/.test(d.querySelector('summary')?.textContent ?? ''));
  const rw = document.querySelector('section[aria-label="Pending reaction"]');
  return { log, latest: latest?.querySelector('summary')?.textContent ?? null, latestDetails: latest ? [...latest.querySelectorAll('p')].map(p => p.textContent).slice(0, 4) : null, window: rw ? rw.querySelector('.section-label')?.textContent : null, msgs: [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()) };
});
const TARGETS = [
  ['Resource operations and recovery', 'Rest / recover'], ['Resource operations and recovery', 'Grant'], ['Resource operations and recovery', 'Drain'], ['Resource operations and recovery', 'Transfer'],
  [null, 'Execute Support'],
  ['Equipment and ammunition', 'Use item'], ['Equipment and ammunition', 'Reload'], ['Equipment and ammunition', 'Select'],
  ['Resolution sequence and morale', 'Start sequence against selected target'], ['Resolution sequence and morale', 'Trigger morale'], ['Resolution sequence and morale', 'Fail morale'], ['Resolution sequence and morale', 'Rally'], ['Resolution sequence and morale', 'Complete retreat'],
];
for (const [section, label] of TARGETS) {
  const r = { label, before: await sig() };
  await L.step(`With REACTION pending, press the milestone action "${label}"${section ? ' (in "' + section + '")' : ''}`, 'The action is refused with "Resolve the pending reaction window first." and nothing changes', async () => {
    await openSummaryIn(cc(), AUTH); if (section) await openSummaryIn(cc(), section);
    const btn = cc().locator('button').filter({ hasText: new RegExp('^\\s*' + label.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '(\\s+\\d+(\\.\\d+)? AP)?\\s*$') }).filter({ hasNot: P.locator('xpath=ancestor::section[@aria-label="Pending reaction"]') });
    r.count = await btn.count();
    r.press = r.count === 1 ? await press(btn) : 'count ' + r.count;
    await P.waitForTimeout(300);
    r.after = await sig();
  });
  r.changed = r.after.log !== r.before.log || r.after.latest !== r.before.latest;
  L.observe(`"${label}": press ${r.press}. Messages after: ${JSON.stringify(r.after.msgs)}. Event log ${r.before.log} -> ${r.after.log}; Latest event ${JSON.stringify(r.before.latest)} -> ${JSON.stringify(r.after.latest)}; window ${JSON.stringify(r.after.window)}.`);
  out.presses.push({ label, press: r.press, msgs: r.after.msgs, log: [r.before.log, r.after.log], latest: r.after.latest, window: r.after.window, changed: r.changed });
  if (!r.after.window) break;
}
out.errors = L.active.errors;
return out;
