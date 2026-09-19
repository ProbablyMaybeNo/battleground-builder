if (!L.active || L.active.id !== 'M17-01') return { aborted: 'M17-01 not active' };
const out = {};
const r = await L.step('Deviation from the precondition: instead of the unplaceable resumed setup, load the Summed roll-over reference battle (it carries a Phase 2 package, which portable saves require); End turn once', 'A live battle with a Phase 2 package and a few events', async () => {
  out.load = await loadRef('Summed roll-over');
  out.end = await press(cc().locator('button', { hasText: /^End turn$/ }));
  const s = await bstate(); out.state = { live: [s.header, ...(s.liveStatus || [])].join(' / '), latest: s.latest?.summary, log: await cc().evaluate(c => [...c.querySelectorAll('summary')].map(x => x.textContent).find(t => /^Full event log/.test(t)) ?? null), phase2: await P.evaluate(() => !!document.querySelector('section[aria-label="Scenario, terrain and objectives"]')) };
});
L.observe(`Load ${JSON.stringify(out.load)}. End turn ${out.end} -> ${JSON.stringify(out.state)}.`);
return out;
